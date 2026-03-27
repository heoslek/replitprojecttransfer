import { Router, type IRouter } from "express";

const router: IRouter = Router();

interface ChatMessage {
  id: string;
  sessionId: string;
  from: "user" | "support";
  text: string;
  time: string;
  timestamp: number;
}

interface ChatSession {
  id: string;
  messages: ChatMessage[];
  createdAt: number;
  lastActivity: number;
}

const sessions = new Map<string, ChatSession>();

const ADMIN_PASSWORD = process.env["ADMIN_CHAT_PASSWORD"] || "hellcase2024";

router.post("/chat/message", (req, res) => {
  const { sessionId, text } = req.body;
  if (!sessionId || !text) {
    res.status(400).json({ error: "sessionId and text are required" });
    return;
  }

  let session = sessions.get(sessionId);
  if (!session) {
    session = {
      id: sessionId,
      messages: [],
      createdAt: Date.now(),
      lastActivity: Date.now(),
    };
    sessions.set(sessionId, session);
  }

  const msg: ChatMessage = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    sessionId,
    from: "user",
    text,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    timestamp: Date.now(),
  };

  session.messages.push(msg);
  session.lastActivity = Date.now();

  res.json({ success: true, message: msg });
});

router.post("/chat/admin/login", (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) {
    res.json({ success: true });
  } else {
    res.status(401).json({ error: "Invalid password" });
  }
});

router.get("/chat/admin/sessions", (req, res) => {
  const { password } = req.query;
  if (password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const allSessions = Array.from(sessions.values())
    .sort((a, b) => b.lastActivity - a.lastActivity)
    .map((s) => ({
      id: s.id,
      messageCount: s.messages.length,
      lastMessage: s.messages[s.messages.length - 1]?.text || "",
      lastFrom: s.messages[s.messages.length - 1]?.from || "",
      lastActivity: s.lastActivity,
      createdAt: s.createdAt,
    }));

  res.json({ sessions: allSessions });
});

router.get("/chat/admin/messages/:sessionId", (req, res) => {
  const { password } = req.query;
  if (password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const session = sessions.get(req.params.sessionId);
  if (!session) {
    res.json({ messages: [] });
    return;
  }

  res.json({ messages: session.messages });
});

router.post("/chat/admin/reply", (req, res) => {
  const { password, sessionId, text } = req.body;
  if (password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const session = sessions.get(sessionId);
  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  const msg: ChatMessage = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    sessionId,
    from: "support",
    text,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    timestamp: Date.now(),
  };

  session.messages.push(msg);
  session.lastActivity = Date.now();

  res.json({ success: true, message: msg });
});

router.get("/chat/poll/:sessionId", (req, res) => {
  const { since } = req.query;
  const session = sessions.get(req.params.sessionId);
  if (!session) {
    res.json({ messages: [] });
    return;
  }

  const sinceTs = Number(since) || 0;
  const newMessages = session.messages.filter((m) => m.timestamp > sinceTs);
  res.json({ messages: newMessages });
});

export default router;
