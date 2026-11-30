import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const API_URL = "https://api.groq.com/openai/v1/chat/completions";
const model = process.env.GROQ_MODEL || "openai/gpt-oss-120b";

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    configured: Boolean(process.env.GROQ_API_KEY),
    provider: "Groq",
    model
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: "Groq API key missing. Add GROQ_API_KEY to your .env file and restart NovaChat."
      });
    }

    const { messages, systemPrompt } = req.body ?? {};
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 40) {
      return res.status(400).json({ error: "Send between 1 and 40 messages." });
    }

    const safeMessages = messages.map((m) => {
      if (!["user", "assistant"].includes(m.role) || typeof m.content !== "string") {
        throw new Error("Invalid message format.");
      }
      return { role: m.role, content: m.content.slice(0, 12000) };
    });

    const groqMessages = [
      {
        role: "system",
        content: typeof systemPrompt === "string" && systemPrompt.trim()
          ? systemPrompt.slice(0, 3000)
          : "You are Nova, a helpful, friendly, clear AI assistant. Be accurate and explain things simply."
      },
      ...safeMessages
    ];

    const upstream = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        messages: groqMessages,
        max_tokens: 1200,
        temperature: 0.7
      })
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error("Groq API error:", upstream.status, data);
      if (upstream.status === 429) {
        return res.status(429).json({
          error: "Groq's free usage limit has been reached for now. Wait a little and try again. Your API key and app are still okay."
        });
      }
      if (upstream.status === 401 || upstream.status === 403) {
        return res.status(upstream.status).json({
          error: "Groq rejected the API key. Check that GROQ_API_KEY in your .env file is correct."
        });
      }
      return res.status(502).json({
        error: data?.error?.message || "Groq couldn't complete the request. Please try again."
      });
    }

    const reply = data?.choices?.[0]?.message?.content;
    res.json({ reply: reply || "I couldn't generate a response. Please try again." });
  } catch (error) {
    console.error("Chat API error:", error);
    res.status(500).json({ error: error?.message || "Something went wrong." });
  }
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`NovaChat (Groq) running at http://localhost:${port}`));
