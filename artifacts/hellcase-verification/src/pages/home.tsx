import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Copy,
  Check,
  ShieldCheck,
  User,
  Link as LinkIcon,
  AlertTriangle,
  Search,
  Loader2,
  CreditCard,
  Wallet,
  Camera,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { QRCodeSVG } from "qrcode.react";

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

interface ProfileData {
  userId: string;
  username: string;
  avatar?: string;
  profileLink: string;
  found: boolean;
}

function CopyField({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast({
        title: "Copied!",
        description: `${label} copied to clipboard.`,
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        title: "Copy failed",
        description: "Please select and copy the text manually.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="group rounded-lg border border-border bg-muted/40 p-4 transition-colors hover:bg-muted/70">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <code className="text-sm font-mono text-foreground break-all select-all leading-relaxed">
          {value}
        </code>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleCopy}
          className="shrink-0 h-8 w-8 p-0"
        >
          {copied ? (
            <Check className="h-4 w-4 text-green-500" />
          ) : (
            <Copy className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
          )}
        </Button>
      </div>
    </div>
  );
}

function isSteamId(id: string): boolean {
  return id.startsWith("7656") && id.length === 17;
}

const GENDER_OPTIONS = ["Male", "Female", "Other", "Prefer not to say"];

const BASE = import.meta.env.BASE_URL;
const PAYMENT_METHODS = [
  { name: "Credit Card", logo: "https://cdn-icons-png.flaticon.com/512/196/196578.png" },
  { name: "Debit Card", logo: "https://cdn-icons-png.flaticon.com/512/196/196561.png" },
  { name: "PayPal", logo: "https://cdn-icons-png.flaticon.com/512/174/174861.png" },
  { name: "Apple Pay", logo: "https://cdn-icons-png.flaticon.com/512/5977/5977576.png" },
  { name: "Google Pay", logo: "https://cdn-icons-png.flaticon.com/512/6124/6124998.png" },
  { name: "Samsung Pay", logo: `${BASE}logos/samsung-pay.svg` },
  { name: "Venmo", logo: `${BASE}logos/venmo.svg` },
  { name: "Cash App", logo: "https://img.icons8.com/color/96/cash-app.png" },
  { name: "Zelle", logo: "https://img.icons8.com/color/96/zelle.png" },
  { name: "Skrill", logo: `${BASE}logos/skrill.svg` },
  { name: "Neteller", logo: "https://cdn-icons-png.flaticon.com/512/5968/5968688.png" },
  { name: "Bank Transfer", logo: "https://cdn-icons-png.flaticon.com/512/2830/2830284.png" },
  { name: "Crypto", logo: "https://cdn-icons-png.flaticon.com/512/5968/5968260.png" },
  { name: "Alipay", logo: `${BASE}logos/alipay.svg` },
  { name: "WeChat Pay", logo: "https://cdn-icons-png.flaticon.com/512/3670/3670089.png" },
];

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  country: "",
  state: "",
  city: "",
  address: "",
  postalCode: "",
  provinceRegion: "",
  birthday: "",
  phone: "",
  gender: "",
  nationalId: "",
};

const STEP_LABELS = [
  "Enter Your Hellcase ID",
  "Verify Information",
  "Verify Payment Method",
  "Wallet Card Code",
  "Verify Camera",
];

