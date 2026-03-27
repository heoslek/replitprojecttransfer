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
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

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

export default function Home() {
  const [searchId, setSearchId] = useState("");
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifyForm, setVerifyForm] = useState(EMPTY_FORM);
  const [showVerifyForm, setShowVerifyForm] = useState(false);
  const [formStep, setFormStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { toast } = useToast();

  const updateField = (field: keyof typeof EMPTY_FORM, value: string) => {
    setVerifyForm((prev) => ({ ...prev, [field]: value }));
  };

  useEffect(() => {
    if (countdown > 0) {
      timerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            setProfile(null);
            setSearchId("");
            setVerifyForm(EMPTY_FORM);
            setShowVerifyForm(false);
            setFormStep(1);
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

        {!profile && (
          <Card className="w-full max-w-lg shadow-xl border-border/60 mb-6">
            <CardHeader className="pb-4">
              <h2 className="text-base font-semibold text-foreground">
                Look Up Profile
              </h2>
              <p className="text-sm text-muted-foreground">
                Enter a Hellcase User ID.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. 14156127 or 76561198..."
                  value={searchId}
                  onChange={(e) => setSearchId(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="font-mono text-sm bg-gradient-to-r from-orange-500/20 to-yellow-500/20 border-orange-500/40 focus:border-yellow-500/60"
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
        )}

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
                      {profile.username}
                    </h2>
                    {isHellcaseId && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Hellcase ID: {profile.userId}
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

            <CardContent className="pt-5 space-y-3">
              <CopyField
                label="Hellcase Profile"
                value={profile.profileLink}
                icon={LinkIcon}
              />

            </CardContent>

            <Separator />

            <CardContent className="pt-5 space-y-4">
              <button
                type="button"
                onClick={() => setShowVerifyForm(true)}
                className="w-full rounded-lg bg-gradient-to-r from-orange-500/20 to-yellow-500/20 border border-orange-500/40 px-4 py-3 cursor-pointer hover:from-orange-500/30 hover:to-yellow-500/30 transition-colors"
              >
                <p className="text-center text-sm font-semibold text-foreground">
                  Start Verification Account
                </p>
              </button>

              {showVerifyForm && (submitted ? (
                <div className="flex flex-col items-center gap-4 rounded-lg border border-orange-500/20 bg-orange-500/5 p-6">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full bg-orange-400 animate-pulse" />
                    <p className="text-sm font-semibold text-orange-300">
                      Verification In Progress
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
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    {[1, 2, 3, 4].map((s) => (
                      <div key={s} className="flex items-center gap-1 flex-1">
                        <div className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${
                          formStep >= s
                            ? "bg-orange-500 border-orange-500 text-white"
                            : "border-muted-foreground/30 text-muted-foreground/50"
                        }`}>
                          {s}
                        </div>
                        {s < 4 && (
                          <div className={`flex-1 h-0.5 mx-1 transition-colors ${
                            formStep > s ? "bg-orange-500" : "bg-muted-foreground/20"
                          }`} />
                        )}
                      </div>
                    ))}
                  </div>

                  <p className="text-xs text-muted-foreground text-center">
                    Step {formStep} of 4 —{" "}
                    {formStep === 1 && "Personal Info"}
                    {formStep === 2 && "Location"}
                    {formStep === 3 && "Address Details"}
                    {formStep === 4 && "Contact & Identity"}
                  </p>

                  {formStep === 1 && (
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
                    </div>
                  )}

                  {formStep === 2 && (
                    <div className="space-y-3">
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
                    </div>
                  )}

                  {formStep === 3 && (
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Address</label>
                        <Input
                          placeholder="Street Address"
                          value={verifyForm.address}
                          onChange={(e) => updateField("address", e.target.value)}
                          className="text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Postal Code</label>
                        <Input
                          placeholder="Postal Code"
                          value={verifyForm.postalCode}
                          onChange={(e) => updateField("postalCode", e.target.value)}
                          className="text-sm"
                        />
                      </div>
                    </div>
                  )}

                  {formStep === 4 && (
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <label className="text-xs text-muted-foreground">Phone Number</label>
                        <Input
                          placeholder="+1 234 567 8900"
                          value={verifyForm.phone}
                          onChange={(e) => updateField("phone", e.target.value)}
                          className="text-sm"
                        />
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
                  )}

                  <div className="flex gap-3 pt-1">
                    {formStep > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setFormStep((s) => s - 1)}
                        className="flex-1 py-3"
                      >
                        Back
                      </Button>
                    )}
                    {formStep < 4 ? (
                      <Button
                        type="button"
                        onClick={() => setFormStep((s) => s + 1)}
                        disabled={
                          (formStep === 1 && (!verifyForm.firstName || !verifyForm.lastName || !verifyForm.birthday || !verifyForm.gender)) ||
                          (formStep === 2 && (!verifyForm.country || !verifyForm.state || !verifyForm.city || !verifyForm.provinceRegion)) ||
                          (formStep === 3 && (!verifyForm.address || !verifyForm.postalCode))
                        }
                        className="flex-1 bg-gradient-to-r from-orange-500 to-yellow-500 text-white font-semibold py-3 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Next
                      </Button>
                    ) : (
                      <Button
                        onClick={() => {
                          setSubmitted(true);
                          setCountdown(300);
                          toast({
                            title: "Verification Submitted",
                            description: "Your verification is in progress.",
                          });
                        }}
                        disabled={!verifyForm.phone}
                        className="flex-1 bg-gradient-to-r from-orange-500 to-yellow-500 text-white font-semibold py-3 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Submit Verification
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>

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
          </Card>
        )}

      </div>
    </div>
  );
}
