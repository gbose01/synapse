import os
import sqlite3
import json
from datetime import datetime

DB_DIR = os.path.expanduser("~/.config/synapse")
DB_PATH = os.path.join(DB_DIR, "synapse.db")

def init_db():
    """Initializes the database directory and creates tables if they don't exist."""
    os.makedirs(DB_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Create nodes table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS nodes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            url TEXT UNIQUE,
            title TEXT,
            snippet TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            cluster_id INTEGER DEFAULT 0,
            embedding TEXT
        )
    """)
    
    # Create links table for similarity weights
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS links (
            source_id INTEGER,
            target_id INTEGER,
            weight REAL,
            PRIMARY KEY (source_id, target_id),
            FOREIGN KEY (source_id) REFERENCES nodes (id) ON DELETE CASCADE,
            FOREIGN KEY (target_id) REFERENCES nodes (id) ON DELETE CASCADE
        )
    """)
    
    conn.commit()
    conn.close()

def add_node(url, title, snippet, embedding):
    """
    Adds a node or updates it if the URL already exists.
    Embedding should be a list of floats, which will be serialized to JSON.
    """
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    embedding_json = json.dumps(embedding)
    
    try:
        cursor.execute("""
            INSERT INTO nodes (url, title, snippet, embedding, timestamp)
            VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(url) DO UPDATE SET
                title=excluded.title,
                snippet=excluded.snippet,
                embedding=excluded.embedding,
                timestamp=CURRENT_TIMESTAMP
        """, (url, title, snippet, embedding_json))
        conn.commit()
        
        # Get the ID of the inserted/updated node
        cursor.execute("SELECT id FROM nodes WHERE url = ?", (url,))
        node_id = cursor.fetchone()[0]
        return node_id
    finally:
        conn.close()

def add_link(source_id, target_id, weight):
    """Adds a similarity link between source and target if weight is valid."""
    if source_id == target_id:
        return
        
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Ensure source_id is always smaller than target_id to maintain clean unique links
    s_id, t_id = min(source_id, target_id), max(source_id, target_id)
    
    try:
        cursor.execute("""
            INSERT OR REPLACE INTO links (source_id, target_id, weight)
            VALUES (?, ?, ?)
        """, (s_id, t_id, weight))
        conn.commit()
    finally:
        conn.close()

def get_all_nodes():
    """Returns all node rows from the database."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT id, url, title, snippet, timestamp, cluster_id, embedding FROM nodes")
        rows = cursor.fetchall()
        nodes = []
        for r in rows:
            nodes.append({
                "id": r[0],
                "url": r[1],
                "title": r[2],
                "snippet": r[3],
                "timestamp": r[4],
                "cluster_id": r[5],
                "embedding": json.loads(r[6]) if r[6] else []
            })
        return nodes
    finally:
        conn.close()

def get_graph_data():
    """Returns the nodes and links formatted for a D3.js force graph."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    try:
        # Fetch nodes
        cursor.execute("SELECT id, url, title, snippet, cluster_id FROM nodes")
        node_rows = cursor.fetchall()
        nodes = [{
            "id": r[0],
            "url": r[1],
            "title": r[2] if r[2] else r[1],
            "snippet": r[3] if r[3] else "",
            "cluster": r[4]
        } for r in node_rows]
        
        # Fetch links
        cursor.execute("SELECT source_id, target_id, weight FROM links")
        link_rows = cursor.fetchall()
        links = [{
            "source": r[0],
            "target": r[1],
            "weight": r[2]
        } for r in link_rows]
        
        return {"nodes": nodes, "links": links}
    finally:
        conn.close()

# Initialize DB upon module loading for safety
init_db()
