import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ShieldCheck, MessageCircle, Send, Lock } from "lucide-react";

const BASE = import.meta.env.BASE_URL;

function Linkify({ text, className }: { text: string; className?: string }) {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);
  return (
    <span>
      {parts.map((part, i) =>
        urlRegex.test(part) ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer" className={`underline break-all ${className || ""}`}>{part}</a>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </span>
  );
}

interface ChatMessage {
  id: string;
  sessionId: string;
  from: "user" | "support";
  text: string;
  time: string;
  date?: string;
  timestamp: number;
  type?: "text" | "image" | "file";
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
}

interface SessionSummary {
  id: string;
  messageCount: number;
  lastMessage: string;
  lastFrom: string;
  lastActivity: number;
  createdAt: number;
  typing?: boolean;
  senderName?: string | null;
}

export default function AdminPanel() {
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [replyText, setReplyText] = useState("");
  const [screenShareFrame, setScreenShareFrame] = useState<string | null>(null);
  const [screenShareActive, setScreenShareActive] = useState(false);
  const [showScreenViewer, setShowScreenViewer] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const storedPassword = useRef("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevMsgCountRef = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const titleIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const originalTitle = useRef(document.title);

  const getAudioCtx = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtxRef.current.state === "suspended") audioCtxRef.current.resume();
    return audioCtxRef.current;
  };

  const playNotifSound = () => {
    try {
      const ctx = getAudioCtx();
      const notes = [
        { freq: 293.66, start: 0, dur: 0.12 },
        { freq: 293.66, start: 0.13, dur: 0.08 },
        { freq: 369.99, start: 0.22, dur: 0.1 },
        { freq: 440.00, start: 0.33, dur: 0.12 },
        { freq: 587.33, start: 0.46, dur: 0.25 },
        { freq: 523.25, start: 0.72, dur: 0.08 },
        { freq: 440.00, start: 0.81, dur: 0.08 },
        { freq: 369.99, start: 0.90, dur: 0.15 },
      ];
      const now = ctx.currentTime;
      notes.forEach(({ freq, start, dur }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.15, now + start);
        gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + start);
        osc.stop(now + start + dur + 0.01);
      });
    } catch {}
  };

  const flashTitle = () => {
    if (titleIntervalRef.current) return;
    let toggle = false;
    titleIntervalRef.current = setInterval(() => {
      document.title = toggle ? originalTitle.current : "James Brown - I Feel Good";
      toggle = !toggle;
    }, 1000);
  };

  const stopFlashTitle = () => {
    if (titleIntervalRef.current) {
      clearInterval(titleIntervalRef.current);
      titleIntervalRef.current = null;
      document.title = originalTitle.current;
    }
  };

  useEffect(() => {
    const handler = () => { getAudioCtx(); stopFlashTitle(); };
    window.addEventListener("click", handler, { once: false });
    window.addEventListener("focus", stopFlashTitle);
    return () => {
      window.removeEventListener("click", handler);
      window.removeEventListener("focus", stopFlashTitle);
    };
  }, []);

  const handleLogin = async () => {
    try {
      const res = await fetch("/api/chat/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        storedPassword.current = password;
        setAuthenticated(true);
        setLoginError("");
      } else {
        setLoginError("Invalid password");
      }
    } catch {
      setLoginError("Connection error");
    }
  };

  useEffect(() => {
    if (!authenticated) return;
    const fetchSessions = async () => {
      try {
        const res = await fetch(`/api/chat/admin/sessions?password=${encodeURIComponent(storedPassword.current)}`);
        const data = await res.json();
        setSessions(data.sessions || []);
      } catch {}
    };
    fetchSessions();
    const interval = setInterval(fetchSessions, 3000);
    return () => clearInterval(interval);
  }, [authenticated]);

  useEffect(() => {
    if (!authenticated || !selectedSession) return;
    const fetchMessages = async () => {
      try {
        const res = await fetch(`/api/chat/admin/messages/${selectedSession}?password=${encodeURIComponent(storedPassword.current)}`);
        const data = await res.json();
        const msgs = data.messages || [];
        const userMsgs = msgs.filter((m: ChatMessage) => m.from === "user");
        if (userMsgs.length > prevMsgCountRef.current && prevMsgCountRef.current > 0) {
          playNotifSound();
          flashTitle();
        }
        prevMsgCountRef.current = userMsgs.length;
        setMessages(msgs);
      } catch {}
    };
    fetchMessages();
    const interval = setInterval(fetchMessages, 2000);
    return () => clearInterval(interval);
  }, [authenticated, selectedSession]);

  useEffect(() => {
    if (!authenticated || !selectedSession) {
      setScreenShareActive(false);
      setScreenShareFrame(null);
      return;
    }
    const pollScreen = async () => {
      try {
        const res = await fetch(`/api/chat/admin/screen-share/${selectedSession}?password=${encodeURIComponent(storedPassword.current)}`);
        const data = await res.json();
        setScreenShareActive(data.active || false);
        if (data.active && data.frameData) {
          setScreenShareFrame(data.frameData);
        } else {
          setScreenShareFrame(null);
        }
      } catch {}
    };
    pollScreen();
    const interval = setInterval(pollScreen, 800);
    return () => clearInterval(interval);
  }, [authenticated, selectedSession]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleReply = async () => {
    if (!replyText.trim() || !selectedSession) return;
    try {
      await fetch("/api/chat/admin/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password: storedPassword.current,
          sessionId: selectedSession,
          text: replyText.trim(),
        }),
      });
      setReplyText("");
    } catch {}
  };

  const handleAdminTyping = () => {
    if (!selectedSession) return;
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    fetch("/api/chat/typing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: selectedSession, from: "support", isTyping: true, password: storedPassword.current }),
    }).catch(() => {});
    typingTimeoutRef.current = setTimeout(() => {
      fetch("/api/chat/typing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: selectedSession, from: "support", isTyping: false, password: storedPassword.current }),
      }).catch(() => {});
    }, 3000);
  };

  const captureAdminScreen = async () => {
    if (!selectedSession) return;
    if (!navigator.mediaDevices?.getDisplayMedia) {
      alert("Screen sharing is not supported in this browser. Please open the site in its own browser tab.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = stream.getVideoTracks()[0];
      const imageCapture = typeof ImageCapture !== "undefined" ? new ImageCapture(track) : null;
      let blob: Blob | null = null;
      if (imageCapture) {
        try { blob = await imageCapture.takePhoto(); } catch {}
      }
      if (!blob) {
        const videoEl = document.createElement("video");
        videoEl.srcObject = stream;
        videoEl.muted = true;
        await videoEl.play();
        await new Promise((r) => setTimeout(r, 200));
        const c = document.createElement("canvas");
        c.width = videoEl.videoWidth;
        c.height = videoEl.videoHeight;
        c.getContext("2d")!.drawImage(videoEl, 0, 0);
        blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      }
      track.stop();
      stream.getTracks().forEach((t) => t.stop());
      if (blob) {
        const file = new File([blob], `admin-screenshot-${Date.now()}.png`, { type: "image/png" });
        sendAdminFile(file);
      }
    } catch (err: any) {
      if (err?.name !== "NotAllowedError") {
        alert("Screen sharing is not available. Please open the site in its own browser tab.");
      }
    }
  };

  const sendAdminFile = async (file: File) => {
    if (!selectedSession) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      try {
        await fetch("/api/chat/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: selectedSession,
            from: "support",
            fileName: file.name,
            fileData: base64,
            fileType: file.type,
            password: storedPassword.current,
          }),
        });
      } catch {}
    };
    reader.readAsDataURL(file);
  };

  const handleAdminPaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith("image/")) {
        e.preventDefault();
        const file = items[i].getAsFile();
        if (file) sendAdminFile(file);
        return;
      }
    }
  };

  const deleteMessage = async (messageId: string) => {
    if (!selectedSession) return;
    try {
      await fetch(`/api/chat/admin/message/${selectedSession}/${messageId}?password=${encodeURIComponent(storedPassword.current)}`, {
        method: "DELETE",
      });
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
    } catch {}
  };

  const deleteSession = async (sessionId: string) => {
    try {
      await fetch(`/api/chat/admin/session/${sessionId}?password=${encodeURIComponent(storedPassword.current)}`, {
        method: "DELETE",
      });
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (selectedSession === sessionId) {
        setSelectedSession(null);
        setMessages([]);
      }
    } catch {}
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  };

  const userIsTyping = sessions.find((s) => s.id === selectedSession)?.typing;

  if (!authenticated) {
    return (
      <div className="dark min-h-screen w-full bg-background flex items-center justify-center px-4">
        <Card className="w-full max-w-sm shadow-xl border-border/60">
          <CardHeader className="text-center space-y-2">
            <div className="flex justify-center">
              <div className="h-12 w-12 rounded-full bg-orange-500/20 flex items-center justify-center">
                <Lock className="h-6 w-6 text-orange-400" />
              </div>
            </div>
            <h1 className="text-lg font-bold text-foreground">Admin Panel</h1>
            <p className="text-xs text-muted-foreground">Enter password to access chat management</p>
          </CardHeader>
          <Separator />
          <CardContent className="pt-5 space-y-4">
            <Input
              type="password"
              placeholder="Enter admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              className="text-sm"
            />
            {loginError && (
              <p className="text-xs text-red-400">{loginError}</p>
            )}
            <Button
              onClick={handleLogin}
              className="w-full bg-gradient-to-r from-orange-500 to-yellow-500 text-white font-semibold"
            >
              Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="dark min-h-screen w-full bg-background">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.pdf,.doc,.docx,.txt,.zip"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) sendAdminFile(file);
          e.target.value = "";
        }}
      />
      <div className="flex h-screen">
        <div className="w-80 border-r border-border flex flex-col">
          <div className="p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <img
                src={`${BASE}logos/hellcase-flame.png`}
                alt="Hellcase"
                className="w-6 h-6 object-contain"
              />
              <h1 className="text-sm font-bold text-foreground">Chat Admin</h1>
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">
              {sessions.length} active session{sessions.length !== 1 ? "s" : ""}
            </p>
          </div>

          <div className="flex-1 overflow-y-auto">
            {sessions.length === 0 && (
              <div className="p-4 text-center">
                <MessageCircle className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">No active chats</p>
              </div>
            )}
            {sessions.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedSession(s.id)}
                className={`w-full text-left p-3 border-b border-border/50 hover:bg-muted/40 transition-colors ${
                  selectedSession === s.id ? "bg-orange-500/10 border-l-2 border-l-orange-500" : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-foreground truncate">
                    {s.senderName || `Session ${s.id.slice(0, 8)}`}
                  </p>
                  <span className="text-[9px] text-muted-foreground">
                    {new Date(s.lastActivity).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                  {s.lastFrom === "user" ? "Client: " : "You: "}{s.lastMessage}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[9px] text-orange-400">{s.messageCount} messages</span>
                  {s.typing && (
                    <span className="text-[9px] text-green-400 animate-pulse">typing...</span>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSession(s.id);
                    }}
                    className="ml-auto text-[9px] text-red-400 hover:text-red-300 transition-colors"
                    title="Remove chat"
                  >
                    ✕ Remove
                  </button>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 flex flex-col">
          {!selectedSession ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <ShieldCheck className="h-12 w-12 text-muted-foreground/20 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">Select a chat session to start replying</p>
              </div>
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-border bg-muted/20">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {sessions.find((s) => s.id === selectedSession)?.senderName || `Session ${selectedSession.slice(0, 8)}`}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {messages.length} messages
                    </p>
                  </div>
                  {screenShareActive && (
                    <button
                      onClick={() => setShowScreenViewer(!showScreenViewer)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        showScreenViewer
                          ? "bg-red-500/20 text-red-400 hover:bg-red-500/30"
                          : "bg-green-500/20 text-green-400 hover:bg-green-500/30 animate-pulse"
                      }`}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                      {showScreenViewer ? "Hide Screen" : "View Screen"}
                    </button>
                  )}
                </div>
              </div>

              {showScreenViewer && screenShareActive && screenShareFrame && (
                <div className="border-b border-border bg-black/40 p-2">
                  <div className="relative">
                    <img
                      src={screenShareFrame}
                      alt="Client screen share"
                      className="w-full h-auto rounded border border-border/40 cursor-pointer"
                      onClick={() => {
                        const win = window.open();
                        if (win) {
                          win.document.write(`<img src="${screenShareFrame}" style="max-width:100%;height:auto;" />`);
                          win.document.title = "Client Screen Share";
                        }
                      }}
                    />
                    <span className="absolute top-2 left-2 bg-green-500/80 text-white text-[9px] px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                      LIVE
                    </span>
                  </div>
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {messages.map((msg, i) => {
                  const showDate = i === 0 || msg.date !== messages[i - 1]?.date;
                  return (
                    <div key={msg.id}>
                      {showDate && msg.date && (
                        <div className="flex justify-center my-3">
                          <span className="text-[10px] text-muted-foreground bg-muted/60 px-3 py-0.5 rounded-full">{msg.date}</span>
                        </div>
                      )}
                      <div className={`flex ${msg.from === "support" ? "justify-end" : "justify-start"} group`}>
                        <div className={`max-w-[60%] rounded-lg px-3 py-2 text-sm relative ${
                          msg.from === "support"
                            ? "bg-orange-500 text-white"
                            : "bg-muted border border-border text-foreground"
                        }`}>
                          {msg.from === "support" && (
                            <button
                              onClick={() => deleteMessage(msg.id)}
                              className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-400"
                              title="Delete message"
                            >
                              ✕
                            </button>
                          )}
                          <p className="text-[9px] font-semibold mb-0.5 opacity-70 flex items-center gap-1">
                            {msg.from === "support" && (
                              <img src={`${BASE}logos/hellcase-flame.png`} alt="" className="w-3 h-3 object-contain inline" />
                            )}
                            {msg.from === "support" ? "You (Support)" : "Client"}
                          </p>
                          {msg.type === "image" && msg.fileUrl && (
                            <a href={msg.fileUrl} target="_blank" rel="noopener noreferrer" download={msg.fileName}>
                              <img src={msg.fileUrl} alt={msg.fileName || "Image"} className="max-w-full max-h-64 rounded mb-1 cursor-pointer hover:opacity-80" />
                            </a>
                          )}
                          {msg.type === "file" && msg.fileUrl && (
                            <a
                              href={msg.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              download={msg.fileName}
                              className={`flex items-center gap-2 mb-1 ${msg.from === "support" ? "text-white underline" : "text-orange-400 underline"}`}
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                              <span className="truncate text-xs">{msg.fileName} {msg.fileSize ? `(${formatFileSize(msg.fileSize)})` : ""}</span>
                            </a>
                          )}
                          {msg.type !== "image" && <p><Linkify text={msg.text} className={msg.from === "support" ? "text-white" : "text-orange-400"} /></p>}
                          <p className={`text-[9px] mt-1 ${msg.from === "support" ? "text-white/60" : "text-muted-foreground"}`}>
                            {msg.time}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {userIsTyping && (
                  <div className="flex justify-start">
                    <div className="bg-muted border border-border rounded-lg px-3 py-2 text-sm text-muted-foreground">
                      <span className="text-[9px] font-semibold mb-0.5 block opacity-70">Client</span>
                      <span className="flex items-center gap-1">
                        <span className="animate-bounce inline-block" style={{animationDelay: "0ms"}}>●</span>
                        <span className="animate-bounce inline-block" style={{animationDelay: "150ms"}}>●</span>
                        <span className="animate-bounce inline-block" style={{animationDelay: "300ms"}}>●</span>
                      </span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="p-4 border-t border-border">
                <div className="flex gap-2 items-center">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-muted-foreground hover:text-orange-400 transition-colors p-1"
                    title="Attach file or image"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
                  </button>
                  <button
                    onClick={captureAdminScreen}
                    className="text-muted-foreground hover:text-orange-400 transition-colors p-1"
                    title="Share screen"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                  </button>
                  <Input
                    placeholder="Type your reply..."
                    value={replyText}
                    onChange={(e) => {
                      setReplyText(e.target.value);
                      handleAdminTyping();
                    }}
                    onPaste={handleAdminPaste}
                    onKeyDown={(e) => e.key === "Enter" && handleReply()}
                    className="text-sm"
                  />
                  <Button
                    onClick={handleReply}
                    disabled={!replyText.trim()}
                    className="bg-gradient-to-r from-orange-500 to-yellow-500 text-white hover:opacity-90"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
