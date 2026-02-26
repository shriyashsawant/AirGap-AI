# AirGap AI - Offline RAG Chatbot

<p align="center">
  <img src="https://img.shields.io/badge/AirGap-AI-Offline-blueviolet" alt="Offline AI">
  <img src="https://img.shields.io/badge/React-18.2-61DAFB" alt="React">
  <img src="https://img.shields.io/badge/FastAPI-0.109-009688" alt="FastAPI">
  <img src="https://img.shields.io/badge/Milvus-2.4-00CED1" alt="Milvus">
  <img src="https://img.shields.io/badge/Ollama-gemma3-orange" alt="Ollama">
</p>

> **Offline AI Document Intelligence Chatbot** - A fully offline RAG (Retrieval-Augmented Generation) system using local LLMs. No internet required after setup!

## ✨ Features

- 📄 **Document Upload** - PDF, TXT, MD, CSV, DOCX support
- 🔍 **RAG System** - Intelligent chunking & semantic retrieval
- 💬 **Interactive Chat** - Ask questions about your documents
- 🎨 **3D Animated UI** - Three.js powered modern interface
- 🌐 **Fully Offline** - Works without internet after initial setup
- 💾 **Session History** - Chat persists across sessions
- 🔐 **Privacy First** - All data stays on your machine

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          FRONTEND (React + Vite)                        │
│                     http://localhost:3000                               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │
│  │  3D Canvas  │  │   Chat UI   │  │  Upload UI  │  │  Documents  │  │
│  │ (Three.js)  │  │  (Messages) │  │  (Files)    │  │   (List)    │  │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘  │
│                              │                                          │
│                     localStorage (Chat History)                         │
└──────────────────────────────┼──────────────────────────────────────────┘
                               │
                    ┌──────────▼──────────┐
                    │   BACKEND (FastAPI) │
                    │  http://localhost:8000
                    │  ┌──────────────┐   │
                    │  │ /upload      │   │
                    │  │ /chat        │   │
                    │  │ /documents   │   │
                    │  └──────────────┘   │
                    └──────────┬───────────┘
                               │
         ┌─────────────────────┼─────────────────────┐
         │                     │                     │
┌────────▼────────┐  ┌────────▼────────┐  ┌────────▼────────┐
│     MILVUS      │  │    OLLAMA       │  │   SENTENCE      │
│  (Vector DB)    │  │  (Local LLM)   │  │  TRANSFORMERS  │
│                 │  │                 │  │ (Embeddings)    │
│ - Documents     │  │ - gemma3:1b    │  │                 │
│ - Chunks       │  │ - hermes3      │  │  - BGE-M3       │
│ - Embeddings   │  │                 │  │                 │
│                 │  │ CPU/GPU Mode   │  │  Offline Mode   │
└─────────────────┘  └─────────────────┘  └─────────────────┘
```

## 📊 Data Flow

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    1. UPLOAD DOCUMENT                                  │
└─────────────────────────────────────────────────────────────────────────┘

   File → Parse (PDF/TXT) → Chunk → Embed (BGE-M3) → Milvus

┌─────────────────────────────────────────────────────────────────────────┐
│                    2. ASK QUESTION                                      │
└─────────────────────────────────────────────────────────────────────────┘

   Query → Embed → Milvus Search → Get Chunks → Ollama → Response
```

## 🚀 Installation

### Prerequisites

| Software | Version | Link |
|----------|---------|------|
| Node.js | 18+ | [nodejs.org](https://nodejs.org) |
| Python | 3.10+ | [python.org](https://python.org) |
| Ollama | Latest | [ollama.ai](https://ollama.ai) |
| Docker | Latest | [docker.com](https://docker.com) |

### Step 1: Clone & Install

```bash
git clone https://github.com/shriyashsawant/AirGap-AI.git
cd AirGap-AI
npm install
pip install -r requirements.txt
```

### Step 2: Download LLM Model

```bash
# For CPU (recommended - 1GB)
ollama pull gemma3:1b

# Or for GPU (8GB RAM required)
ollama pull hermes3:latest
```

### Step 3: Start Milvus

```bash
docker run -d -p 19530:19530 milvusdb/milvus
```

### Step 4: Run the Application

**Terminal 1 - Backend:**
```bash
python main.py
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

### Step 5: Open Browser

**http://localhost:3000**

## ⚙️ Configuration

Create `.env` file:

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=gemma3:1b
MILVUS_HOST=localhost
MILVUS_PORT=19530
EMBEDDING_MODEL=BAAI/bge-m3
```

## 🌐 Network Access

To allow other users on your network:

1. Find your IP: `ipconfig` (Windows) / `ip addr` (Linux)
2. Update `src/App.jsx`:
   ```javascript
   const API_BASE = "http://YOUR_IP:8000";
   ```
3. Update `.env`:
   ```
   MILVUS_HOST=YOUR_IP
   ```

## 📁 Project Structure

```
AirGap-AI/
├── main.py              # FastAPI backend
├── requirements.txt     # Python dependencies
├── package.json         # Node dependencies
├── vite.config.js       # Vite config
├── src/
│   ├── App.jsx         # Main React component
│   ├── main.jsx        # Entry point
│   └── index.css       # Styles
└── README.md
```

## 🔧 Troubleshooting

### Ollama Memory Issues
```bash
# Run in CPU mode
set CUDA_VISIBLE_DEVICES=
ollama serve
```

### Milvus Connection
```bash
docker ps  # Check if running
docker run -d -p 19530:19530 milvusdb/milvus
```

### Ports in Use
```bash
netstat -ano | findstr ":8000 :11434 :19530"
```

## 🎯 Usage

1. **Upload** - Drag & drop PDF/TXT/MD/CSV/DOCX
2. **Chat** - Ask questions about documents
3. **Manage** - View/delete in Documents tab
4. **History** - Chat persists automatically

## 🤝 Contributing

Contributions welcome!

## 📝 License

MIT License - Copyright (c) 2026 shriyashsawant

---

<p align="center">Made with ❤️ for offline AI</p>
