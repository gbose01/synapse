import os
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import HTMLResponse, FileResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from src.database import add_node, get_graph_data
from src.engine import get_embedding, compute_similarity_and_link

app = FastAPI(title="Synapse Local Daemon", version="1.0.0")

# Allow CORS for browser extension POST requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Required since Chrome Extension origin is unique and dynamic
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static and templates pathing safely
SRC_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(SRC_DIR, "static")
TEMPLATES_DIR = os.path.join(SRC_DIR, "templates")

# Initialize missing directories to prevent startup errors
os.makedirs(STATIC_DIR, exist_ok=True)
os.makedirs(TEMPLATES_DIR, exist_ok=True)

if os.path.exists(STATIC_DIR):
    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

class IndexRequest(BaseModel):
    url: str
    title: str
    snippet: str

@app.post("/index")
def index_page(req: IndexRequest):
    """
    Receives a page snapshot from the extension, computes local embeddings,
    saves to SQLite database, and links related items.
    """
    if not req.url or not req.title:
        raise HTTPException(status_code=400, detail="Missing required URL or Title.")
        
    # Generate local semantic embedding
    # Snippet is used as a clean summary fallback for embeddings, matching title + snippet text
    rich_content = f"{req.title}. {req.snippet}"
    embedding = get_embedding(rich_content)
    
    try:
        # Add/update node in the SQLite DB
        node_id = add_node(req.url, req.title, req.snippet, embedding)
        
        # Compute cosine similarities and link corresponding nodes
        links_created = compute_similarity_and_link(node_id, embedding)
        
        return {
            "status": "success",
            "node_id": node_id,
            "links_created": links_created,
            "message": f"Successfully indexed page and established {links_created} connection(s)."
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database or embedding error: {str(e)}")

@app.get("/graph")
def get_graph():
    """Serves raw node and link D3-compatible weights."""
    try:
        data = get_graph_data()
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve graph data: {str(e)}")

@app.get("/dashboard", response_class=HTMLResponse)
def get_dashboard():
    """Renders the visual mind-map dashboard."""
    dashboard_path = os.path.join(TEMPLATES_DIR, "dashboard.html")
    if not os.path.exists(dashboard_path):
        raise HTTPException(status_code=404, detail="Dashboard template not found.")
        
    with open(dashboard_path, "r", encoding="utf-8") as f:
        return f.read()
        
@app.get("/favicon.ico")
def get_favicon():
    """Serves favicon representation from static root."""
    favicon_path = os.path.expanduser("~/Documents/projects/personal_website/favicon.png")
    if os.path.exists(favicon_path):
        return FileResponse(favicon_path)
    return {"status": "not_found"}

@app.get("/")
def root_status():
    """Simple status query to check if daemon is running."""
    return {
        "status": "online",
        "service": "Synapse Daemon",
        "workspace": "/Users/gaurabbose/Documents/projects/synapse"
    }
