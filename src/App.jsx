import { useState, useRef, useEffect, useCallback } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Float, MeshDistortMaterial, Sphere, Box, Torus, Icosahedron } from "@react-three/drei";
import * as THREE from "three";

const API_BASE = "http://localhost:8000";

function Particles({ count = 500 }) {
  const mesh = useRef();
  const positions = new Float32Array(count * 3);
  
  useEffect(() => {
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 20;
    }
  }, [count]);

  useFrame((state) => {
    if (mesh.current) {
      mesh.current.rotation.x = state.clock.elapsedTime * 0.02;
      mesh.current.rotation.y = state.clock.elapsedTime * 0.03;
    }
  });

  return (
    <points ref={mesh}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.03} color="#6366f1" transparent opacity={0.6} sizeAttenuation />
    </points>
  );
}

function FloatingShapes() {
  return (
    <>
      <Float speed={2} rotationIntensity={0.5} floatIntensity={1}>
        <Sphere args={[0.5, 32, 32]} position={[-3, 2, -2]}>
          <MeshDistortMaterial color="#8b5cf6" emissive="#4c1d95" emissiveIntensity={0.3} distort={0.4} speed={2} metalness={0.8} roughness={0.2} />
        </Sphere>
      </Float>
      <Float speed={1.5} rotationIntensity={0.8} floatIntensity={0.5}>
        <Box args={[0.6, 0.6, 0.6]} position={[3.5, -1, -1]} rotation={[0.5, 0.3, 0]}>
          <MeshDistortMaterial color="#06b6d4" emissive="#155e75" emissiveIntensity={0.4} distort={0.3} speed={1.5} metalness={0.9} roughness={0.1} />
        </Box>
      </Float>
      <Float speed={1} rotationIntensity={0.3} floatIntensity={2}>
        <Torus args={[0.4, 0.15, 16, 100]} position={[-2.5, -2, -3]}>
          <MeshDistortMaterial color="#f472b6" emissive="#831843" emissiveIntensity={0.3} distort={0.5} speed={2} metalness={0.7} roughness={0.3} />
        </Torus>
      </Float>
      <Float speed={2.5} rotationIntensity={1} floatIntensity={1.5}>
        <Icosahedron args={[0.4, 0]} position={[2, 2.5, -2.5]}>
          <MeshDistortMaterial color="#22d3ee" emissive="#164e63" emissiveIntensity={0.5} distort={0.6} speed={3} metalness={0.6} roughness={0.4} />
        </Icosahedron>
      </Float>
    </>
  );
}

function NeuralNetwork() {
  const linesRef = useRef();
  const nodes = useRef([]);
  const connections = useRef([]);
  
  useEffect(() => {
    nodes.current = Array.from({ length: 20 }, () => ({
      x: (Math.random() - 0.5) * 8,
      y: (Math.random() - 0.5) * 6,
      z: (Math.random() - 0.5) * 4 - 2,
      vx: (Math.random() - 0.5) * 0.01,
      vy: (Math.random() - 0.5) * 0.01,
      vz: (Math.random() - 0.5) * 0.01
    }));
    
    connections.current = [];
    for (let i = 0; i < 20; i++) {
      for (let j = i + 1; j < 20; j++) {
        if (Math.random() > 0.7) {
          connections.current.push([i, j]);
        }
      }
    }
  }, []);

  useFrame(() => {
    nodes.current.forEach(node => {
      node.x += node.vx;
      node.y += node.vy;
      node.z += node.vz;
      if (Math.abs(node.x) > 4) node.vx *= -1;
      if (Math.abs(node.y) > 3) node.vy *= -1;
      if (Math.abs(node.z) > 2) node.vz *= -1;
    });
  });

  return (
    <group>
      {nodes.current.map((node, i) => (
        <mesh key={i} position={[node.x, node.y, node.z]}>
          <sphereGeometry args={[0.04, 16, 16]} />
          <meshBasicMaterial color="#818cf8" />
        </mesh>
      ))}
      {connections.current.map(([i, j], idx) => {
        const start = nodes.current[i];
        const end = nodes.current[j];
        if (!start || !end) return null;
        const points = [new THREE.Vector3(start.x, start.y, start.z), new THREE.Vector3(end.x, end.y, end.z)];
        return (
          <line key={idx}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" count={2} array={new Float32Array([...points[0].toArray(), ...points[1].toArray()])} itemSize={3} />
            </bufferGeometry>
            <lineBasicMaterial color="#4f46e5" transparent opacity={0.3} />
          </line>
        );
      })}
    </group>
  );
}

