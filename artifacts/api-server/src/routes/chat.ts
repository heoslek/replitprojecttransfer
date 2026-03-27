import { Router, type IRouter } from "express";
import { randomBytes } from "crypto";
import fs from "fs";
import path from "path";

const router: IRouter = Router();

const UPLOAD_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

interface ChatMessage {
  id: string;
  sessionId: string;
  from: "user" | "support";
  text: string;
  time: string;
  date: string;
  timestamp: number;
  type: "text" | "image" | "file";
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
}

interface ChatSession {
  id: string;
  messages: ChatMessage[];
  deletedMessageIds: string[];
  createdAt: number;
  lastActivity: number;
  typing: { user: boolean; support: boolean; userLastUpdate: number; supportLastUpdate: number };
  screenShare?: { active: boolean; frameData: string; updatedAt: number };
  senderName?: string;
}

const sessions = new Map<string, ChatSession>();

const ADMIN_PASSWORD = process.env["ADMIN_CHAT_PASSWORD"] || "hellcase2024";

function getSession(sessionId: string): ChatSession {
  let session = sessions.get(sessionId);
  if (!session) {
    session = {
      id: sessionId,
      messages: [],
      deletedMessageIds: [],
      createdAt: Date.now(),
      lastActivity: Date.now(),
      typing: { user: false, support: false, userLastUpdate: 0, supportLastUpdate: 0 },
    };
    sessions.set(sessionId, session);
  }
  return session;
}

function makeMsg(sessionId: string, from: "user" | "support", text: string, type: "text" | "image" | "file" = "text", extra: Partial<ChatMessage> = {}): ChatMessage {
  const now = new Date();
  return {
    id: `${Date.now()}-${randomBytes(4).toString("hex")}`,
    sessionId,
    from,
    text,
    time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    date: now.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }),
    timestamp: Date.now(),
    type,
    ...extra,
  };
}

router.post("/chat/message", (req, res) => {
  const { sessionId, text, senderName } = req.body;
  if (!sessionId || !text) {
    res.status(400).json({ error: "sessionId and text are required" });
    return;
  }

  const session = getSession(sessionId);
  if (senderName && !session.senderName) {
    session.senderName = senderName;
  }
  const msg = makeMsg(sessionId, "user", text);
  session.messages.push(msg);
  session.lastActivity = Date.now();
  session.typing.user = false;

  res.json({ success: true, message: msg });
});

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp", ".pdf", ".doc", ".docx", ".txt", ".zip"]);
const MAX_FILE_SIZE = 10 * 1024 * 1024;

router.post("/chat/upload", (req, res) => {
  const contentType = req.headers["content-type"] || "";
  if (!contentType.includes("application/json")) {
    res.status(400).json({ error: "Expected JSON with base64 data" });
    return;
  }

  const { sessionId, from, fileName, fileData, fileType, password } = req.body;
  if (!sessionId || !fileData || !fileName) {
    res.status(400).json({ error: "sessionId, fileName, and fileData are required" });
    return;
  }

  const sender = from === "support" ? "support" : "user";
  if (sender === "support" && password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const ext = path.extname(fileName).toLowerCase() || ".bin";
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    res.status(400).json({ error: "File type not allowed" });
    return;
  }

  const base64Data = fileData.replace(/^data:[^;]+;base64,/, "");
  const buffer = Buffer.from(base64Data, "base64");
  if (buffer.length > MAX_FILE_SIZE) {
    res.status(400).json({ error: "File too large (max 10MB)" });
    return;
  }

  const safeFileName = `${Date.now()}-${randomBytes(4).toString("hex")}${ext}`;
  const filePath = path.join(UPLOAD_DIR, safeFileName);
  fs.writeFileSync(filePath, buffer);

  const isImage = (fileType || "").startsWith("image/") || /\.(jpg|jpeg|png|gif|webp)$/i.test(fileName);
  const fileUrl = `/api/chat/file/${safeFileName}`;

  const session = getSession(sessionId);
  const msg = makeMsg(sessionId, sender as "user" | "support", isImage ? "Sent an image" : `Sent a file: ${fileName}`, isImage ? "image" : "file", {
    fileUrl,
    fileName,
    fileSize: buffer.length,
  });

  session.messages.push(msg);
  session.lastActivity = Date.now();

  res.json({ success: true, message: msg });
});