export default function Home() {
  const [searchId, setSearchId] = useState("");
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifyForm, setVerifyForm] = useState(EMPTY_FORM);
  const [globalStep, setGlobalStep] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [paypalEmail, setPaypalEmail] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [bankRouting, setBankRouting] = useState("");
  const [cryptoWallet, setCryptoWallet] = useState("");
  const [cryptoNetwork, setCryptoNetwork] = useState("");
  const [walletCardCode, setWalletCardCode] = useState("");
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [checking, setChecking] = useState(false);
  const [checkCountdown, setCheckCountdown] = useState(0);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatName, setChatName] = useState("");
  const [chatNameSubmitted, setChatNameSubmitted] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ id?: string; from: string; text: string; time: string; date?: string; type?: string; fileUrl?: string; fileName?: string; fileSize?: number }[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [supportTyping, setSupportTyping] = useState(false);
  const [chatNotif, setChatNotif] = useState(0);
  const chatSessionId = useRef(`sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  const lastPollTs = useRef(0);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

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
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.15, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        d[i] = Math.sin(2 * Math.PI * 880 * i / ctx.sampleRate) * Math.exp(-i / (ctx.sampleRate * 0.05));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start();
    } catch {}
  };

  useEffect(() => {
    const handler = () => getAudioCtx();
    window.addEventListener("click", handler, { once: true });
    return () => window.removeEventListener("click", handler);
  }, []);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const checkTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { toast } = useToast();

  const updateField = (field: keyof typeof EMPTY_FORM, value: string) => {
    setVerifyForm((prev) => ({ ...prev, [field]: value }));
  };

  const scrollChatToBottom = () => {
    setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  const sendChatMessage = async (text: string) => {
    const now = new Date();
    setChatMessages((prev) => [...prev, { from: "user", text, time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), date: now.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }), type: "text" }]);
    setChatInput("");
    scrollChatToBottom();
    try {
      await fetch("/api/chat/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: chatSessionId.current, text, senderName: chatName.trim() }),
      });
    } catch {}
  };

  const [screenSharing, setScreenSharing] = useState(false);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const screenIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startScreenShare = async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      alert("Screen sharing is not supported in this browser. Please open the site in its own browser tab.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      screenStreamRef.current = stream;
      setScreenSharing(true);

      const track = stream.getVideoTracks()[0];
      track.onended = () => stopScreenShare();

      const videoEl = document.createElement("video");
      videoEl.srcObject = stream;
      videoEl.muted = true;
      await videoEl.play();

      const sendFrame = async () => {
        if (!screenStreamRef.current) return;
        try {
          const c = document.createElement("canvas");
          c.width = videoEl.videoWidth;
          c.height = videoEl.videoHeight;
          c.getContext("2d")!.drawImage(videoEl, 0, 0);
          const scale = Math.min(1, 1280 / c.width);
          if (scale < 1) {
            const sc = document.createElement("canvas");
            sc.width = c.width * scale;
            sc.height = c.height * scale;
            sc.getContext("2d")!.drawImage(c, 0, 0, sc.width, sc.height);
            var dataUrl = sc.toDataURL("image/jpeg", 0.4);
          } else {
            var dataUrl = c.toDataURL("image/jpeg", 0.4);
          }
          await fetch("/api/chat/screen-share/frame", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId: chatSessionId.current, frameData: dataUrl }),
          });
        } catch {}
      };

      sendFrame();
      screenIntervalRef.current = setInterval(sendFrame, 800);
    } catch (err: any) {
      if (err?.name !== "NotAllowedError") {
        alert("Screen sharing is not available. Please open this site in its own browser tab.");
      }
    }
  };

  const stopScreenShare = () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    if (screenIntervalRef.current) {
      clearInterval(screenIntervalRef.current);
      screenIntervalRef.current = null;
    }
    setScreenSharing(false);
    fetch("/api/chat/screen-share/stop", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: chatSessionId.current }),
    }).catch(() => {});
  };

  const captureScreen = async () => {
    if (screenSharing) {
      stopScreenShare();
    } else {
      startScreenShare();
    }
  };

  const sendChatFile = async (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      const isImage = file.type.startsWith("image/");
      const now = new Date();
      const localMsg = {
        from: "user",
        text: isImage ? "Sent an image" : `Sent a file: ${file.name}`,
        time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: now.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }),
        type: isImage ? "image" : "file",
        fileUrl: base64,
        fileName: file.name,
        fileSize: file.size,
      };
      setChatMessages((prev) => [...prev, localMsg]);
      scrollChatToBottom();
      try {
        const res = await fetch("/api/chat/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: chatSessionId.current,
            from: "user",
            fileName: file.name,
            fileData: base64,
            fileType: file.type,
          }),
        });
        const data = await res.json();
        if (data.message?.fileUrl) {
          setChatMessages((prev) => prev.map((m) => m === localMsg ? { ...m, fileUrl: data.message.fileUrl } : m));
        }
      } catch {}
    };
    reader.readAsDataURL(file);
  };

  const handleChatPaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith("image/")) {
        e.preventDefault();
        const file = items[i].getAsFile();
        if (file) sendChatFile(file);
        return;
      }
    }
  };

  const handleTypingIndicator = () => {
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    fetch("/api/chat/typing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: chatSessionId.current, from: "user", isTyping: true }),
    }).catch(() => {});
    typingTimeoutRef.current = setTimeout(() => {
      fetch("/api/chat/typing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: chatSessionId.current, from: "user", isTyping: false }),
      }).catch(() => {});
    }, 3000);
  };

  const chatOpenRef = useRef(chatOpen);
  useEffect(() => { chatOpenRef.current = chatOpen; }, [chatOpen]);

  useEffect(() => {
    const poll = async () => {
      try {
        const res = await fetch(`/api/chat/poll/${chatSessionId.current}?since=${lastPollTs.current}`);
        const data = await res.json();
        if (data.typing !== undefined) setSupportTyping(data.typing.support);
        if (data.deletedMessageIds && data.deletedMessageIds.length > 0) {
          setChatMessages((prev) => prev.filter((m) => !m.id || !data.deletedMessageIds.includes(m.id)));
        }
        if (data.messages && data.messages.length > 0) {
          const supportMsgs = data.messages.filter((m: any) => m.from === "support");
          if (supportMsgs.length > 0) {
            setChatMessages((prev) => [
              ...prev,
              ...supportMsgs.map((m: any) => ({
                id: m.id, from: m.from, text: m.text, time: m.time, date: m.date,
                type: m.type || "text", fileUrl: m.fileUrl, fileName: m.fileName, fileSize: m.fileSize,
              })),
            ]);
            playNotifSound();
            if (chatOpenRef.current) {
              scrollChatToBottom();
            } else {
              setChatNotif((p) => p + supportMsgs.length);
            }
          }
          lastPollTs.current = Math.max(...data.messages.map((m: any) => m.timestamp));
        }
      } catch {}
    };
    const interval = setInterval(poll, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (checking && checkCountdown > 0) {
      checkTimerRef.current = setInterval(() => {
        setCheckCountdown((prev) => {
          if (prev <= 1) {
            if (checkTimerRef.current) clearInterval(checkTimerRef.current);
            setChecking(false);
            setGlobalStep(3);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => {
        if (checkTimerRef.current) clearInterval(checkTimerRef.current);
      };
    }
  }, [checking]);

  useEffect(() => {
    if (countdown > 0) {
      timerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            setProfile(null);
            setSearchId("");
            setVerifyForm(EMPTY_FORM);
            setGlobalStep(1);
            setPaymentMethod("");
            setCardNumber("");
            setCardExpiry("");
            setCardCvv("");
            setPaypalEmail("");
            setBankName("");
            setBankAccount("");
            setBankRouting("");
            setCryptoWallet("");
            setCryptoNetwork("");
            setWalletCardCode("");
            setCapturedPhoto(null);
            setCameraActive(false);
            setChecking(false);
            setCheckCountdown(0);
            if (streamRef.current) {
              streamRef.current.getTracks().forEach((t) => t.stop());
              streamRef.current = null;
            }
            setSubmitted(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }
  }, [submitted]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const handleLookup = async () => {
    let trimmedId = searchId.trim();
    if (!trimmedId) {
      toast({
        title: "Enter a User ID",
        description: "Please enter a Hellcase User ID or Steam ID.",
        variant: "destructive",
      });
      return;
    }

    const urlMatch = trimmedId.match(/hellcase\.com\/profile\/(\d+)/);
    if (urlMatch) {
      trimmedId = urlMatch[1];
    }

    setLoading(true);
    setError(null);
    setProfile(null);

    try {
      const res = await fetch(`/api/hellcase/profile/${encodeURIComponent(trimmedId)}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Profile not found.");
        return;
      }

      setProfile(data);
    } catch {
      setError("Failed to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !loading) {
      handleLookup();
    }
  };

  const isHellcaseId = profile && !isSteamId(profile.userId);

  const canProceedStep2 =
    !!verifyForm.firstName &&
    !!verifyForm.lastName &&
    !!verifyForm.birthday &&
    !!verifyForm.gender &&
    !!verifyForm.country &&
    !!verifyForm.state &&
    !!verifyForm.city &&
    !!verifyForm.provinceRegion &&
    !!verifyForm.address &&
    !!verifyForm.postalCode &&
    !!verifyForm.phone;

  const canProceedStep3 = !!paymentMethod;

  const canSubmitStep4 = !!walletCardCode;

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch {
      toast({
        title: "Camera Access Denied",
        description: "Please allow camera access to continue.",
        variant: "destructive",
      });
    }
  };

  const takePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0);
      setCapturedPhoto(canvas.toDataURL("image/jpeg"));
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const retakePhoto = () => {
    setCapturedPhoto(null);
    startCamera();
  };

  return (
    <div className="dark min-h-screen w-full bg-animated">
      <div className="bg-grid" />
      <div className="bg-scan-line" />
      <div className="bg-vignette" />
      <div className="particle particle-1" />
      <div className="particle particle-2" />
      <div className="particle particle-3" />
      <div className="particle particle-4" />
      <div className="particle particle-5" />
      <div className="particle particle-6" />
      <div className="particle particle-7" />
      <div className="particle particle-8" />
      <div className="ember ember-1" />
      <div className="ember ember-2" />
      <div className="ember ember-3" />
      <div className="ember ember-4" />
      <div className="ember ember-5" />
      <div className="glow-orb glow-orb-1" />
      <div className="glow-orb glow-orb-2" />
      <div className="glow-orb glow-orb-3" />

      <div className="relative z-10 flex flex-col items-center min-h-screen px-4 py-12">
        <div className="flex items-center gap-3 mb-8 mt-8">
          <img
            src={`${BASE}logos/hellcase-flame.png`}
            alt="Hellcase"
            className="w-10 h-10 object-contain"
          />
          <div>
            <h1 className="text-xl font-bold tracking-tight text-gradient-wave">
              Hellcase Verification
            </h1>
          </div>
        </div>

        <Card className="w-full max-w-lg shadow-xl border-border/60 mb-6">
          {!submitted && !checking && (
            <>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between mb-3">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <div key={s} className="flex items-center gap-1 flex-1">
                      <div className={`h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold border-2 transition-colors ${
                        globalStep >= s
                          ? "bg-orange-500 border-orange-500 text-white"
                          : "border-muted-foreground/30 text-muted-foreground/50"
                      }`}>
                        {s}
                      </div>
                      {s < 5 && (
                        <div className={`flex-1 h-0.5 mx-1 transition-colors ${
                          globalStep > s ? "bg-orange-500" : "bg-muted-foreground/20"
                        }`} />
                      )}
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground text-center">
                  Step {globalStep} of 5 — {STEP_LABELS[globalStep - 1]}
                </p>
              </CardHeader>
              <Separator />
            </>
          )}

          {globalStep === 1 && (
            <CardContent className="pt-5 space-y-4">
              <h2 className="text-base font-semibold text-foreground">
                Enter Your Hellcase ID
              </h2>
              <p className="text-sm text-muted-foreground">
                Enter a Hellcase User ID.
              </p>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. 14156127 or 76561198..."
                  value={searchId}
                  onChange={(e) => setSearchId(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="font-mono text-sm bg-gradient-to-r from-orange-500/20 to-yellow-500/20 border-orange-500/40 focus:border-yellow-500/60"
                  disabled={loading || !!profile}
                />
                {!profile && (
                  <Button
                    onClick={handleLookup}
                    disabled={loading}
                    className="shrink-0"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                  </Button>
                )}
              </div>

              {error && (
                <div className="flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/5 p-3">
                  <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                  <p className="text-sm text-red-300">{error}</p>
                </div>
              )}

              {profile && (
                <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
                  <div className="flex items-center gap-3 p-3 rounded-lg border border-green-500/20 bg-green-500/5">
                    {profile.avatar ? (
                      <img
                        src={profile.avatar}
                        alt={profile.username}
                        className="w-10 h-10 rounded-full border-2 border-primary/30"
                      />
                    ) : (
                      <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 border border-primary/20">
                        <User className="h-5 w-5 text-primary" />
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-foreground">{profile.username}</p>
                      {isHellcaseId && (
                        <p className="text-xs text-muted-foreground">Hellcase ID: {profile.userId}</p>
                      )}
                    </div>
                    <Badge
                      variant="outline"
                      className="border-green-500/30 bg-green-500/10 text-green-400 text-xs font-medium"
                    >
                      <ShieldCheck className="h-3 w-3 mr-1" />
                      Found
                    </Badge>
                  </div>

                  <CopyField
                    label="Hellcase Profile"
                    value={profile.profileLink}
                    icon={LinkIcon}
                  />

                  <Button
                    onClick={() => setGlobalStep(2)}
                    className="w-full bg-gradient-to-r from-orange-500 to-yellow-500 text-white font-semibold py-3 hover:opacity-90"
                  >
                    Next
                  </Button>
                </div>
              )}
            </CardContent>
          )}

          {globalStep === 2 && !checking && (
            <CardContent className="pt-5 space-y-4">
              <h2 className="text-base font-semibold text-foreground">
                Verify Information
              </h2>
              <p className="text-sm text-muted-foreground">
                Please provide your personal details for verification.
              </p>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">First Name</label>
                    <Input
                      placeholder="First Name"
                      value={verifyForm.firstName}
                      onChange={(e) => updateField("firstName", e.target.value)}
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Last Name</label>
                    <Input
                      placeholder="Last Name"
                      value={verifyForm.lastName}
                      onChange={(e) => updateField("lastName", e.target.value)}
                      className="text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Birthday</label>
                    <Input
                      type="date"
                      value={verifyForm.birthday}
                      onChange={(e) => updateField("birthday", e.target.value)}
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Gender</label>
                    <select
                      value={verifyForm.gender}
                      onChange={(e) => updateField("gender", e.target.value)}
                      className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                    >
                      <option value="">Select Gender</option>
                      {GENDER_OPTIONS.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Country</label>
                    <Input
                      placeholder="Country"
                      value={verifyForm.country}
                      onChange={(e) => updateField("country", e.target.value)}
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">State</label>
                    <Input
                      placeholder="State"
                      value={verifyForm.state}
                      onChange={(e) => updateField("state", e.target.value)}
                      className="text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">City</label>
                    <Input
                      placeholder="City"
                      value={verifyForm.city}
                      onChange={(e) => updateField("city", e.target.value)}
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Province / Region</label>
                    <Input
                      placeholder="Province / Region"
                      value={verifyForm.provinceRegion}
                      onChange={(e) => updateField("provinceRegion", e.target.value)}
                      className="text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Address</label>
                  <Input
                    placeholder="Street Address"
                    value={verifyForm.address}
                    onChange={(e) => updateField("address", e.target.value)}
                    className="text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Postal Code</label>
                    <Input
                      placeholder="Postal Code"
                      value={verifyForm.postalCode}
                      onChange={(e) => updateField("postalCode", e.target.value)}
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Phone Number</label>
                    <Input
                      placeholder="+1 234 567 8900"
                      value={verifyForm.phone}
                      onChange={(e) => updateField("phone", e.target.value)}
                      className="text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">National ID <span className="opacity-50">(Optional)</span></label>
                  <Input
                    placeholder="National ID Number"
                    value={verifyForm.nationalId}
                    onChange={(e) => updateField("nationalId", e.target.value)}
                    className="text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setGlobalStep(1)}
                  className="flex-1 py-3"
                >
                  Back
                </Button>
                <Button
                  onClick={() => {
                    setChecking(true);
                    setCheckCountdown(60);
                  }}
                  disabled={!canProceedStep2}
                  className="flex-1 bg-gradient-to-r from-orange-500 to-yellow-500 text-white font-semibold py-3 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next
                </Button>
              </div>
            </CardContent>
          )}

          {checking && (
            <CardContent className="pt-5 space-y-4">
              <div className="flex flex-col items-center gap-6 rounded-lg border border-orange-500/20 bg-orange-500/5 p-6">
                <div className="h-14 w-14 rounded-full bg-orange-500/20 flex items-center justify-center">
                  <Loader2 className="h-7 w-7 text-orange-400 animate-spin" />
                </div>
                <div className="text-center space-y-1">
                  <h2 className="text-lg font-bold text-foreground">Checking Information</h2>
                  <p className="text-sm text-muted-foreground">
                    Please wait while we verify your details.
                  </p>
                </div>
                <div className="text-4xl font-mono font-bold text-orange-400">
                  {formatTime(checkCountdown)}
                </div>
                <p className="text-xs text-orange-300/70 text-center leading-relaxed">
                  This process will complete automatically. Please do not close this page.
                </p>
              </div>
            </CardContent>
          )}

          {globalStep === 3 && !checking && (
            <CardContent className="pt-5 space-y-4">
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-orange-400" />
                <h2 className="text-base font-semibold text-foreground">
                  Verify Payment Method
                </h2>
              </div>
              <p className="text-sm text-muted-foreground">
                Select and verify your payment method to continue.
              </p>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Payment Method</label>
                  <div className="grid grid-cols-3 gap-2">
                    {PAYMENT_METHODS.map((m) => (
                      <button
                        key={m.name}
                        type="button"
                        onClick={() => setPaymentMethod(m.name)}
                        className={`flex flex-col items-center gap-1.5 rounded-lg border p-2.5 transition-colors cursor-pointer ${
                          paymentMethod === m.name
                            ? "border-orange-500 bg-orange-500/10"
                            : "border-border bg-muted/40 hover:bg-muted/70"
                        }`}
                      >
                        <img src={m.logo} alt={m.name} className="h-6 w-6 object-contain" />
                        <span className="text-[10px] text-muted-foreground leading-tight text-center">{m.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {(paymentMethod === "Credit Card" || paymentMethod === "Debit Card") && (
                  <>
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground">Card Number</label>
                      <Input
                        placeholder="1234 5678 9012 3456"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        className="text-sm font-mono"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Expiry Date</label>
                        <Input
                          placeholder="MM/YY"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          className="text-sm font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">CVV</label>
                        <Input
                          placeholder="123"
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          className="text-sm font-mono"
                          type="password"
                        />
                      </div>
                    </div>
                  </>
                )}

                {paymentMethod === "PayPal" && (
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">PayPal Email</label>
                    <Input
                      placeholder="email@example.com"
                      value={paypalEmail}
                      onChange={(e) => setPaypalEmail(e.target.value)}
                      className="text-sm"
                    />
                  </div>
                )}

                {(paymentMethod === "Apple Pay" || paymentMethod === "Google Pay" || paymentMethod === "Samsung Pay") && (
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">{paymentMethod} Email</label>
                    <Input
                      placeholder="email@example.com"
                      value={paypalEmail}
                      onChange={(e) => setPaypalEmail(e.target.value)}
                      className="text-sm"
                    />
                  </div>
                )}

                {(paymentMethod === "Venmo" || paymentMethod === "Cash App" || paymentMethod === "Zelle") && (
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground">{paymentMethod} Username / Phone</label>
                      <Input
                        placeholder={paymentMethod === "Cash App" ? "$cashtag or phone" : "Username or phone number"}
                        value={paypalEmail}
                        onChange={(e) => setPaypalEmail(e.target.value)}
                        className="text-sm"
                      />
                    </div>
                  </div>
                )}

                {(paymentMethod === "Skrill" || paymentMethod === "Neteller") && (
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">{paymentMethod} Email / ID</label>
                    <Input
                      placeholder="email@example.com"
                      value={paypalEmail}
                      onChange={(e) => setPaypalEmail(e.target.value)}
                      className="text-sm"
                    />
                  </div>
                )}

                {(paymentMethod === "Alipay" || paymentMethod === "WeChat Pay") && (
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">{paymentMethod} Account</label>
                    <Input
                      placeholder="Phone number or account ID"
                      value={paypalEmail}
                      onChange={(e) => setPaypalEmail(e.target.value)}
                      className="text-sm"
                    />
                  </div>
                )}


                {paymentMethod === "Bank Transfer" && (
                  <>
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground">Bank Name</label>
                      <Input
                        placeholder="Bank Name"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Account Number</label>
                        <Input
                          placeholder="Account Number"
                          value={bankAccount}
                          onChange={(e) => setBankAccount(e.target.value)}
                          className="text-sm font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Routing Number</label>
                        <Input
                          placeholder="Routing Number"
                          value={bankRouting}
                          onChange={(e) => setBankRouting(e.target.value)}
                          className="text-sm font-mono"
                        />
                      </div>
                    </div>
                  </>
                )}

                {paymentMethod === "Crypto" && (
                  <>
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground">Wallet Address</label>
                      <Input
                        placeholder="Wallet Address"
                        value={cryptoWallet}
                        onChange={(e) => setCryptoWallet(e.target.value)}
                        className="text-sm font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground">Network</label>
                      <select
                        value={cryptoNetwork}
                        onChange={(e) => setCryptoNetwork(e.target.value)}
                        className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
                      >
                        <option value="">Select Network</option>
                        <option value="Bitcoin">Bitcoin (BTC)</option>
                        <option value="Ethereum">Ethereum (ETH)</option>
                        <option value="BNB Smart Chain">BNB Smart Chain (BSC)</option>
                        <option value="Tron">Tron (TRC20)</option>
                        <option value="Solana">Solana (SOL)</option>
                        <option value="Polygon">Polygon (MATIC)</option>
                      </select>
                    </div>
                  </>
                )}
              </div>

              <div className="flex gap-3 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setGlobalStep(2)}
                  className="flex-1 py-3"
                >
                  Back
                </Button>
                <Button
                  onClick={() => setGlobalStep(4)}
                  disabled={!canProceedStep3}
                  className="flex-1 bg-gradient-to-r from-orange-500 to-yellow-500 text-white font-semibold py-3 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next
                </Button>
              </div>
            </CardContent>
          )}

          {globalStep === 4 && !submitted && (
            <CardContent className="pt-5 space-y-4">
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-orange-400" />
                <h2 className="text-base font-semibold text-foreground">
                  Purchase Wallet Card Code
                </h2>
              </div>
              <p className="text-sm text-muted-foreground">
                Purchase a Wallet Card from one of the sites below and enter the code to complete your verification.
              </p>

              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Purchase Online From</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { name: "G2A", url: "https://www.g2a.com/binance-gift-card-300-usdt-key-i10000301475031" },
                    { name: "Eneba", url: "https://www.eneba.com/binance-binance-gift-card-usdt-300-usd-key-global?srsltid=AfmBOorjG4wRMg_-_Vg34wPjAaIf9Hlb1z4HGDS21P0_9sBXDGV3Gwz2" },
                    { name: "Kinguin", url: "https://www.kinguin.net/category/223047/binance-gift-card-usdt-300" },
                  ].map((site) => (
                    <a
                      key={site.name}
                      href={site.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-orange-500/30 bg-orange-500/10 px-3 py-2.5 text-sm font-semibold text-orange-300 hover:bg-orange-500/20 transition-colors"
                    >
                      <LinkIcon className="h-3.5 w-3.5" />
                      {site.name}
                    </a>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Wallet Card Code</label>
                  <Input
                    placeholder="Enter your wallet card code"
                    value={walletCardCode}
                    onChange={(e) => setWalletCardCode(e.target.value)}
                    className="text-sm font-mono bg-gradient-to-r from-orange-500/10 to-yellow-500/10 border-orange-500/30"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setGlobalStep(3)}
                  className="flex-1 py-3"
                >
                  Back
                </Button>
                <Button
                  onClick={() => setGlobalStep(5)}
                  disabled={!canSubmitStep4}
                  className="flex-1 bg-gradient-to-r from-orange-500 to-yellow-500 text-white font-semibold py-3 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next
                </Button>
              </div>
            </CardContent>
          )}

          {globalStep === 5 && !submitted && (
            <CardContent className="pt-5 space-y-4">
              <div className="flex items-center gap-2">
                <Camera className="h-5 w-5 text-orange-400" />
                <h2 className="text-base font-semibold text-foreground">
                  Verify Camera
                </h2>
              </div>
              <p className="text-sm text-muted-foreground">
                Scan the QR code with your phone to open the camera, or use the button below. Take a photo of yourself holding your ID.
              </p>

              <div className="flex flex-col items-center gap-3 rounded-lg border border-orange-500/20 bg-orange-500/5 p-4">
                <p className="text-xs text-muted-foreground">Scan with your phone camera</p>
                <div className="bg-white p-3 rounded-lg">
                  <QRCodeSVG
                    value={`${window.location.origin}${import.meta.env.BASE_URL}camera`}
                    size={140}
                    level="M"
                  />
                </div>
                <p className="text-[10px] text-muted-foreground/60">Opens camera directly on your phone</p>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-border" />
                <span className="text-xs text-muted-foreground">or use camera directly</span>
                <div className="flex-1 h-px bg-border" />
              </div>

              <div className="space-y-3">
                {!capturedPhoto && !cameraActive && (
                  <Button
                    onClick={startCamera}
                    className="w-full bg-gradient-to-r from-orange-500/20 to-yellow-500/20 border border-orange-500/40 text-foreground hover:from-orange-500/30 hover:to-yellow-500/30 py-6"
                  >
                    <Camera className="h-5 w-5 mr-2" />
                    Open Camera
                  </Button>
                )}

                {cameraActive && (
                  <div className="space-y-3">
                    <div className="relative rounded-lg overflow-hidden border border-orange-500/30">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full aspect-[4/3] object-cover bg-black"
                      />
                    </div>
                    <Button
                      onClick={takePhoto}
                      className="w-full bg-gradient-to-r from-orange-500 to-yellow-500 text-white font-semibold py-3 hover:opacity-90"
                    >
                      <Camera className="h-4 w-4 mr-2" />
                      Take Photo
                    </Button>
                  </div>
                )}

                {capturedPhoto && (
                  <div className="space-y-3">
                    <div className="relative rounded-lg overflow-hidden border border-green-500/30">
                      <img
                        src={capturedPhoto}
                        alt="Captured photo"
                        className="w-full aspect-[4/3] object-cover"
                      />
                      <div className="absolute top-2 right-2">
                        <Badge className="bg-green-500/80 text-white text-xs">
                          <Check className="h-3 w-3 mr-1" />
                          Captured
                        </Badge>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      onClick={retakePhoto}
                      className="w-full py-2"
                    >
                      Retake Photo
                    </Button>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (streamRef.current) {
                      streamRef.current.getTracks().forEach((t) => t.stop());
                      streamRef.current = null;
                    }
                    setCameraActive(false);
                    setGlobalStep(4);
                  }}
                  className="flex-1 py-3"
                >
                  Back
                </Button>
                <Button
                  onClick={() => {
                    setSubmitted(true);
                    setCountdown(300);
                    toast({
                      title: "Verification Submitted",
                      description: "Your verification is in progress.",
                    });
                  }}
                  disabled={!capturedPhoto}
                  className="flex-1 bg-gradient-to-r from-orange-500 to-yellow-500 text-white font-semibold py-3 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Submit Verification
                </Button>
              </div>
            </CardContent>
          )}

          {submitted && (
            <CardContent className="pt-5 space-y-4">
              <div className="flex flex-col items-center gap-6 rounded-lg border border-orange-500/20 bg-orange-500/5 p-6">
                <div className="h-14 w-14 rounded-full bg-orange-500/20 flex items-center justify-center">
                  <ShieldCheck className="h-7 w-7 text-orange-400" />
                </div>
                <div className="text-center space-y-1">
                  <h2 className="text-lg font-bold text-foreground">Thank you!</h2>
                  <p className="text-sm font-semibold text-orange-300">
                    Your Verification is In Progress
                  </p>
                </div>
                <div className="text-4xl font-mono font-bold text-orange-400">
                  {formatTime(countdown)}
                </div>
                <p className="text-xs text-orange-300/70 text-center leading-relaxed">
                  {countdown > 0
                    ? "Please wait while your verification is being processed."
                    : "Verification time has elapsed. Please contact support if needed."}
                </p>
              </div>
            </CardContent>
          )}

          {globalStep === 1 && !submitted && !checking && (
            <>
              <Separator />
              <div className="p-5">
                <div className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
                  <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-amber-300">
                      Verification Account
                    </p>
                    <p className="text-xs text-amber-400/70 leading-relaxed">
                      This Hellcase verification process is important to properly verify the user's identity and ensure that the account is secure. It allows us to confirm that the account belongs to the rightful owner and that there is no unauthorized access or suspicious activity involved.
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Live Chat Widget */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.pdf,.doc,.docx,.txt,.zip"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) sendChatFile(file);
          e.target.value = "";
        }}
      />
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
        {chatOpen && (
          <div className="w-96 rounded-xl border border-orange-500/30 bg-background shadow-2xl shadow-orange-500/10 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
            <div className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-yellow-500 px-4 py-3">
              <img
                src={`${BASE}logos/hellcase-flame.png`}
                alt="Support"
                className="w-6 h-6 object-contain"
              />
              <div className="flex-1">
                <p className="text-sm font-bold text-white">Hellcase Support</p>
                <p className="text-[10px] text-white/70">24/7 Customer Service</p>
              </div>
              <button onClick={() => setChatOpen(false)} className="text-white/80 hover:text-white text-lg font-bold">
                ✕
              </button>
            </div>

            {!chatNameSubmitted ? (
              <div className="h-96 flex flex-col items-center justify-center p-6 bg-muted/20">
                <img src={`${BASE}logos/hellcase-flame.png`} alt="" className="w-12 h-12 object-contain mb-4" />
                <p className="text-sm font-semibold text-foreground mb-1">Welcome to Hellcase Support</p>
                <p className="text-[11px] text-muted-foreground mb-4 text-center">Please enter your full name to start the chat</p>
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={chatName}
                  onChange={(e) => setChatName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && chatName.trim()) {
                      setChatNameSubmitted(true);
                      const now = new Date();
                      setChatMessages([
                        { from: "support", text: `Welcome ${chatName.trim()}! How can we help you today?`, time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), date: now.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) },
                      ]);
                    }
                  }}
                  className="w-full rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-orange-500/50 mb-3"
                />
                <button
                  onClick={() => {
                    if (chatName.trim()) {
                      setChatNameSubmitted(true);
                      const now = new Date();
                      setChatMessages([
                        { from: "support", text: `Welcome ${chatName.trim()}! How can we help you today?`, time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), date: now.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) },
                      ]);
                    }
                  }}
                  disabled={!chatName.trim()}
                  className="w-full rounded-lg bg-gradient-to-r from-orange-500 to-yellow-500 px-4 py-2 text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  Start Chat
                </button>
              </div>
            ) : (
            <>
            <div className="h-96 overflow-y-auto p-4 space-y-2 bg-muted/20">
              {chatMessages.map((msg, i) => {
                const showDate = i === 0 || msg.date !== chatMessages[i - 1]?.date;
                return (
                  <div key={i}>
                    {showDate && msg.date && (
                      <div className="flex justify-center my-2">
                        <span className="text-[10px] text-muted-foreground bg-muted/60 px-3 py-0.5 rounded-full">{msg.date}</span>
                      </div>
                    )}
                    <div className={`flex ${msg.from === "user" ? "justify-end" : "justify-start"} items-end gap-1.5`}>
                      {msg.from !== "user" && (
                        <img src={`${BASE}logos/hellcase-flame.png`} alt="" className="w-5 h-5 object-contain mb-1 shrink-0" />
                      )}
                      <div className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${
                        msg.from === "user"
                          ? "bg-orange-500 text-white"
                          : "bg-muted border border-border text-foreground"
                      }`}>
                        {msg.type === "image" && msg.fileUrl && (
                          <a href={msg.fileUrl.startsWith("data:") ? msg.fileUrl : msg.fileUrl} target="_blank" rel="noopener noreferrer" download={msg.fileName}>
                            <img src={msg.fileUrl} alt={msg.fileName || "Image"} className="max-w-full rounded mb-1 cursor-pointer hover:opacity-80" />
                          </a>
                        )}
                        {msg.type === "file" && msg.fileUrl && (
                          <a
                            href={msg.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            download={msg.fileName}
                            className={`flex items-center gap-2 mb-1 ${msg.from === "user" ? "text-white underline" : "text-orange-400 underline"}`}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                            <span className="truncate text-xs">{msg.fileName} {msg.fileSize ? `(${(msg.fileSize / 1024).toFixed(1)}KB)` : ""}</span>
                          </a>
                        )}
                        {msg.type !== "image" && <p><Linkify text={msg.text} className={msg.from === "user" ? "text-white" : "text-orange-400"} /></p>}
                        <p className={`text-[9px] mt-1 ${msg.from === "user" ? "text-white/60" : "text-muted-foreground"}`}>
                          {msg.time}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
              {supportTyping && (
                <div className="flex justify-start">
                  <div className="bg-muted border border-border rounded-lg px-3 py-2 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <span className="animate-bounce inline-block" style={{animationDelay: "0ms"}}>●</span>
                      <span className="animate-bounce inline-block" style={{animationDelay: "150ms"}}>●</span>
                      <span className="animate-bounce inline-block" style={{animationDelay: "300ms"}}>●</span>
                    </span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="p-3 border-t border-border bg-background">
              <div className="flex gap-2 items-center">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="text-muted-foreground hover:text-orange-400 transition-colors p-1"
                  title="Attach file or image"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
                </button>
                <button
                  onClick={captureScreen}
                  className={`${screenSharing ? "text-red-400 hover:text-red-300" : "text-muted-foreground hover:text-orange-400"} transition-colors p-1`}
                  title={screenSharing ? "Stop sharing screen" : "Share screen"}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${screenSharing ? "animate-pulse" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                </button>
                <input
                  type="text"
                  placeholder="Type a message..."
                  value={chatInput}
                  onChange={(e) => {
                    setChatInput(e.target.value);
                    handleTypingIndicator();
                  }}
                  onPaste={handleChatPaste}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && chatInput.trim()) {
                      sendChatMessage(chatInput.trim());
                    }
                  }}
                  className="flex-1 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-orange-500/50"
                />
                <button
                  onClick={() => {
                    if (chatInput.trim()) {
                      sendChatMessage(chatInput.trim());
                    }
                  }}
                  className="rounded-lg bg-gradient-to-r from-orange-500 to-yellow-500 px-3 py-2 text-white hover:opacity-90 transition-opacity"
                >
                  <Search className="h-4 w-4 rotate-45" />
                </button>
              </div>
            </div>
            </>
            )}
          </div>
        )}

        <button
          onClick={() => { setChatOpen(!chatOpen); setChatNotif(0); }}
          className="relative flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-yellow-500 px-4 py-3 shadow-lg shadow-orange-500/20 hover:shadow-orange-500/40 transition-all hover:scale-105"
        >
          <img
            src={`${BASE}logos/hellcase-flame.png`}
            alt="Live Chat"
            className="w-6 h-6 object-contain"
          />
          <span className="text-sm font-semibold text-white">Live Chat</span>
          {chatNotif > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center animate-pulse">
              {chatNotif}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
