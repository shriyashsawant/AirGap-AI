import os
os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"
os.environ["CUDA_VISIBLE_DEVICES"] = ""  # Force CPU mode

import io
import json
import tempfile
from typing import List, Optional
from datetime import datetime

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import requests
import pandas as pd
from pypdf import PdfReader
from docx import Document

from pymilvus import connections, Collection, FieldSchema, CollectionSchema, DataType, utility

app = FastAPI(title="RAG ChatBot API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "gemma3:1b")
MILVUS_HOST = os.getenv("MILVUS_HOST", "localhost")
MILVUS_PORT = int(os.getenv("MILVUS_PORT", "19530"))
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "BAAI/bge-m3")

COLLECTION_NAME = "documents"
EMBEDDING_DIM = 1024

milvus_connected = False
embedding_model = None

def get_embedding_model():
    global embedding_model
    if embedding_model is None:
        from sentence_transformers import SentenceTransformer
        embedding_model = SentenceTransformer(EMBEDDING_MODEL)
    return embedding_model

def connect_milvus():
    global milvus_connected
    try:
        connections.connect(host=MILVUS_HOST, port=MILVUS_PORT)
        milvus_connected = True
        print(f"Connected to Milvus at {MILVUS_HOST}:{MILVUS_PORT}")
        
        if not utility.has_collection(COLLECTION_NAME):
            create_collection()
        else:
            collection = Collection(COLLECTION_NAME)
            collection.load()
            
    except Exception as e:
        print(f"Failed to connect to Milvus: {e}")
        milvus_connected = False

def create_collection():
    fields = [
        FieldSchema(name="id", dtype=DataType.INT64, is_primary=True, auto_id=True),
        FieldSchema(name="text", dtype=DataType.VARCHAR, max_length=65535),
        FieldSchema(name="source", dtype=DataType.VARCHAR, max_length=512),
        FieldSchema(name="chunk_index", dtype=DataType.INT64),
        FieldSchema(name="created_at", dtype=DataType.VARCHAR, max_length=64),
        FieldSchema(name="embedding", dtype=DataType.FLOAT_VECTOR, dim=EMBEDDING_DIM)
    ]
    schema = CollectionSchema(fields=fields, description="Document chunks with embeddings")
    collection = Collection(name=COLLECTION_NAME, schema=schema)
    
    index_params = {
        "index_type": "IVF_FLAT",
        "metric_type": "COSINE",
        "params": {"nlist": 128}
    }
    collection.create_index(field_name="embedding", index_params=index_params)
    collection.load()
    print(f"Collection '{COLLECTION_NAME}' created")

def embed_texts(texts: List[str]) -> List[List[float]]:
    model = get_embedding_model()
    embeddings = model.encode(texts, convert_to_numpy=True)
    return embeddings.tolist()

def parse_pdf(file_bytes: bytes) -> str:
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as f:
        f.write(file_bytes)
        f.flush()
        reader = PdfReader(f.name)
        text = ""
        for page in reader.pages:
            text += page.extract_text() + "\n"
    return text

def parse_docx(file_bytes: bytes) -> str:
    with tempfile.NamedTemporaryFile(delete=False, suffix=".docx") as f:
        f.write(file_bytes)
        f.flush()
        doc = Document(f.name)
        text = "\n".join([p.text for p in doc.paragraphs])
    return text

def parse_csv(file_bytes: bytes) -> str:
    df = pd.read_csv(io.BytesIO(file_bytes))
    return df.to_string()

def parse_txt(file_bytes: bytes) -> str:
    return file_bytes.decode("utf-8", errors="ignore")

def chunk_text(text: str, chunk_size: int = 1000, overlap: int = 100) -> List[dict]:
    chunks = []
    start = 0
    text_len = len(text)
    
    while start < text_len:
        end = min(start + chunk_size, text_len)
        chunk_text = text[start:end].strip()
        if chunk_text:
            chunks.append({
                "text": chunk_text,
                "start": start,
                "end": end,
                "chunk_index": len(chunks)
            })
        start += chunk_size - overlap
    
    return chunks

