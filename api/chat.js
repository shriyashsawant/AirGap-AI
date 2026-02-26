export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const baseUrl = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
    const model = process.env.OLLAMA_MODEL || "llama3.2";

    const { system, messages } = req.body || {};

    if (!system || !messages) {
      return res.status(400).json({
        error: "Request body must include 'system' and 'messages'.",
      });
    }

    const ollamaMessages = messages.map(msg => {
      if (typeof msg.content === "string") {
        return { role: msg.role, content: msg.content };
      }
      if (Array.isArray(msg.content)) {
        const textContent = msg.content.find(c => c.type === "text");
        return { role: msg.role, content: textContent?.text || "" };
      }
      return { role: msg.role, content: String(msg.content) };
    });

    const ollamaRes = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: system },
          ...ollamaMessages
        ],
        stream: false,
      }),
    });

    if (!ollamaRes.ok) {
      const errorText = await ollamaRes.text();
      return res.status(ollamaRes.status).json({
        error: `Ollama API error: ${ollamaRes.status} ${ollamaRes.statusText} - ${errorText}`,
      });
    }

    const data = await ollamaRes.json();

    return res.status(200).json({
      content: [
        {
          type: "text",
          text: data.message?.content || "No response from model"
        }
      ]
    });
  } catch (err) {
    console.error("Error in /api/chat:", err);
    return res.status(500).json({
      error: err.message || "Unexpected server error while calling Ollama API.",
    });
  }
}


