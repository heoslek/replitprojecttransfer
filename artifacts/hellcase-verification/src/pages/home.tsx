import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Copy,
  Check,
  ShieldCheck,
  User,
  Link as LinkIcon,
  AtSign,
  AlertTriangle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const VERIFICATION_DATA = {
  userId: "76561199847253102",
  username: "HC_Verify_9847253102",
  profileLink: "https://hellcase.com/HC_Verify_9847253102",
  createdAt: "March 27, 2026",
  status: "Verification Only",
};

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

export default function Home() {
  return (
    <div className="dark min-h-screen w-full bg-background">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/5 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4 py-12">
        <div className="flex items-center gap-3 mb-8">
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

        <Card className="w-full max-w-lg shadow-xl border-border/60">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 border border-primary/20">
                  <User className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    Verification Account
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Created {VERIFICATION_DATA.createdAt}
                  </p>
                </div>
              </div>
              <Badge
                variant="outline"
                className="border-green-500/30 bg-green-500/10 text-green-400 text-xs font-medium"
              >
                <ShieldCheck className="h-3 w-3 mr-1" />
                Active
              </Badge>
            </div>
          </CardHeader>

          <Separator />

          <CardContent className="pt-5 space-y-3">
            <CopyField
              label="Hellcase User ID"
              value={VERIFICATION_DATA.userId}
              icon={User}
            />

            <CopyField
              label="Username"
              value={VERIFICATION_DATA.username}
              icon={AtSign}
            />

            <CopyField
              label="Profile Link"
              value={VERIFICATION_DATA.profileLink}
              icon={LinkIcon}
            />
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
                  This account is used strictly for verification purposes. No
                  items, balance, withdrawals, cases, or levels are associated
                  with this account. Do not use this account for any other
                  purpose.
                </p>
              </div>
            </div>
          </div>
        </Card>

        <p className="mt-6 text-xs text-muted-foreground text-center max-w-md">
          Copy the User ID, username, and profile link above and provide them as
          needed for the verification and live chat process.
        </p>
      </div>
    </div>
  );
}