router.get("/chat/file/:fileName", (req, res) => {
  const filePath = path.join(UPLOAD_DIR, req.params.fileName);
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: "File not found" });
    return;
  }
  res.sendFile(filePath);
});

router.post("/chat/typing", (req, res) => {
  const { sessionId, from, isTyping, password } = req.body;
  if (!sessionId) {
    res.status(400).json({ error: "sessionId is required" });
    return;
  }
  if (from === "support" && password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const session = getSession(sessionId);
  if (from === "support") {
    session.typing.support = !!isTyping;
    session.typing.supportLastUpdate = Date.now();
  } else {
    session.typing.user = !!isTyping;
    session.typing.userLastUpdate = Date.now();
  }
  res.json({ success: true });
});

router.get("/chat/typing/:sessionId", (req, res) => {
  const session = sessions.get(req.params.sessionId);
  if (!session) {
    res.json({ user: false, support: false });
    return;
  }
  const now = Date.now();
  res.json({
    user: (now - session.typing.userLastUpdate > 5000) ? false : session.typing.user,
    support: (now - session.typing.supportLastUpdate > 5000) ? false : session.typing.support,
  });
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
      typing: s.typing.user && (Date.now() - s.typing.userLastUpdate < 5000),
      senderName: s.senderName || null,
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

  const msg = makeMsg(sessionId, "support", text);
  session.messages.push(msg);
  session.lastActivity = Date.now();
  session.typing.support = false;

  res.json({ success: true, message: msg });
});

router.delete("/chat/admin/message/:sessionId/:messageId", (req, res) => {
  const { password } = req.query;
  if (password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const session = sessions.get(req.params.sessionId);
  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }
  session.messages = session.messages.filter((m) => m.id !== req.params.messageId);
  session.deletedMessageIds.push(req.params.messageId);
  res.json({ success: true });
});

router.delete("/chat/admin/session/:sessionId", (req, res) => {
  const { password } = req.query;
  if (password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  sessions.delete(req.params.sessionId);
  res.json({ success: true });
});

router.get("/chat/poll/:sessionId", (req, res) => {
  const { since } = req.query;
  const session = sessions.get(req.params.sessionId);
  if (!session) {
    res.json({ messages: [], typing: { support: false } });
    return;
  }

  const sinceTs = Number(since) || 0;
  const newMessages = session.messages.filter((m) => m.timestamp > sinceTs);
  res.json({
    messages: newMessages,
    deletedMessageIds: session.deletedMessageIds,
    typing: { support: (Date.now() - session.typing.supportLastUpdate > 5000) ? false : session.typing.support },
  });
});

router.post("/chat/screen-share/frame", (req, res) => {
  const { sessionId, frameData } = req.body;
  if (!sessionId || !frameData) {
    res.status(400).json({ error: "sessionId and frameData required" });
    return;
  }
  const session = getSession(sessionId);
  session.screenShare = { active: true, frameData, updatedAt: Date.now() };
  res.json({ success: true });
});

router.post("/chat/screen-share/stop", (req, res) => {
  const { sessionId } = req.body;
  if (!sessionId) {
    res.status(400).json({ error: "sessionId required" });
    return;
  }
  const session = sessions.get(sessionId);
  if (session?.screenShare) {
    session.screenShare.active = false;
    session.screenShare.frameData = "";
  }
  res.json({ success: true });
});

router.get("/chat/admin/screen-share/:sessionId", (req, res) => {
  const { password } = req.query;
  if (password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const session = sessions.get(req.params.sessionId);
  if (!session?.screenShare || !session.screenShare.active || Date.now() - session.screenShare.updatedAt > 10000) {
    res.json({ active: false });
    return;
  }
  res.json({ active: true, frameData: session.screenShare.frameData, updatedAt: session.screenShare.updatedAt });
});

export default router;
