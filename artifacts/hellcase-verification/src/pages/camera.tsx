import { useState, useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Camera, Check, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function CameraPage() {
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [photoSubmitted, setPhotoSubmitted] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const { toast } = useToast();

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

  useEffect(() => {
    startCamera();
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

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

  const submitPhoto = () => {
    setPhotoSubmitted(true);
    toast({
      title: "Photo Submitted",
      description: "Your verification photo has been submitted.",
    });
  };

  return (
    <div className="dark min-h-screen w-full bg-background">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/5 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 flex flex-col items-center min-h-screen px-4 py-8">
        <div className="flex items-center gap-3 mb-6 mt-4">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 border border-primary/20">
            <ShieldCheck className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground tracking-tight">
              Hellcase Verification
            </h1>
            <p className="text-xs text-muted-foreground">
              Camera Verification
            </p>
          </div>
        </div>

        <Card className="w-full max-w-md shadow-xl border-border/60">
          <CardContent className="pt-5 space-y-4">
            {photoSubmitted ? (
              <div className="flex flex-col items-center gap-4 rounded-lg border border-green-500/20 bg-green-500/5 p-6">
                <div className="h-12 w-12 rounded-full bg-green-500/20 flex items-center justify-center">
                  <Check className="h-6 w-6 text-green-400" />
                </div>
                <p className="text-sm font-semibold text-green-300">
                  Photo Submitted Successfully
                </p>
                <p className="text-xs text-green-400/70 text-center leading-relaxed">
                  Your verification photo has been submitted. You may close this page and return to the verification on your computer.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <Camera className="h-5 w-5 text-orange-400" />
                  <h2 className="text-base font-semibold text-foreground">
                    Take Photo with ID
                  </h2>
                </div>
                <p className="text-sm text-muted-foreground">
                  Take a photo of yourself holding your ID for identity verification.
                </p>

                {cameraActive && (
                  <div className="space-y-3">
                    <div className="relative rounded-lg overflow-hidden border border-orange-500/30">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full aspect-[3/4] object-cover bg-black"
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

                {!cameraActive && !capturedPhoto && (
                  <Button
                    onClick={startCamera}
                    className="w-full bg-gradient-to-r from-orange-500/20 to-yellow-500/20 border border-orange-500/40 text-foreground hover:from-orange-500/30 hover:to-yellow-500/30 py-6"
                  >
                    <Camera className="h-5 w-5 mr-2" />
                    Open Camera
                  </Button>
                )}

                {capturedPhoto && (
                  <div className="space-y-3">
                    <div className="relative rounded-lg overflow-hidden border border-green-500/30">
                      <img
                        src={capturedPhoto}
                        alt="Captured photo"
                        className="w-full aspect-[3/4] object-cover"
                      />
                      <div className="absolute top-2 right-2">
                        <Badge className="bg-green-500/80 text-white text-xs">
                          <Check className="h-3 w-3 mr-1" />
                          Captured
                        </Badge>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <Button
                        variant="outline"
                        onClick={retakePhoto}
                        className="flex-1 py-3"
                      >
                        Retake
                      </Button>
                      <Button
                        onClick={submitPhoto}
                        className="flex-1 bg-gradient-to-r from-orange-500 to-yellow-500 text-white font-semibold py-3 hover:opacity-90"
                      >
                        Submit Photo
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