function Scene() {
  return (
    <>
      <ambientLight intensity={0.2} />
      <pointLight position={[10, 10, 10]} intensity={1} color="#6366f1" />
      <pointLight position={[-10, -10, -10]} intensity={0.5} color="#8b5cf6" />
      <Particles count={300} />
      <FloatingShapes />
      <NeuralNetwork />
      <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.3} />
    </>
  );
}

function GlowCard({ children, className = "" }) {
  return (
    <div className={className} style={{
      background: "rgba(15, 15, 35, 0.7)",
      backdropFilter: "blur(20px)",
      borderRadius: "24px",
      border: "1px solid rgba(99, 102, 241, 0.2)",
      boxShadow: "0 0 60px rgba(99, 102, 241, 0.15), inset 0 0 30px rgba(99, 102, 241, 0.05)",
      position: "relative",
      overflow: "hidden"
    }}>
      <div style={{
        position: "absolute",
        top: "-50%",
        left: "-50%",
        width: "200%",
        height: "200%",
        background: "conic-gradient(from 0deg, transparent, rgba(99, 102, 241, 0.1), transparent, rgba(139, 92, 246, 0.1), transparent)",
        animation: "rotate 10s linear infinite",
        pointerEvents: "none"
      }} />
      {children}
    </div>
  );
}

function NeonButton({ children, onClick, disabled, variant = "primary" }) {
  const colors = {
    primary: { bg: "linear-gradient(135deg, #6366f1, #8b5cf6)", glow: "rgba(99, 102, 241, 0.5)" },
    secondary: { bg: "linear-gradient(135deg, #06b6d4, #22d3ee)", glow: "rgba(6, 182, 212, 0.5)" },
    danger: { bg: "linear-gradient(135deg, #ef4444, #f87171)", glow: "rgba(239, 68, 68, 0.5)" }
  };
  const { bg, glow } = colors[variant];
  
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        background: bg,
        border: "none",
        borderRadius: "16px",
        padding: "14px 28px",
        color: "white",
        fontSize: "14px",
        fontWeight: "600",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        boxShadow: disabled ? "none" : `0 0 30px ${glow}, 0 0 60px ${glow}40`,
        transition: "all 0.3s ease",
        fontFamily: "'Orbitron', 'Segoe UI', sans-serif",
        letterSpacing: "1px",
        textTransform: "uppercase"
      }}
      onMouseEnter={(e) => {
        if (!disabled) {
          e.target.style.transform = "translateY(-2px) scale(1.02)";
          e.target.style.boxShadow = `0 0 50px ${glow}, 0 0 100px ${glow}60`;
        }
      }}
      onMouseLeave={(e) => {
        e.target.style.transform = "translateY(0) scale(1)";
        e.target.style.boxShadow = `0 0 30px ${glow}, 0 0 60px ${glow}40`;
      }}
    >
      {children}
    </button>
  );
}