def store_chunks(chunks: List[dict], source: str):
    if not milvus_connected:
        raise Exception("Milvus not connected")
    
    texts = [c["text"] for c in chunks]
    embeddings = embed_texts(texts)
    
    collection = Collection(COLLECTION_NAME)
    collection.load()
    
    entities = [
        texts,
        [source] * len(chunks),
        [c["chunk_index"] for c in chunks],
        [datetime.now().isoformat()] * len(chunks),
        embeddings
    ]
    
    collection.insert(entities)
    collection.flush()
    print(f"Stored {len(chunks)} chunks from {source}")

def search_similar(query: str, top_k: int = 5) -> List[dict]:
    if not milvus_connected:
        raise Exception("Milvus not connected")
    
    query_embedding = embed_texts([query])[0]
    
    collection = Collection(COLLECTION_NAME)
    collection.load()
    
    search_params = {"metric_type": "COSINE", "params": {"nprobe": 10}}
    
    results = collection.search(
        data=[query_embedding],
        anns_field="embedding",
        param=search_params,
        limit=top_k,
        output_fields=["text", "source", "chunk_index", "created_at"]
    )
    
    contexts = []
    for hits in results:
        for hit in hits:
            contexts.append({
                "text": hit.entity.get("text"),
                "source": hit.entity.get("source"),
                "chunk_index": hit.entity.get("chunk_index"),
                "score": hit.distance
            })
    
    return contexts

def call_ollama(prompt: str, context: str) -> str:
    system_prompt = f"""You are an intelligent Document Q&A Assistant powered by Retrieval-Augmented Generation (RAG). 

You have been provided with document content from a knowledge base. Your job is to:
1. Answer questions ACCURATELY based ONLY on the provided document context
2. Quote relevant passages when helpful
3. If the answer is not in the documents, clearly say "This information is found in the uploaded documents"
4. Be concise but thorough
5. Reference which document or section your answer comes from

Context from documents:
{context}

Provide clear, well-formatted responses. Use **bold** for key terms."""

    try:
        response = requests.post(
            f"{OLLAMA_BASE_URL}/api/chat",
            json={
                "model": OLLAMA_MODEL,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": prompt}
                ],
                "stream": False
            },
            timeout=120
        )
        
        if response.status_code != 200:
            raise Exception(f"Ollama error: {response.text}")
        
        data = response.json()
        return data.get("message", {}).get("content", "No response generated")
        
    except Exception as e:
        raise Exception(f"Failed to call Ollama: {str(e)}")

@app.on_event("startup")
async def startup_event():
    connect_milvus()

@app.get("/")
async def root():
    return {"status": "running", "milvus_connected": milvus_connected}

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "milvus_connected": milvus_connected,
        "ollama_url": OLLAMA_BASE_URL,
        "ollama_model": OLLAMA_MODEL,
        "embedding_model": EMBEDDING_MODEL
    }

