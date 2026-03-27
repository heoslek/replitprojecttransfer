import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ShieldCheck, MessageCircle, Send, Lock } from "lucide-react";

const BASE = import.meta.env.BASE_URL;

interface ChatMessage {
  id: string;
  sessionId: string;
  from: "user" | "support";
  text: string;
  time: string;
  timestamp: number;
}

interface SessionSummary {
  id: string;
  messageCount: number;
  lastMessage: string;
  lastFrom: string;
  lastActivity: number;
  createdAt: number;
}

export default function AdminPanel() {
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [replyText, setReplyText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const storedPassword = useRef("");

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
        setMessages(data.messages || []);
      } catch {}
    };
    fetchMessages();
    const interval = setInterval(fetchMessages, 2000);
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
                    Session {s.id.slice(0, 8)}
                  </p>
                  <span className="text-[9px] text-muted-foreground">
                    {new Date(s.lastActivity).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                  {s.lastFrom === "user" ? "Client: " : "You: "}{s.lastMessage}
                </p>
                <div className="flex items-center gap-1 mt-1">
                  <span className="text-[9px] text-orange-400">{s.messageCount} messages</span>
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
                <p className="text-sm font-semibold text-foreground">
                  Session {selectedSession.slice(0, 8)}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {messages.length} messages
                </p>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.from === "support" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[60%] rounded-lg px-3 py-2 text-sm ${
                      msg.from === "support"
                        ? "bg-orange-500 text-white"
                        : "bg-muted border border-border text-foreground"
                    }`}>
                      <p className="text-[9px] font-semibold mb-0.5 opacity-70">
                        {msg.from === "support" ? "You (Support)" : "Client"}
                      </p>
                      <p>{msg.text}</p>
                      <p className={`text-[9px] mt-1 ${msg.from === "support" ? "text-white/60" : "text-muted-foreground"}`}>
                        {msg.time}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              <div className="p-4 border-t border-border">
                <div className="flex gap-2">
                  <Input
                    placeholder="Type your reply..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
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
