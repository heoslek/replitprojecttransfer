import { useState } from "react";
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
  AtSign,
  AlertTriangle,
  Search,
  Loader2,
  Globe,
  Clock,
  MapPin,
  UserCircle,
  ExternalLink,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ProfileData {
  userId: string;
  username: string;
  avatar?: string;
  profileLink: string;
  steamProfileLink?: string;
  accountCreated?: string;
  lastOnline?: string;
  realName?: string;
  country?: string;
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

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 py-2">
      <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
      <span className="text-xs text-muted-foreground w-24 shrink-0">{label}</span>
      <span className="text-sm text-foreground">{value}</span>
    </div>
  );
}

function isSteamId(id: string): boolean {
  return id.startsWith("7656") && id.length === 17;
}

export default function Home() {
  const [searchId, setSearchId] = useState("");
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [iframeError, setIframeError] = useState(false);
  const { toast } = useToast();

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
    setIframeError(false);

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

  return (
    <div className="dark min-h-screen w-full bg-background">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/5 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 flex flex-col items-center min-h-screen px-4 py-12">
        <div className="flex items-center gap-3 mb-8 mt-8">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 border border-primary/20">
            <ShieldCheck className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground tracking-tight">
              Hellcase Verification
            </h1>
            <p className="text-xs text-muted-foreground">
              Account verification portal
            </p>
          </div>
        </div>

        <Card className="w-full max-w-lg shadow-xl border-border/60 mb-6">
          <CardHeader className="pb-4">
            <h2 className="text-base font-semibold text-foreground">
              Look Up Profile
            </h2>
            <p className="text-sm text-muted-foreground">
              Enter a Hellcase User ID, Steam ID, or paste a Hellcase profile URL.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="e.g. 14156127 or 76561198..."
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                onKeyDown={handleKeyDown}
                className="font-mono text-sm"
                disabled={loading}
              />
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
            </div>

            {error && (
              <div className="flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/5 p-3">
                <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                <p className="text-sm text-red-300">{error}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {profile && (
          <Card className="w-full max-w-lg shadow-xl border-border/60 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {profile.avatar ? (
                    <img
                      src={profile.avatar}
                      alt={profile.username}
                      className="w-14 h-14 rounded-full border-2 border-primary/30"
                    />
                  ) : (
                    <div className="flex items-center justify-center w-14 h-14 rounded-full bg-primary/10 border border-primary/20">
                      <User className="h-7 w-7 text-primary" />
                    </div>
                  )}
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">
                      {isSteamId(profile.userId) ? profile.username : `User #${profile.userId}`}
                    </h2>
                    {profile.realName && (
                      <p className="text-sm text-muted-foreground">
                        {profile.realName}
                      </p>
                    )}
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className="border-green-500/30 bg-green-500/10 text-green-400 text-xs font-medium"
                >
                  <ShieldCheck className="h-3 w-3 mr-1" />
                  Found
                </Badge>
              </div>
            </CardHeader>

            <Separator />

            {!isSteamId(profile.userId) && (
              <div className="p-5 pb-0">
                <div className="rounded-lg border border-border overflow-hidden">
                  <div className="flex items-center justify-between bg-muted/60 px-4 py-2 border-b border-border">
                    <div className="flex items-center gap-2">
                      <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground font-mono truncate">
                        hellcase.com/profile/{profile.userId}
                      </span>
                    </div>
                    <a
                      href={profile.profileLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline flex items-center gap-1"
                    >
                      Open <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  {!iframeError ? (
                    <iframe
                      src={profile.profileLink}
                      title="Hellcase Profile"
                      className="w-full bg-[#13151d]"
                      style={{ height: "420px", border: "none" }}
                      sandbox="allow-scripts allow-same-origin"
                      onError={() => setIframeError(true)}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 px-4 bg-muted/20">
                      <User className="h-10 w-10 text-muted-foreground mb-3" />
                      <p className="text-sm text-muted-foreground text-center mb-3">
                        Unable to embed the Hellcase profile here.
                      </p>
                      <a
                        href={profile.profileLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 rounded-lg bg-primary text-primary-foreground font-medium px-4 py-2 text-sm hover:opacity-90 transition-opacity"
                      >
                        <ExternalLink className="h-4 w-4" />
                        View Profile on Hellcase
                      </a>
                    </div>
                  )}
                </div>
              </div>
            )}

            <CardContent className="pt-5 space-y-3">
              <CopyField
                label={isSteamId(profile.userId) ? "Steam ID" : "Hellcase User ID"}
                value={profile.userId}
                icon={User}
              />

              {isSteamId(profile.userId) && (
                <CopyField
                  label="Username"
                  value={profile.username}
                  icon={AtSign}
                />
              )}

              <CopyField
                label="Hellcase Profile Link"
                value={profile.profileLink}
                icon={LinkIcon}
              />

              {profile.steamProfileLink && (
                <CopyField
                  label="Steam Profile"
                  value={profile.steamProfileLink}
                  icon={Globe}
                />
              )}

              {!isSteamId(profile.userId) && (
                <a
                  href={profile.profileLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full rounded-lg bg-primary text-primary-foreground font-medium py-3 text-sm hover:opacity-90 transition-opacity"
                >
                  <ExternalLink className="h-4 w-4" />
                  View Full Profile on Hellcase
                </a>
              )}

              {(profile.realName || profile.country || profile.accountCreated || profile.lastOnline) && (
                <>
                  <Separator className="my-3" />
                  <div className="space-y-1">
                    {profile.realName && (
                      <InfoRow icon={UserCircle} label="Real Name" value={profile.realName} />
                    )}
                    {profile.country && (
                      <InfoRow icon={MapPin} label="Location" value={profile.country} />
                    )}
                    {profile.accountCreated && (
                      <InfoRow icon={Clock} label="Member Since" value={profile.accountCreated} />
                    )}
                    {profile.lastOnline && (
                      <InfoRow icon={Clock} label="Status" value={profile.lastOnline} />
                    )}
                  </div>
                </>
              )}
            </CardContent>

            <Separator />

            <div className="p-5">
              <div className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
                <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-amber-300">
                    Verification Only
                  </p>
                  <p className="text-xs text-amber-400/70 leading-relaxed">
                    This lookup is used strictly for verification purposes. No
                    items, balance, withdrawals, cases, or levels are displayed.
                    Do not use this for any other purpose.
                  </p>
                </div>
              </div>
            </div>
          </Card>
        )}

        <p className="mt-6 text-xs text-muted-foreground text-center max-w-md">
          Enter a Hellcase User ID or Steam ID above. The profile and name will
          be displayed automatically for verification and live chat purposes.
        </p>
      </div>
    </div>
  );
}
