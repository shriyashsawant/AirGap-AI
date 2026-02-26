import os
import sys
import requests
import time

API_BASE = "http://localhost:8000"

def check_api():
    print("Checking API connection...")
    try:
        resp = requests.get(f"{API_BASE}/health", timeout=5)
        if resp.status_code == 200:
            data = resp.json()
            print(f"✓ API Connected")
            print(f"  - Milvus: {'Connected' if data.get('milvus_connected') else 'Not Connected'}")
            print(f"  - Ollama: {data.get('ollama_model')}")
            print(f"  - Embedding: {data.get('embedding_model')}")
            return True
    except Exception as e:
        print(f"✗ API not reachable: {e}")
        return False
    return False

def upload_folder(folder_path):
    print(f"\nUploading all documents from: {folder_path}")
    
    files = []
    supported = (".pdf", ".docx", ".txt", ".md", ".csv")
    
    for root, _, filenames in os.walk(folder_path):
        for f in filenames:
            if f.endswith(supported):
                files.append(os.path.join(root, f))
    
    print(f"Found {len(files)} supported files")
    
    if not files:
        print("No supported files found!")
        return
    
    for i, filepath in enumerate(files, 1):
        filename = os.path.basename(filepath)
        print(f"[{i}/{len(files)}] Uploading: {filename}...", end=" ")
        
        try:
            with open(filepath, "rb") as f:
                files_data = {"file": (filename, f.read())}
                resp = requests.post(f"{API_BASE}/upload", files=files_data, timeout=60)
                
            if resp.status_code == 200:
                data = resp.json()
                print(f"✓ ({data.get('chunks', 0)} chunks)")
            else:
                print(f"✗ Error: {resp.text}")
        except Exception as e:
            print(f"✗ {e}")

def get_stats():
    print("\n📊 Knowledge Base Stats:")
    try:
        resp = requests.get(f"{API_BASE}/documents")
        if resp.status_code == 200:
            data = resp.json()
            docs = data.get("documents", {})
            print(f"  Total documents: {len(docs)}")
            total_chunks = sum(info.get("chunks", 0) for info in docs.values())
            print(f"  Total chunks: {total_chunks}")
            
            if docs:
                print("\n  Documents:")
                for name, info in docs.items():
                    print(f"    - {name}: {info.get('chunks', 0)} chunks")
    except Exception as e:
        print(f"  Error: {e}")

def clear_all():
    confirm = input("\n⚠️ Delete ALL documents from knowledge base? (yes/no): ")
    if confirm.lower() == "yes":
        try:
            resp = requests.delete(f"{API_BASE}/documents")
            if resp.status_code == 200:
                print("✓ All documents cleared")
            else:
                print(f"✗ Error: {resp.text}")
        except Exception as e:
            print(f"✗ {e}")

def chat():
    print("\n💬 Chat Mode (Ctrl+C to exit)")
    print("-" * 40)
    
    while True:
        try:
            query = input("\nYou: ")
            if not query.strip():
                continue
                
            resp = requests.post(f"{API_BASE}/chat", json={"message": query}, timeout=120)
            
            if resp.status_code == 200:
                data = resp.json()
                print(f"\nBot: {data.get('response', 'No response')}")
                
                if data.get('contexts'):
                    print(f"\n  (Retrieved {len(data['contexts'])} relevant chunks)")
            else:
                print(f"\nError: {resp.text}")
                
        except KeyboardInterrupt:
            print("\n\nExiting chat...")
            break
        except Exception as e:
            print(f"\nError: {e}")

if __name__ == "__main__":
    if not check_api():
        print("\n⚠️ Start the API server first: python main.py")
        sys.exit(1)
    
    print("\n" + "="*50)
    print("   RAG ChatBot - Company Document Management")
    print("="*50)
    print("\nOptions:")
    print("  1. Upload a folder of documents")
    print("  2. View knowledge base stats")
    print("  3. Clear all documents")
    print("  4. Start chat")
    print("  5. Exit")
    
    choice = input("\nSelect option: ").strip()
    
    if choice == "1":
        folder = input("Enter folder path: ").strip()
        if os.path.exists(folder):
            upload_folder(folder)
            get_stats()
        else:
            print("Folder not found!")
    elif choice == "2":
        get_stats()
    elif choice == "3":
        clear_all()
    elif choice == "4":
        chat()
    else:
        print("Exiting...")
