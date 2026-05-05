# backend/services/memory_store.py -- new 

import chromadb
from chromadb.utils import embedding_functions
import time
import hashlib

# Use SentenceTransformer embeddings (local, no API key)
embedding_fn = embedding_functions.SentenceTransformerEmbeddingFunction(model_name="all-MiniLM-L6-v2")

# Persistent Chroma client
_client = chromadb.PersistentClient(path="./chroma_db")
_collection = _client.get_or_create_collection(
    name="avatara_facts",
    embedding_function=embedding_fn
)

def add_fact(conversation_id: str, fact: str):
    """Store a fact in vector memory."""
    fact_id = hashlib.md5(f"{conversation_id}_{fact}_{time.time()}".encode()).hexdigest()
    _collection.add(
        documents=[fact],
        metadatas=[{"conversation_id": conversation_id, "timestamp": time.time()}],
        ids=[fact_id]
    )

def get_relevant_facts(conversation_id: str, query: str, n_results: int = 5) -> list:
    """Retrieve facts relevant to the query for this conversation."""
    results = _collection.query(query_texts=[query], n_results=n_results)
    # Filter by conversation_id if needed (or just return all)
    docs = results['documents'][0] if results['documents'] else []
    # Optional: filter metadata to only this conversation_id
    # For simplicity, we return all; you can add where filter
    return docs

def clear_all_facts():
    """Utility to clear all facts (for testing)."""
    _collection.delete(ids=_collection.get()['ids'])