export default function AirGapAI() {
  const [documents, setDocuments] = useState([]);
  const [messages, setMessages] = useState(() => {
    const saved = localStorage.getItem('airgap_chat_history');
    return saved ? JSON.parse(saved) : [];
  });
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [processingFile, setProcessingFile] = useState(false);
  const [activeTab, setActiveTab] = useState("chat");
  const [stats, setStats] = useState({ totalDocs: 0, totalChunks: 0 });
  const [uploadMode, setUploadMode] = useState("single");
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    localStorage.setItem('airgap_chat_history', JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const res = await fetch(`${API_BASE}/documents`);
      if (res.ok) {
        const data = await res.json();
        const docList = Object.entries(data.documents || {}).map(([name, info]) => ({
          name,
          chunks: info.chunks
        }));
        setDocuments(docList);
        setStats({
          totalDocs: docList.length,
          totalChunks: docList.reduce((s, d) => s + d.chunks, 0)
        });
      }
    } catch (e) {
      console.error("Failed to fetch documents:", e);
    }
  };

  const handleFiles = useCallback(async (files) => {
    const validFiles = Array.from(files).filter(f => 
      f.name.endsWith('.txt') || f.name.endsWith('.md') || 
      f.name.endsWith('.csv') || f.name.endsWith('.pdf') || 
      f.name.endsWith('.docx')
    );
    
    if (validFiles.length === 0) {
      alert("Please upload TXT, MD, CSV, PDF, or DOCX files.");
      return;
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    setProcessingFile(true);

    if (uploadMode === "bulk" || validFiles.length > 1) {
      const results = [];
      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];
        try {
          const formData = new FormData();
          formData.append("file", file);
          const response = await fetch(`${API_BASE}/upload`, { method: "POST", body: formData });
          if (!response.ok) throw new Error(`Upload failed: ${response.statusText}`);
          const data = await response.json();
          results.push({ filename: data.filename, chunks: data.chunks, status: "success" });
        } catch (err) {
          results.push({ filename: file.name, error: err.message, status: "error" });
        }
      }

      const successful = results.filter(r => r.status === "success").length;
      const failed = results.filter(r => r.status === "error").length;
      const totalChunks = results.reduce((s, r) => s + (r.chunks || 0), 0);

      setMessages(prev => [...prev, {
        role: "assistant",
        content: `✨ **Upload Complete!**\n\n✅ **${successful}** files processed\n${failed > 0 ? `❌ **${failed}** failed\n` : ''}📊 **${totalChunks}** chunks indexed`,
        timestamp: new Date()
      }]);
    } else {
      const file = validFiles[0];
      try {
        const formData = new FormData();
        formData.append("file", file);
        const response = await fetch(`${API_BASE}/upload`, { method: "POST", body: formData });
        if (!response.ok) throw new Error(`Upload failed: ${response.statusText}`);
        const data = await response.json();
        setMessages(prev => [...prev, {
          role: "assistant",
          content: `✅ **${data.filename}** indexed!\n\n🔢 **${data.chunks}** chunks ready for querying`,
          timestamp: new Date()
        }]);
      } catch (err) {
        setMessages(prev => [...prev, {
          role: "assistant",
          content: `❌ Error: ${err.message}`,
          timestamp: new Date()
        }]);
      }
    }

    setProcessingFile(false);
    fetchDocuments();
  }, [uploadMode]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    if (stats.totalDocs === 0) {
      setMessages(prev => [...prev, {
        role: "assistant",
        content: "⚠️ **No documents loaded!**\n\nUpload documents first to start querying.",
        timestamp: new Date()
      }]);
      setInput("");
      return;
    }

    const userMsg = { role: "user", content: input, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    const query = input;
    setInput("");
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: query })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `API error: ${response.status}`);
      }

      const data = await response.json();
      const reply = data.response || "Sorry, I couldn't generate a response.";

      setMessages(prev => [...prev, {
        role: "assistant",
        content: reply,
        timestamp: new Date(),
        contextsUsed: data.contexts?.length || 0
      }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        role: "assistant",
        content: `❌ **Connection Error**\n\n${err.message}`,
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearAllDocuments = async () => {
    if (!confirm("Clear all documents?")) return;
    try {
      await fetch(`${API_BASE}/documents`, { method: "DELETE" });
      setDocuments([]);
      setStats({ totalDocs: 0, totalChunks: 0 });
      setMessages(prev => [...prev, {
        role: "assistant",
        content: "🗑️ **Knowledge base cleared**\n\nAll documents removed.",
        timestamp: new Date()
      }]);
    } catch (err) {
      console.error("Failed to clear documents:", err);
    }
  };

  const deleteDocument = async (filename) => {
    if (!confirm(`Delete "${filename}"?`)) return;
    try {
      await fetch(`${API_BASE}/documents/${encodeURIComponent(filename)}`, { method: "DELETE" });
      fetchDocuments();
      setMessages(prev => [...prev, {
        role: "assistant",
        content: `🗑️ **"${filename}"** removed from knowledge base.`,
        timestamp: new Date()
      }]);
    } catch (err) {
      console.error("Failed to delete document:", err);
    }
  };

  const clearChat = () => {
    if (!confirm("Clear chat history?")) return;
    setMessages([]);
    localStorage.removeItem('airgap_chat_history');
  };

  const formatContent = (text) => {
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong style="color:#818cf8">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code style="background:rgba(99,102,241,0.2);padding:2px 8px;border-radius:6px;color:#a5b4fc;font-family:monospace">$1</code>')
      .replace(/^[-•] (.+)$/gm, '<li style="color:#c4b5fd">$1</li>')
      .replace(/(<li>.*<\/li>)/gs, '<ul style="margin:8px 0;padding-left:20px">$1</ul>')
      .replace(/\n\n/g, '</p><p style="margin:10px 0">')
      .replace(/\n/g, '<br/>');
  };

  const suggestedQuestions = [
    "Summarize the main points",
    "What are the key findings?",
    "List important topics",
    "What recommendations are made?"
  ];

  return (
    <div style={{
      minHeight: "100vh",
      background: "#050510",
      fontFamily: "'Orbitron', 'Segoe UI', sans-serif",
      color: "#e2e8f0",
      position: "relative",
      overflow: "hidden"
    }}>
      <style>{`
        @keyframes rotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 30px rgba(99, 102, 241, 0.3); }
          50% { box-shadow0 50px rgba(99,: 0  102, 241, 0.6); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        @keyframes gradient-shift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .msg-enter {
          animation: msgSlide 0.4s ease forwards;
        }
        @keyframes msgSlide {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .glass {
          background: rgba(15, 15, 35, 0.6);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(99, 102, 241, 0.2);
        }
        .neon-border {
          position: relative;
        }
        .neon-border::before {
          content: '';
          position: absolute;
          inset: -2px;
          background: linear-gradient(45deg, #6366f1, #8b5cf6, #06b6d4, #6366f1);
          background-size: 300% 300%;
          animation: gradient-shift 3s ease infinite;
          border-radius: inherit;
          z-index: -1;
          opacity: 0.5;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #0a0a1a; }
        ::-webkit-scrollbar-thumb { background: linear-gradient(180deg, #6366f1, #8b5cf6); border-radius: 10px; }
        textarea { resize: none; outline: none; }
        textarea::placeholder { color: #4b5563; }
      `}</style>

      <div style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 0
      }}>
        <Canvas camera={{ position: [0, 0, 5], fov: 75 }}>
          <Scene />
        </Canvas>
      </div>

      <div style={{ position: "relative", zIndex: 10, minHeight: "100vh", display: "flex", flexDirection: "column" }}>
        
        <header style={{
          padding: "20px 40px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: "linear-gradient(180deg, rgba(5,5,16,0.95) 0%, transparent 100%)"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{
              width: 56,
              height: 56,
              borderRadius: "16px",
              background: "linear-gradient(135deg, #6366f1, #8b5cf6, #06b6d4)",
              backgroundSize: "200% 200%",
              animation: "gradient-shift 3s ease infinite",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "28px",
              boxShadow: "0 0 40px rgba(99, 102, 241, 0.5)"
            }}>
              ⬡
            </div>
            <div>
              <h1 style={{
                fontSize: "24px",
                fontWeight: "700",
                background: "linear-gradient(90deg, #e2e8f0, #818cf8, #a5b4fc)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                letterSpacing: "3px"
              }}>
                AIRGAP AI
              </h1>
              <p style={{ fontSize: "10px", color: "#6366f1", letterSpacing: "4px", marginTop: "2px" }}>
                OFFLINE INTELLIGENCE
              </p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {["chat", "documents"].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  background: activeTab === tab 
                    ? "linear-gradient(135deg, rgba(99, 102, 241, 0.3), rgba(139, 92, 246, 0.3))" 
                    : "transparent",
                  border: activeTab === tab ? "1px solid #6366f1" : "1px solid rgba(99, 102, 241, 0.2)",
                  borderRadius: "12px",
                  padding: "10px 20px",
                  color: activeTab === tab ? "#e2e8f0" : "#6b7280",
                  cursor: "pointer",
                  fontSize: "12px",
                  fontWeight: "600",
                  letterSpacing: "1px",
                  textTransform: "uppercase",
                  transition: "all 0.3s ease",
                  fontFamily: "inherit"
                }}
              >
                {tab === "chat" ? "💬 Chat" : `📁 Docs (${stats.totalDocs})`}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 16px",
              borderRadius: "12px",
              background: "rgba(15, 15, 35, 0.6)",
              border: "1px solid rgba(99, 102, 241, 0.2)"
            }}>
              <div style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: stats.totalDocs > 0 ? "#22d3ee" : "#374151",
                boxShadow: stats.totalDocs > 0 ? "0 0 15px #22d3ee" : "none",
                animation: stats.totalDocs > 0 ? "pulse-glow 2s infinite" : "none"
              }} />
              <span style={{ fontSize: "11px", color: stats.totalDocs > 0 ? "#22d3ee" : "#6b7280", letterSpacing: "1px" }}>
                {stats.totalDocs > 0 ? `● ${stats.totalChunks} CHUNKS` : "○ NO DATA"}
              </span>
            </div>
          </div>
        </header>

        <main style={{
          flex: 1,
          padding: "0 40px 40px",
          maxWidth: 1400,
          margin: "0 auto",
          width: "100%",
          display: "flex",
          flexDirection: "column"
        }}>
          
          {activeTab === "documents" ? (
            <div style={{ paddingTop: 20 }}>
              <GlowCard>
                <div style={{
                  padding: "50px 40px",
                  textAlign: "center",
                  borderRadius: "24px",
                  border: `2px dashed ${dragOver ? "#6366f1" : "rgba(99, 102, 241, 0.3)"}`,
                  background: dragOver ? "rgba(99, 102, 241, 0.1)" : "transparent",
                  transition: "all 0.3s ease",
                  cursor: "pointer"
                }}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div style={{ fontSize: "60px", marginBottom: 20, animation: "float 3s ease-in-out infinite" }}>
                    {processingFile ? "⚡" : "☁️"}
                  </div>
                  
                  <div style={{ display: "flex", justifyContent: "center", gap: 12, marginBottom: 24 }}>
                    {["single", "bulk"].map(mode => (
                      <button
                        key={mode}
                        onClick={(e) => { e.stopPropagation(); setUploadMode(mode); }}
                        style={{
                          background: uploadMode === mode 
                            ? "linear-gradient(135deg, #6366f1, #8b5cf6)" 
                            : "rgba(99, 102, 241, 0.1)",
                          border: uploadMode === mode ? "none" : "1px solid rgba(99, 102, 241, 0.3)",
                          borderRadius: "12px",
                          padding: "12px 24px",
                          color: "#e2e8f0",
                          cursor: "pointer",
                          fontSize: "13px",
                          fontWeight: "600",
                          fontFamily: "inherit",
                          letterSpacing: "1px",
                          textTransform: "uppercase",
                          transition: "all 0.3s ease"
                        }}
                      >
                        {mode === "single" ? "📄 Single" : "📚 Bulk"}
                      </button>
                    ))}
                  </div>

                  <h3 style={{ 
                    fontSize: "20px", 
                    color: "#a5b4fc", 
                    marginBottom: 12,
                    letterSpacing: "2px"
                  }}>
                    {processingFile ? "PROCESSING..." : uploadMode === "bulk" ? "DROP MULTIPLE FILES" : "DROP YOUR DOCUMENT"}
                  </h3>
                  <p style={{ color: "#6b7280", fontSize: "13px", letterSpacing: "1px" }}>
                    PDF • TXT • MD • CSV • DOCX
                  </p>
                  
                  {!processingFile && (
                    <div style={{ marginTop: 30 }}>
                      <NeonButton onClick={() => fileInputRef.current?.click()}>
                        Select Files
                      </NeonButton>
                    </div>
                  )}
                  
                  <input ref={fileInputRef} type="file" multiple accept=".txt,.md,.csv,.pdf,.docx" style={{ display: "none" }} onChange={e => handleFiles(e.target.files)} />
                </div>
              </GlowCard>

              {stats.totalDocs > 0 && (
                <div style={{ marginTop: 30 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                    <h3 style={{ fontSize: "14px", color: "#6366f1", letterSpacing: "3px", textTransform: "uppercase" }}>
                      ◆ Indexed Documents
                    </h3>
                    <button
                      onClick={clearAllDocuments}
                      style={{
                        background: "rgba(239, 68, 68, 0.1)",
                        border: "1px solid rgba(239, 68, 68, 0.3)",
                        borderRadius: "8px",
                        padding: "6px 12px",
                        color: "#ef4444",
                        cursor: "pointer",
                        fontSize: "11px",
                        fontFamily: "inherit"
                      }}
                    >
                      Clear All
                    </button>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
                    {documents.map((doc, i) => (
                      <div key={i} className="msg-enter" style={{
                        background: "rgba(15, 15, 35, 0.8)",
                        backdropFilter: "blur(10px)",
                        borderRadius: "20px",
                        padding: "20px",
                        border: "1px solid rgba(99, 102, 241, 0.2)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        transition: "all 0.3s ease",
                        animationDelay: `${i * 0.1}s`
                      }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = "translateY(-4px)";
                          e.currentTarget.style.borderColor = "rgba(99, 102, 241, 0.5)";
                          e.currentTarget.style.boxShadow = "0 20px 40px rgba(99, 102, 241, 0.2)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = "translateY(0)";
                          e.currentTarget.style.borderColor = "rgba(99, 102, 241, 0.2)";
                          e.currentTarget.style.boxShadow = "none";
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                          <div style={{
                            width: 44,
                            height: 44,
                            borderRadius: "12px",
                            background: "linear-gradient(135deg, rgba(99, 102, 241, 0.3), rgba(139, 92, 246, 0.3))",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "20px"
                          }}>
                            📄
                          </div>
                          <div>
                            <div style={{ fontSize: "13px", fontWeight: "600", color: "#e2e8f0", maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {doc.name}
                            </div>
                            <div style={{ fontSize: "11px", color: "#6366f1", marginTop: 4 }}>
                              {doc.chunks} chunks
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => deleteDocument(doc.name)}
                          style={{
                            background: "rgba(239, 68, 68, 0.1)",
                            border: "1px solid rgba(239, 68, 68, 0.3)",
                            borderRadius: "10px",
                            padding: "8px 12px",
                            color: "#ef4444",
                            cursor: "pointer",
                            fontSize: "12px",
                            transition: "all 0.3s ease"
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", paddingTop: 20 }}>
              
              {!stats.totalDocs && (
                <GlowCard>
                  <div style={{
                    padding: "40px",
                    textAlign: "center",
                    borderRadius: "24px",
                    cursor: "pointer"
                  }}
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                  >
                    <div style={{ display: "flex", justifyContent: "center", gap: 10, marginBottom: 16 }}>
                      {["single", "bulk"].map(mode => (
                        <button
                          key={mode}
                          onClick={(e) => { e.stopPropagation(); setUploadMode(mode); }}
                          style={{
                            background: uploadMode === mode 
                              ? "linear-gradient(135deg, #6366f1, #8b5cf6)" 
                              : "rgba(99, 102, 241, 0.1)",
                            border: "none",
                            borderRadius: "8px",
                            padding: "8px 16px",
                            color: "#e2e8f0",
                            cursor: "pointer",
                            fontSize: "11px",
                            fontWeight: "600",
                            fontFamily: "inherit"
                          }}
                        >
                          {mode === "single" ? "Single" : "Bulk"}
                        </button>
                      ))}
                    </div>
                    <div style={{ fontSize: "40px", marginBottom: 10 }}>📂</div>
                    <div style={{ color: "#818cf8", fontSize: "14px", fontWeight: "600", letterSpacing: "1px" }}>
                      UPLOAD DOCUMENTS TO BEGIN
                    </div>
                    <div style={{ color: "#4b5563", fontSize: "11px", marginTop: 8 }}>
                      PDF, TXT, MD, CSV, DOCX supported
                    </div>
                    <input ref={fileInputRef} type="file" multiple accept=".txt,.md,.csv,.pdf,.docx" style={{ display: "none" }} onChange={e => handleFiles(e.target.files)} />
                  </div>
                </GlowCard>
              )}

              {stats.totalDocs > 0 && (
                <div style={{ 
                  display: "flex", 
                  gap: 8, 
                  flexWrap: "wrap", 
                  padding: "16px 0",
                  animation: "msgSlide 0.5s ease"
                }}>
                  {documents.map((doc, i) => (
                    <div key={i} style={{
                      padding: "8px 16px",
                      borderRadius: "20px",
                      background: "rgba(99, 102, 241, 0.15)",
                      border: "1px solid rgba(99, 102, 241, 0.3)",
                      fontSize: "11px",
                      color: "#a5b4fc",
                      display: "flex",
                      alignItems: "center",
                      gap: 8
                    }}>
                      <span>📄</span>
                      <span style={{ maxWidth: 150, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {doc.name}
                      </span>
                    </div>
                  ))}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      padding: "8px 16px",
                      borderRadius: "20px",
                      background: "transparent",
                      border: "1px dashed rgba(99, 102, 241, 0.3)",
                      fontSize: "11px",
                      color: "#6b7280",
                      cursor: "pointer",
                      transition: "all 0.3s ease"
                    }}
                  >
                    + Add
                  </button>
                  <input ref={fileInputRef} type="file" multiple accept=".txt,.md,.csv,.pdf,.docx" style={{ display: "none" }} onChange={e => handleFiles(e.target.files)} />
                </div>
              )}

              {messages.length > 0 && (
                <div style={{ display: "flex", justifyContent: "flex-end", padding: "10px 0" }}>
                  <button
                    onClick={clearChat}
                    style={{
                      background: "transparent",
                      border: "1px solid rgba(99, 102, 241, 0.2)",
                      borderRadius: "8px",
                      padding: "6px 12px",
                      color: "#6b7280",
                      cursor: "pointer",
                      fontSize: "11px",
                      fontFamily: "inherit"
                    }}
                  >
                    Clear Chat
                  </button>
                </div>
              )}

              <div style={{
                flex: 1,
                overflowY: "auto",
                padding: "20px 0",
                display: "flex",
                flexDirection: "column",
                gap: 16,
                minHeight: 300
              }}>
                {messages.length === 0 && stats.totalDocs > 0 && (
                  <div style={{ textAlign: "center", padding: "40px 0" }}>
                    <p style={{ color: "#4b5563", fontSize: "12px", letterSpacing: "2px", marginBottom: 20, textTransform: "uppercase" }}>
                      ◆ Try asking
                    </p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center" }}>
                      {suggestedQuestions.map((q, i) => (
                        <button
                          key={i}
                          onClick={() => { setInput(q); textareaRef.current?.focus(); }}
                          style={{
                            background: "rgba(99, 102, 241, 0.1)",
                            border: "1px solid rgba(99, 102, 241, 0.2)",
                            borderRadius: "12px",
                            padding: "12px 20px",
                            color: "#a5b4fc",
                            cursor: "pointer",
                            fontSize: "12px",
                            fontFamily: "inherit",
                            transition: "all 0.3s ease"
                          }}
                          onMouseEnter={(e) => {
                            e.target.style.background = "rgba(99, 102, 241, 0.2)";
                            e.target.style.borderColor = "#6366f1";
                          }}
                          onMouseLeave={(e) => {
                            e.target.style.background = "rgba(99, 102, 241, 0.1)";
                            e.target.style.borderColor = "rgba(99, 102, 241, 0.2)";
                          }}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className="msg-enter"
                    style={{
                      display: "flex",
                      justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
                      gap: 12,
                      animationDelay: `${i * 0.05}s`
                    }}
                  >
                    {msg.role === "assistant" && (
                      <div style={{
                        width: 44,
                        height: 44,
                        borderRadius: "14px",
                        background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "20px",
                        flexShrink: 0,
                        boxShadow: "0 0 30px rgba(99, 102, 241, 0.4)"
                      }}>
                        ⬡
                      </div>
                    )}
                    <div style={{
                      maxWidth: "70%",
                      background: msg.role === "user"
                        ? "linear-gradient(135deg, rgba(99, 102, 241, 0.3), rgba(139, 92, 246, 0.3))"
                        : "rgba(15, 15, 35, 0.9)",
                      border: msg.role === "user" ? "none" : "1px solid rgba(99, 102, 241, 0.2)",
                      borderRadius: msg.role === "user" ? "20px 20px 4px 20px" : "20px 20px 20px 4px",
                      padding: "18px 22px",
                      fontSize: "14px",
                      lineHeight: 1.7,
                      backdropFilter: "blur(10px)"
                    }}>
                      {msg.role === "assistant" ? (
                        <>
                          <p dangerouslySetInnerHTML={{ __html: formatContent(msg.content) }} />
                          {msg.contextsUsed > 0 && (
                            <div style={{
                              marginTop: 12,
                              paddingTop: 12,
                              borderTop: "1px solid rgba(99, 102, 241, 0.2)",
                              fontSize: "10px",
                              color: "#6366f1",
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                              letterSpacing: "1px"
                            }}>
                              ◈ Retrieved {msg.contextsUsed} chunks via RAG
                            </div>
                          )}
                        </>
                      ) : (
                        <span style={{ color: "#e2e8f0" }}>{msg.content}</span>
                      )}
                    </div>
                    {msg.role === "user" && (
                      <div style={{
                        width: 44,
                        height: 44,
                        borderRadius: "14px",
                        background: "rgba(30, 30, 60, 0.8)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "20px",
                        flexShrink: 0,
                        border: "1px solid rgba(99, 102, 241, 0.2)"
                      }}>
                        👤
                      </div>
                    )}
                  </div>
                ))}

                {loading && (
                  <div className="msg-enter" style={{ display: "flex", gap: 12 }}>
                    <div style={{
                      width: 44,
                      height: 44,
                      borderRadius: "14px",
                      background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "20px"
                    }}>
                      ⬡
                    </div>
                    <div style={{
                      background: "rgba(15, 15, 35, 0.9)",
                      borderRadius: "20px 20px 20px 4px",
                      padding: "18px 24px",
                      display: "flex",
                      gap: 6,
                      alignItems: "center",
                      border: "1px solid rgba(99, 102, 241, 0.2)"
                    }}>
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#6366f1", animation: "pulse-glow 1s infinite" }} />
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#8b5cf6", animation: "pulse-glow 1s infinite 0.2s" }} />
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#06b6d4", animation: "pulse-glow 1s infinite 0.4s" }} />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <div style={{
                paddingTop: 20,
                paddingBottom: 20
              }}>
                <div style={{
                  background: "rgba(15, 15, 35, 0.9)",
                  backdropFilter: "blur(20px)",
                  borderRadius: "24px",
                  padding: "16px 20px",
                  display: "flex",
                  gap: 14,
                  alignItems: "flex-end",
                  border: "1px solid rgba(99, 102, 241, 0.2)",
                  boxShadow: "0 0 60px rgba(99, 102, 241, 0.1)"
                }}>
                  <textarea
                    ref={textareaRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={stats.totalDocs > 0 ? "Ask anything about your documents..." : "Upload documents first..."}
                    disabled={loading}
                    rows={1}
                    style={{
                      flex: 1,
                      background: "transparent",
                      border: "none",
                      color: "#e2e8f0",
                      fontSize: "14px",
                      fontFamily: "inherit",
                      lineHeight: 1.6,
                      maxHeight: 120,
                      minHeight: 24,
                      resize: "none"
                    }}
                  />
                  <NeonButton
                    onClick={sendMessage}
                    disabled={loading || !input.trim()}
                  >
                    {loading ? "⏳" : "➤"}
                  </NeonButton>
                </div>
                <div style={{ 
                  textAlign: "center", 
                  fontSize: "10px", 
                  color: "#374151", 
                  marginTop: 12,
                  letterSpacing: "3px",
                  textTransform: "uppercase"
                }}>
                  AirGap AI • Milvus • Ollama • Offline Ready
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
