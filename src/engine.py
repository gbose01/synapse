import numpy as np
from sentence_transformers import SentenceTransformer
from src.database import get_all_nodes, add_link

# Initialize SentenceTransformer with a lightweight, highly optimized CPU-friendly model
# It will download the model locally on the first run and cache it at ~/.cache/huggingface
model = SentenceTransformer('all-MiniLM-L6-v2')

def compute_cosine_similarity(v1, v2):
    """Computes cosine similarity between two embedding vectors."""
    v1 = np.array(v1)
    v2 = np.array(v2)
    
    dot_product = np.dot(v1, v2)
    norm_v1 = np.linalg.norm(v1)
    norm_v2 = np.linalg.norm(v2)
    
    if norm_v1 == 0 or norm_v2 == 0:
        return 0.0
        
    return float(dot_product / (norm_v1 * norm_v2))

def get_embedding(text):
    """Generates a 384-dimension semantic vector embedding for the given text."""
    if not text or not text.strip():
        return [0.0] * 384
        
    # Generate embedding list
    embedding = model.encode(text, convert_to_numpy=True)
    return embedding.tolist()

def compute_similarity_and_link(new_node_id, new_embedding):
    """
    Compares a new node against all existing nodes in the database.
    Creates similarity links for scores above the 0.65 threshold.
    """
    existing_nodes = get_all_nodes()
    links_created = 0
    
    for node in existing_nodes:
        if node["id"] == new_node_id:
            continue
            
        if not node["embedding"]:
            continue
            
        similarity = compute_cosine_similarity(new_embedding, node["embedding"])
        
        # Threshold set to 0.65 for high-quality semantic clustering
        if similarity >= 0.65:
            add_link(new_node_id, node["id"], similarity)
            links_created += 1
            
    return links_created
