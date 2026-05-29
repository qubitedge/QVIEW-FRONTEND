"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/services/api";
import { toast } from "sonner";
import { Camera, Mic, ShieldAlert, CheckCircle2, Play, RefreshCw } from "lucide-react";

export default function PrepareInterview() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [checks, setChecks] = useState({
    camera: false,
    mic: false,
    browser: true
  });

  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const microphoneRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const cleanupMedia = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setStream(null);
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(console.error);
      audioContextRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    setAudioLevel(0);
  };

  const setupMedia = async () => {
    cleanupMedia();
    setIsTesting(true);
    setChecks(prev => ({ ...prev, camera: false, mic: false }));

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: true, 
        audio: true 
      });
      
      streamRef.current = mediaStream;
      setStream(mediaStream);
      setChecks(prev => ({ ...prev, camera: true, mic: true }));

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }

      // Setup audio level visualizer
      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;

      const analyser = audioContext.createAnalyser();
      analyserRef.current = analyser;

      const microphone = audioContext.createMediaStreamSource(mediaStream);
      microphoneRef.current = microphone;

      microphone.connect(analyser);
      analyser.fftSize = 256;
      
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateAudioLevel = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        setAudioLevel(sum / bufferLength);
        animationFrameRef.current = requestAnimationFrame(updateAudioLevel);
      };
      updateAudioLevel();
      toast.success("Devices configured and running!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to access camera/microphone. Please enable permissions.");
      setChecks(prev => ({ ...prev, camera: false, mic: false }));
    } finally {
      setIsTesting(false);
    }
  };

  useEffect(() => {
    setupMedia();

    return () => {
      cleanupMedia();
    };
  }, []);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);


  const handleStart = async () => {
    if (!checks.camera || !checks.mic) {
      toast.error("Please grant camera and microphone permissions");
      return;
    }

    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch (err) {
      console.warn("Fullscreen request failed:", err);
    }

    try {
      setLoading(true);
      const candidateId = localStorage.getItem("candidate_id") || "mock-candidate-id";
      
      const profileData = JSON.parse(localStorage.getItem("question_profile") || "{}");
      
      const payload = {
        candidate_id: candidateId,
        profile: profileData || {}
      };
      
      console.log("SENDING PAYLOAD:", payload);
      
      const res = await api.post("/interview/start", payload);
      
      router.push(`/interview/${res.interview_id}`);
    } catch (error: any) {
      toast.error("Failed to start interview");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#1e1e1e] font-sans flex flex-col justify-between p-6 relative overflow-hidden">
      
      {/* Pastel Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-[radial-gradient(circle_at_center,rgba(90,213,236,0.12)_0%,transparent_70%)] pointer-events-none z-0"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-[radial-gradient(circle_at_center,rgba(184,87,246,0.1)_0%,transparent_70%)] pointer-events-none z-0"></div>

      {/* Floating spheres in background */}
      <div className="absolute top-24 right-[-40px] w-64 h-64 rounded-full bg-gradient-to-br from-white/70 via-pink-100/20 to-purple-200/10 shadow-[inset_-12px_-12px_30px_rgba(250,87,205,0.05),10px_15px_30px_rgba(0,0,0,0.03)] backdrop-blur-[3px] pointer-events-none z-0 animate-float-1"></div>
      <div className="absolute bottom-12 left-[-40px] w-48 h-48 rounded-full bg-gradient-to-br from-white/60 via-cyan-100/30 to-blue-200/20 shadow-[inset_-10px_-10px_25px_rgba(90,213,236,0.08),10px_15px_25px_rgba(0,0,0,0.02)] backdrop-blur-[2px] pointer-events-none z-0 animate-float-2"></div>

      {/* Header Logo */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-center gap-2.5 z-10 py-4">
        <div className="w-10 h-10 flex items-center justify-center relative">
          <svg className="w-8 h-8" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M16 2L6 8v16l10 6 10-6V8L16 2z" stroke="url(#prepareLogoGrad)" strokeWidth="2.5" strokeLinejoin="round" />
            <rect x="14" y="14" width="4" height="10" rx="1.5" fill="url(#prepareLogoGrad)" />
            <circle cx="16" cy="9.5" r="2.5" fill="#B857F6" />
            <defs>
              <linearGradient id="prepareLogoGrad" x1="6" y1="2" x2="26" y2="30" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#4E88FA" />
                <stop offset="100%" stopColor="#B857F6" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        <span className="text-sm font-black tracking-wider uppercase text-[#1a1a1a]">
          Interview Pro
        </span>
      </div>

      {/* Main content grid */}
      <div className="w-full max-w-5xl mx-auto my-auto z-10 grid md:grid-cols-2 gap-8 items-start py-4">
        
        {/* LEFT COLUMN: Camera & Mic level */}
        <div className="space-y-6 text-left">
          <h2 className="text-2xl font-black text-zinc-800 tracking-tight">System & Interview Check</h2>
          
          {/* Camera Access Card */}
          <div className="bg-white border border-zinc-200/80 p-5 rounded-3xl shadow-[0_8px_30px_rgba(0,0,0,0.015)] relative overflow-hidden aspect-video flex items-center justify-center">
            {checks.camera && stream ? (
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted 
                className="w-full h-full object-cover absolute inset-0 rounded-[22px] p-1 bg-white"
              />
            ) : (
              <div className="text-center space-y-2">
                <Camera className="w-10 h-10 text-zinc-300 animate-pulse mx-auto" />
                <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Webcam calibrating...</span>
              </div>
            )}
          </div>

          {/* Microphone Level Card */}
          <div className="bg-white border border-zinc-200/80 p-5 rounded-3xl shadow-[0_8px_30px_rgba(0,0,0,0.015)]">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2 bg-blue-50 text-blue-500 rounded-xl">
                <Mic className="w-4.5 h-4.5" />
              </div>
              <span className="text-xs font-bold text-zinc-700 uppercase tracking-wider">Microphone Test</span>
            </div>
            
            <div className="h-4 bg-zinc-100 rounded-full overflow-hidden p-0.5">
              <div 
                className="h-full bg-gradient-to-r from-[#5AD5EC] via-[#B857F6] to-[#FA57CD] rounded-full transition-all duration-75"
                style={{ width: `${Math.min(100, (audioLevel / 128) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Checklist & Rules */}
        <div className="space-y-6 text-left">
          
          {/* Checklist Card */}
          <div className="bg-white border border-zinc-200/80 p-6 rounded-3xl shadow-[0_8px_30px_rgba(0,0,0,0.015)] space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Required permissions</span>
                <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase ${checks.camera && checks.mic ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                  {checks.camera && checks.mic ? 'All Set' : 'Checks Pending'}
                </span>
              </div>
              
              <div className="flex items-center justify-between py-1 text-xs">
                <span className="text-zinc-600 font-bold flex items-center gap-2">
                  <CheckCircle2 className={`w-5 h-5 ${checks.camera ? "text-emerald-500" : "text-zinc-300"}`} />
                  Camera Access
                </span>
                <span className="text-zinc-400 text-[11px] font-bold">{checks.camera ? 'Enabled' : 'Disabled'}</span>
              </div>
              
              <div className="flex items-center justify-between py-1 text-xs">
                <span className="text-zinc-600 font-bold flex items-center gap-2">
                  <CheckCircle2 className={`w-5 h-5 ${checks.mic ? "text-emerald-500" : "text-zinc-300"}`} />
                  Microphone Access
                </span>
                <span className="text-zinc-400 text-[11px] font-bold">{checks.mic ? 'Enabled' : 'Disabled'}</span>
              </div>
              
              <div className="flex items-center justify-between py-1 text-xs">
                <span className="text-zinc-600 font-bold flex items-center gap-2">
                  <CheckCircle2 className={`w-5 h-5 ${checks.browser ? "text-emerald-500" : "text-zinc-300"}`} />
                  Browser Compatibility
                </span>
                <span className="text-zinc-400 text-[11px] font-bold">Compatible</span>
              </div>
            </div>

            {/* Recheck devices button */}
            <button
              onClick={setupMedia}
              disabled={isTesting}
              className="w-full bg-zinc-50 border border-zinc-200 text-zinc-700 font-bold py-3.5 px-4 rounded-2xl transition-all flex items-center justify-center gap-2 hover:bg-zinc-100 disabled:opacity-50 text-xs uppercase"
            >
              <RefreshCw className={`w-4 h-4 ${isTesting ? "animate-spin text-blue-500" : "text-zinc-400"}`} />
              {isTesting ? "Testing Devices..." : "Recheck / Test Devices"}
            </button>
          </div>

          {/* Rules Card */}
          <div className="bg-white border border-zinc-200/80 p-6 rounded-3xl shadow-[0_8px_30px_rgba(0,0,0,0.015)]">
            <h3 className="text-xs font-bold text-zinc-700 uppercase tracking-wider mb-3 flex items-center gap-2">
              <ShieldAlert className="text-amber-500 w-4 h-4" /> Interview Rules
            </h3>
            <ul className="space-y-2.5 text-zinc-500 text-[11.5px] leading-relaxed font-semibold">
              <li className="flex items-start gap-2.5">
                <div className="w-1.5 h-1.5 rounded-full bg-zinc-350 mt-1.5 shrink-0" />
                Ensure you are in a quiet, well-lit room.
              </li>
              <li className="flex items-start gap-2.5">
                <div className="w-1.5 h-1.5 rounded-full bg-zinc-350 mt-1.5 shrink-0" />
                Your face must be clearly visible at all times.
              </li>
              <li className="flex items-start gap-2.5">
                <div className="w-1.5 h-1.5 rounded-full bg-zinc-350 mt-1.5 shrink-0" />
                Do not exit fullscreen mode or switch tabs.
              </li>
              <li className="flex items-start gap-2.5 text-red-500">
                <div className="w-1.5 h-1.5 rounded-full bg-red-400 mt-1.5 shrink-0" />
                3 security violations will result in automatic termination.
              </li>
            </ul>
          </div>
        </div>

      </div>

      {/* Start Button at bottom (centered) */}
      <div className="w-full flex justify-center py-6 z-10">
        <button
          onClick={handleStart}
          disabled={loading || !checks.camera || !checks.mic}
          className="w-full max-w-sm bg-gradient-to-r from-[#5AD5EC] via-[#B857F6] to-[#FA57CD] text-white font-extrabold py-4 px-8 rounded-2xl shadow-[0_6px_25px_rgba(184,87,246,0.25)] hover:opacity-95 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed text-xs uppercase flex items-center justify-center gap-2"
        >
          {loading ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <Play className="w-4 h-4 fill-current" />
          )}
          Start Fullscreen & Interview
        </button>
      </div>

    </div>
  );
}