@app.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    source: Optional[str] = Form(None)
):
    if not milvus_connected:
        raise HTTPException(status_code=503, detail="Milvus not connected")
    
    try:
        file_bytes = await file.read()
        filename = file.filename
        source_name = source or filename
        
        text = parse_file(filename, file_bytes)
        chunks = chunk_text(text)
        store_chunks(chunks, source_name)
        
        return {
            "status": "success",
            "filename": filename,
            "chunks": len(chunks)
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

def parse_file(filename: str, file_bytes: bytes) -> str:
    if filename.endswith(".pdf"):
        return parse_pdf(file_bytes)
    elif filename.endswith(".docx"):
        return parse_docx(file_bytes)
    elif filename.endswith(".csv"):
        return parse_csv(file_bytes)
    elif filename.endswith((".txt", ".md")):
        return parse_txt(file_bytes)
    else:
        raise ValueError(f"Unsupported file type: {filename}")

@app.post("/upload/bulk")
async def bulk_upload(files: List[UploadFile] = File(...)):
    if not milvus_connected:
        raise HTTPException(status_code=503, detail="Milvus not connected")
    
    results = []
    total_chunks = 0
    
    for file in files:
        try:
            file_bytes = await file.read()
            filename = file.filename
            
            text = parse_file(filename, file_bytes)
            chunks = chunk_text(text)
            store_chunks(chunks, filename)
            
            results.append({
                "filename": filename,
                "status": "success",
                "chunks": len(chunks)
            })
            total_chunks += len(chunks)
            
        except Exception as e:
            results.append({
                "filename": file.filename,
                "status": "error",
                "error": str(e)
            })
    
    return {
        "status": "completed",
        "total_files": len(files),
        "successful": len([r for r in results if r["status"] == "success"]),
        "failed": len([r for r in results if r["status"] == "error"]),
        "total_chunks": total_chunks,
        "results": results
    }

@app.post("/upload/folder")
async def upload_folder(directory: str = Form(...)):
    if not milvus_connected:
        raise HTTPException(status_code=503, detail="Milvus not connected")
    
    if not os.path.exists(directory):
        raise HTTPException(status_code=400, detail="Directory not found")
    
    supported_extensions = (".pdf", ".docx", ".txt", ".md", ".csv")
    results = []
    total_chunks = 0
    
    for root, _, files in os.walk(directory):
        for filename in files:
            if not filename.endswith(supported_extensions):
                continue
                
            filepath = os.path.join(root, filename)
            try:
                with open(filepath, "rb") as f:
                    file_bytes = f.read()
                
                text = parse_file(filename, file_bytes)
                chunks = chunk_text(text)
                store_chunks(chunks, filename)
                
                results.append({
                    "filename": filename,
                    "status": "success",
                    "chunks": len(chunks)
                })
                total_chunks += len(chunks)
                
            except Exception as e:
                results.append({
                    "filename": filename,
                    "status": "error",
                    "error": str(e)
                })
    
    return {
        "status": "completed",
        "total_files": len(results),
        "successful": len([r for r in results if r["status"] == "success"]),
        "failed": len([r for r in results if r["status"] == "error"]),
        "total_chunks": total_chunks,
        "results": results
    }

@app.post("/chat")
async def chat(request: dict):
    if not milvus_connected:
        raise HTTPException(status_code=503, detail="Milvus not connected")
    
    try:
        query = request.get("message", "")
        if not query:
            raise HTTPException(status_code=400, detail="Message is required")
        
        contexts = search_similar(query, top_k=5)
        
        if not contexts:
            return {
                "response": "No relevant documents found in the knowledge base. Please upload some documents first.",
                "contexts": []
            }
        
        context_text = "\n\n---\n\n".join([
            f"[Source: {c['source']}, Chunk {c['chunk_index']}]\n{c['text']}"
            for c in contexts
        ])
        
        response = call_ollama(query, context_text)
        
        return {
            "response": response,
            "contexts": contexts
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/documents")
async def list_documents():
    if not milvus_connected:
        raise HTTPException(status_code=503, detail="Milvus not connected")
    
    try:
        collection = Collection(COLLECTION_NAME)
        collection.load()
        
        results = collection.query(
            expr="id >= 0",
            output_fields=["source", "chunk_index", "created_at"],
            limit=1000
        )
        
        sources = {}
        for r in results:
            source = r.get("source")
            if source not in sources:
                sources[source] = {"chunks": 0, "created_at": r.get("created_at")}
            sources[source]["chunks"] += 1
        
        return {"documents": sources}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/documents")
async def clear_documents():
    if not milvus_connected:
        raise HTTPException(status_code=503, detail="Milvus not connected")
    
    try:
        if utility.has_collection(COLLECTION_NAME):
            utility.drop_collection(COLLECTION_NAME)
            create_collection()
        return {"status": "success", "message": "All documents cleared"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/documents/{filename}")
async def delete_document(filename: str):
    if not milvus_connected:
        raise HTTPException(status_code=503, detail="Milvus not connected")
    
    try:
        collection = Collection(COLLECTION_NAME)
        collection.load()
        
        expr = f'source == "{filename}"'
        collection.delete(expr)
        collection.flush()
        
        return {"status": "success", "message": f"Document '{filename}' deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
