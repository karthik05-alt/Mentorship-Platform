import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/common/PageHeader";
import { formatDate } from "@/utils/format";
import {
  Camera,
  CameraOff,
  Mic,
  MicOff,
  ArrowLeft,
  ShieldCheck,
  Loader2,
  Video,
  Volume2,
  AlertTriangle,
  CheckCircle2,
  Info
} from "lucide-react";
import { toast } from "sonner";
import { getStudentMockInterviews } from "@/services/studentDashboardService";

export const Route = createFileRoute("/student/interviews/waiting")({
  head: () => ({
    meta: [
      { title: "Interview Setup & Hardware Test — CareerBridge" },
      { name: "description", content: "Verify webcam preview, microphone input levels, and permissions before entering your live mock interview room." },
      { property: "og:title", content: "Interview Hardware Test — CareerBridge" },
      { property: "og:description", content: "Camera & mic verification before live interview." },
    ],
  }),
  component: WaitingRoom,
});

function WaitingRoom() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const studentId = user?.id ? String(user.id).replace(/[^0-9]/g, "") : "";

  // Device toggles
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);

  // Permission & Hardware states
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [hasConsented, setHasConsented] = useState<boolean>(true);

  // Refs
  const videoPreviewRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const { data: mockData, isLoading } = useQuery({
    queryKey: ["student-mock-interviews", studentId],
    queryFn: () => getStudentMockInterviews(studentId),
    enabled: !!studentId,
  });

  // Request actual camera & microphone
  useEffect(() => {
    let localStream: MediaStream | null = null;

    async function initHardware() {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setPermissionError("Your browser does not support WebRTC media devices.");
          setPermissionGranted(false);
          return;
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true
        });

        localStream = stream;
        streamRef.current = stream;
        setPermissionGranted(true);
        setPermissionError(null);

        // Attach video preview
        if (videoPreviewRef.current) {
          videoPreviewRef.current.srcObject = stream;
          videoPreviewRef.current.muted = true;
          videoPreviewRef.current.play().catch(() => { });
        }

        // Setup real audio volume analyser meter
        try {
          const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
          const audioCtx = new AudioCtx();
          audioContextRef.current = audioCtx;

          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          analyserRef.current = analyser;

          const source = audioCtx.createMediaStreamSource(stream);
          source.connect(analyser);

          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          const updateVolume = () => {
            if (!analyserRef.current) return;
            analyserRef.current.getByteFrequencyData(dataArray);
            let sum = 0;
            for (let i = 0; i < dataArray.length; i++) {
              sum += dataArray[i];
            }
            const average = sum / dataArray.length;
            const normalized = Math.min(100, Math.round((average / 128) * 100));
            setAudioLevel(normalized);
            animationFrameRef.current = requestAnimationFrame(updateVolume);
          };

          updateVolume();
        } catch (audioErr) {
          console.warn("AudioContext setup warning:", audioErr);
        }
      } catch (err: any) {
        console.error("Hardware permission denied or error:", err);
        setPermissionGranted(false);
        if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
          setPermissionError("Camera or microphone permission was denied in your browser settings. Please click the lock icon in the address bar and enable camera/microphone permissions.");
        } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
          setPermissionError("No camera or microphone device was detected on your system.");
        } else {
          setPermissionError(err.message || "Unable to access media devices.");
        }
      }
    }

    initHardware();

    // Cleanup tracks on unmount
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => { });
      }
      if (localStream) {
        localStream.getTracks().forEach((track) => track.stop());
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // Toggle video track
  const toggleCamera = (enabled: boolean) => {
    setCameraEnabled(enabled);
    if (streamRef.current) {
      streamRef.current.getVideoTracks().forEach((t) => {
        t.enabled = enabled;
      });
    }
  };

  // Toggle audio track
  const toggleMic = (enabled: boolean) => {
    setMicEnabled(enabled);
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = enabled;
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
        <span className="ml-3 text-sm text-muted-foreground">Checking scheduled mock interview...</span>
      </div>
    );
  }

  const upcomingInterview = mockData?.upcoming?.find(
    (i) => i.status === "ACCEPTED" || i.status === "SCHEDULED" || i.status === "INVITED" || i.status === "IN_PROGRESS"
  );

  if (!upcomingInterview) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Hardware Setup Room"
          description="Hardware testing and interview waiting area."
          action={
            <Button variant="ghost" asChild>
              <Link to="/student/interviews">
                <ArrowLeft className="mr-1.5 size-4" /> Back to Interviews
              </Link>
            </Button>
          }
        />
        <Card className="surface-card max-w-xl mx-auto border shadow-xs">
          <CardContent className="py-12 text-center">
            <Video className="mx-auto size-12 text-muted-foreground/40 mb-3" />
            <h3 className="text-lg font-semibold text-foreground">No active mock interview scheduled</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
              Please ensure your mentor has scheduled a mock interview and you have accepted the invitation before entering the setup room.
            </p>
            <Button className="mt-4" asChild>
              <Link to="/student/interviews">View Mock Interviews</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Hardware Setup & Verification"
        description="Verify your webcam video preview and microphone sound input before connecting with your mentor."
        action={
          <Button variant="ghost" asChild>
            <Link to="/student/interviews">
              <ArrowLeft className="mr-1.5 size-4" /> Back to Interviews
            </Link>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr] mt-6">
        {/* Left Column: Live Webcam Preview and Audio Meter */}
        <div className="space-y-4">
          <Card className="surface-card overflow-hidden border shadow-xs">
            <CardContent className="p-0">
              <div className="relative aspect-video w-full bg-slate-950 flex items-center justify-center overflow-hidden">
                <video
                  ref={videoPreviewRef}
                  playsInline
                  muted
                  autoPlay
                  className={`w-full h-full object-cover transition-opacity ${cameraEnabled && permissionGranted ? "opacity-100" : "opacity-0 absolute"}`}
                />

                {(!cameraEnabled || !permissionGranted) && (
                  <div className="text-center p-6 text-slate-400">
                    <CameraOff className="mx-auto size-12 opacity-60 mb-2" />
                    <p className="text-sm font-medium">
                      {permissionError ? "Camera Access Denied" : "Camera Preview Disabled"}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs">
                      {permissionError || "Toggle the camera switch below to preview your video."}
                    </p>
                  </div>
                )}

                <Badge className="absolute left-3 top-3 bg-black/60 text-white backdrop-blur-xs text-[10px]" variant="secondary">
                  Webcam Preview
                </Badge>
              </div>

              {/* Controls & Mic Meter Bar */}
              <div className="p-4 space-y-3 bg-card border-t">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  {/* Camera toggle */}
                  <div className="flex items-center gap-2">
                    {cameraEnabled ? <Camera className="size-4 text-primary" /> : <CameraOff className="size-4 text-muted-foreground" />}
                    <span className="text-sm font-medium">Camera</span>
                    <Switch
                      checked={cameraEnabled}
                      onCheckedChange={toggleCamera}
                      disabled={!permissionGranted}
                    />
                  </div>

                  {/* Microphone toggle */}
                  <div className="flex items-center gap-2">
                    {micEnabled ? <Mic className="size-4 text-primary" /> : <MicOff className="size-4 text-muted-foreground" />}
                    <span className="text-sm font-medium">Microphone</span>
                    <Switch
                      checked={micEnabled}
                      onCheckedChange={toggleMic}
                      disabled={!permissionGranted}
                    />
                  </div>

                  {/* Status Badge */}
                  <Badge
                    variant="outline"
                    className={`gap-1.5 text-xs ${permissionGranted ? "text-emerald-600 border-emerald-500/30 bg-emerald-50" : "text-amber-600 border-amber-500/30"}`}
                  >
                    {permissionGranted ? (
                      <>
                        <ShieldCheck className="size-3.5 text-emerald-500" /> Devices Ready
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="size-3.5 text-amber-500" /> Permission Required
                      </>
                    )}
                  </Badge>
                </div>

                {/* Real-time microphone audio level meter */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Volume2 className="size-3.5 text-primary" /> Microphone Sound Test:
                    </span>
                    <span className="font-mono text-[11px] text-foreground font-medium">
                      {micEnabled && permissionGranted ? `${audioLevel}%` : "Muted"}
                    </span>
                  </div>
                  <Progress value={micEnabled && permissionGranted ? audioLevel : 0} className="h-2" />
                  <p className="text-[10px] text-muted-foreground">
                    Speak into your microphone to verify that the green volume indicator responds.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Troubleshooting Alert if permission denied */}
          {permissionError && (
            <div className="p-3.5 rounded-xl border border-destructive/30 bg-destructive/10 text-xs text-destructive flex items-start gap-2.5">
              <AlertTriangle className="size-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Hardware Access Denied</p>
                <p className="mt-0.5 leading-relaxed">{permissionError}</p>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Interview Information & Consent */}
        <div className="space-y-4">
          <Card className="surface-card border shadow-xs">
            <CardHeader className="pb-3 border-b">
              <Badge variant="outline" className="w-fit text-[10px] text-primary border-primary/30 mb-1">
                {upcomingInterview.type} Mock Interview
              </Badge>
              <CardTitle className="text-base font-semibold">
                {upcomingInterview.title || `${upcomingInterview.type} Mock Interview`}
              </CardTitle>
              <CardDescription className="text-xs">
                Target Role: <strong>{upcomingInterview.role}</strong>
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4 pt-4 text-xs">
              <div className="space-y-2">
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Assigned Mentor:</span>
                  <span className="font-medium text-foreground">{upcomingInterview.mentor} ({upcomingInterview.company})</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Candidate:</span>
                  <span className="font-medium text-foreground">{user?.name}</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Scheduled Time:</span>
                  <span className="font-medium text-foreground">{formatDate(upcomingInterview.date)}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">Duration:</span>
                  <span className="font-medium text-foreground">{upcomingInterview.duration}</span>
                </div>
              </div>

              {(upcomingInterview as any).preparationInstructions && (
                <div className="p-3 rounded-lg bg-muted/40 border">
                  <span className="font-semibold text-foreground block mb-1">Mentor Instructions:</span>
                  <p className="text-muted-foreground leading-relaxed">
                    {(upcomingInterview as any).preparationInstructions}
                  </p>
                </div>
              )}

              {/* Consent and Recording notice */}
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 space-y-2">
                <div className="flex items-start gap-2">
                  <Info className="size-4 text-primary shrink-0 mt-0.5" />
                  <div className="text-[11px] text-muted-foreground leading-relaxed">
                    <p className="font-semibold text-foreground">Speech Transcription Notice</p>
                    <p className="mt-0.5">
                      During this interview, your microphone speech will be transcribed in real time to generate an evidence-based evaluation report for your mentor.
                    </p>
                  </div>
                </div>

                <label className="flex items-center gap-2 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasConsented}
                    onChange={(e) => setHasConsented(e.target.checked)}
                    className="size-3.5 rounded border-primary text-primary focus:ring-primary"
                  />
                  <span className="text-xs font-medium text-foreground">
                    I consent to camera, microphone audio, and speech transcription for this mock interview.
                  </span>
                </label>
              </div>

              {/* Action Button to Join Room */}
              <Button
                size="lg"
                className="w-full gap-2 shadow-sm"
                disabled={!permissionGranted || !hasConsented}
                onClick={() => {
                  toast.success("Entering live interview room with verified hardware...");
                  navigate({ to: "/student/interviews/live", search: { interviewId: undefined } });
                }}
              >
                <Video className="size-4" /> Enter Live Interview Room
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

export default WaitingRoom;
