"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/services/api";
import { speakText } from "@/services/tts";
import { startListening, SttHandle } from "@/services/stt";
import { startProctoring } from "@/services/proctoring";
import { toast } from "sonner";
import {
  Mic, MicOff, AlertTriangle, Send, Loader2, Shield,
  ShieldAlert, RefreshCw, Terminal, BarChart3, MessageSquare,
  Activity, ClipboardList, CheckSquare, Brain, Calculator, Video
} from "lucide-react";

// ── Audio alerts ────────────────────────────────────────────────────────────
const playWarningSound = (type: "warning" | "termination" = "warning") => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const now = ctx.currentTime;
    if (type === "warning") {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = "sine"; osc.frequency.setValueAtTime(880, now); osc.frequency.exponentialRampToValueAtTime(1100, now + 0.1);
      gain.gain.setValueAtTime(0.12, now); gain.gain.exponentialRampToValueAtTime(0.005, now + 0.25);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(now); osc.stop(now + 0.26);
    } else {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = "sawtooth"; osc.frequency.setValueAtTime(220, now); osc.frequency.linearRampToValueAtTime(80, now + 0.5);
      gain.gain.setValueAtTime(0.2, now); gain.gain.exponentialRampToValueAtTime(0.005, now + 0.6);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(now); osc.stop(now + 0.65);
    }
  } catch (e) { console.error("Audio error:", e); }
};

// ── Section helpers ─────────────────────────────────────────────────────────
const SECTIONS = [
  { key: "Introduction", label: "Introduction", icon: MessageSquare, color: "blue" },
  { key: "Conceptual", label: "Conceptual", icon: ClipboardList, color: "purple" },
  { key: "Coding", label: "Coding", icon: Terminal, color: "cyan" },
  { key: "System Design", label: "System Design", icon: Brain, color: "rose" },
];

const getSectionColor = (section: string) => {
  switch (section) {
    case "Introduction": return { bg: "bg-blue-50", border: "border-blue-200", text: "text-blue-700", badge: "bg-blue-100 text-blue-700", icon: "text-blue-500" };
    case "Coding": return { bg: "bg-cyan-50", border: "border-cyan-200", text: "text-cyan-700", badge: "bg-cyan-100 text-cyan-700", icon: "text-cyan-500" };
    case "Conceptual": return { bg: "bg-purple-50", border: "border-purple-200", text: "text-purple-700", badge: "bg-purple-100 text-purple-700", icon: "text-purple-500" };
    case "System Design": return { bg: "bg-rose-50", border: "border-rose-200", text: "text-rose-700", badge: "bg-rose-100 text-rose-700", icon: "text-rose-500" };
    case "Aptitude": return { bg: "bg-emerald-50", border: "border-emerald-200", text: "text-emerald-700", badge: "bg-emerald-100 text-emerald-700", icon: "text-emerald-500" };
    case "Reasoning": return { bg: "bg-amber-50", border: "border-amber-200", text: "text-amber-700", badge: "bg-amber-100 text-amber-700", icon: "text-amber-500" };
    default: return { bg: "bg-zinc-50", border: "border-zinc-200", text: "text-zinc-700", badge: "bg-zinc-100 text-zinc-700", icon: "text-zinc-500" };
  }
};

const getSectionIcon = (section: string) => {
  switch (section) {
    case "Introduction": return <MessageSquare className="w-4 h-4" />;
    case "Coding": return <Terminal className="w-4 h-4" />;
    case "Conceptual": return <ClipboardList className="w-4 h-4" />;
    case "System Design": return <Brain className="w-4 h-4" />;
    case "Aptitude": return <Calculator className="w-4 h-4" />;
    case "Reasoning": return <Brain className="w-4 h-4" />;
    default: return <ClipboardList className="w-4 h-4" />;
  }
};

const getSectionDefaultCode = (q: any) => {
  const text = q.text.toLowerCase();
  if (text.includes("sql") || text.includes("select") || text.includes("query"))
    return `-- SQL Workspace\nSELECT *\nFROM table_name\nWHERE condition;\n\n-- Write your SQL query below:\n`;
  if (text.includes("javascript") || text.includes("js ") || text.includes("node"))
    return `// JavaScript Workspace\nfunction solution() {\n  // Write your answer here\n  return null;\n}\n`;
  if (text.includes("java ") && !text.includes("javascript"))
    return `// Java Workspace\npublic class Solution {\n    public static void main(String[] args) {\n        // Write your answer here\n    }\n}\n`;
  if (text.includes("typescript") || text.includes(" ts "))
    return `// TypeScript Workspace\nfunction solution(): void {\n  // Write your answer here\n}\n`;
  if (text.includes("c++") || text.includes("cpp"))
    return `// C++ Workspace\n#include <iostream>\nusing namespace std;\nint main() {\n    // Write your answer here\n    return 0;\n}\n`;
  return `# Python Workspace\ndef solution():\n    # ${q.text.slice(0, 60)}...\n    pass\n`;
};

const getViolationDetails = (reason: string, adminMsg?: string | null) => {
  const map: Record<string, { title: string; desc: string; severity: string }> = {
    admin_broadcast: { title: "Admin Warning", desc: adminMsg || "Proctor flagged your session.", severity: "CRITICAL" },
    look_away_up: { title: "Suspicious Gaze: Looking Up", desc: "Keep your eyes on the exam screen.", severity: "MEDIUM" },
    look_away_down: { title: "Suspicious Gaze: Looking Down", desc: "Looking at papers or phones is prohibited.", severity: "MEDIUM" },
    look_away_left: { title: "Suspicious Gaze: Turned Away", desc: "Do not look at secondary screens.", severity: "MEDIUM" },
    look_away_right: { title: "Suspicious Gaze: Turned Away", desc: "Do not look at secondary screens.", severity: "MEDIUM" },
    no_face: { title: "Face Not Detected", desc: "Ensure you are in a well-lit room facing the webcam.", severity: "HIGH" },
    multiple_faces: { title: "Multiple Persons Detected", desc: "You must take this exam alone.", severity: "CRITICAL" },
    tab_switch: { title: "Navigated Off Page", desc: "Switching browser tabs is strictly prohibited.", severity: "CRITICAL" },
    fullscreen_exit: { title: "Exited Full Screen", desc: "Fullscreen mode must remain active.", severity: "CRITICAL" },
    copy_paste: { title: "Clipboard Use Detected", desc: "Copy/paste is strictly prohibited.", severity: "HIGH" },
    screenshot_attempt: { title: "Screenshot Attempt", desc: "Screenshots are strictly prohibited during the interview.", severity: "CRITICAL" },
    window_blur: { title: "Window Focus Lost", desc: "Keep focus on the interview window at all times.", severity: "HIGH" },
    excessive_motion: { title: "Suspicious Motion", desc: "Please remain seated and calm.", severity: "LOW" },
  };
  return map[reason] || { title: "Proctoring Violation", desc: "A policy violation was logged.", severity: "MEDIUM" };
};

// ── Component ───────────────────────────────────────────────────────────────
export default function InterviewRoom() {
  const params = useParams();
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sttRef = useRef<SttHandle | null>(null);
  const proctorRef = useRef<{ logViolation: (type: string) => Promise<void> } | null>(null);
  const spokenQuestionsRef = useRef(new Set<number>());

  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120);
  const [transcript, setTranscript] = useState("");
  const [code, setCode] = useState("");
  const [isMicOn, setIsMicOn] = useState(true);
  const [violations, setViolations] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTerminated, setIsTerminated] = useState(false);
  const [isSttSupported, setIsSttSupported] = useState(true);
  const [isStreamReady, setIsStreamReady] = useState(false);
  const [terminationReason, setTerminationReason] = useState<string | null>(null);
  const [adminAlertMessage, setAdminAlertMessage] = useState<string | null>(null);
  const [latestEvaluation, setLatestEvaluation] = useState<any>(null);
  const [calibrationProgress, setCalibrationProgress] = useState<number | null>(0);
  const [isCalibrated, setIsCalibrated] = useState(false);
  const [activeWarning, setActiveWarning] = useState<{ show: boolean; reason: string; count: number } | null>(null);
  const [modalCountdown, setModalCountdown] = useState(3);
  const [tabSwitchBlocked, setTabSwitchBlocked] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isScreenshotActive, setIsScreenshotActive] = useState(false);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(true);

  const currentQ = questions[currentIndex];
  const isIntroSection = currentQ?.section === "Introduction";
  const isCodeSection = currentQ?.section === "Coding";
  const sectionColors = currentQ ? getSectionColor(currentQ.section) : getSectionColor("Conceptual");

  const completedSections = new Set<string>();
  for (let i = 0; i < currentIndex; i++) {
    if (questions[i]?.section) completedSections.add(questions[i].section);
  }

  // ── Set code template on question change ──────────────────────────────────
  useEffect(() => {
    if (questions.length === 0) return;
    const q = questions[currentIndex];
    if (!q) return;
    setCode(q.section === "Coding" ? getSectionDefaultCode(q) : "");
  }, [currentIndex, questions]);

  // ── Load questions ─────────────────────────────────────────────────────────
  // FIX: Questions must come from the API (which includes the intro question).
  // The old code fell back to hardcoded questions in localStorage which had
  // NO intro question — that's why the intro was never shown.
  useEffect(() => {
    setIsSttSupported(typeof window !== "undefined" && !!window.MediaRecorder);

    const loadQuestions = async () => {
      setIsLoadingQuestions(true);
      try {
        // Primary: load from API using the interview id
        const res = await api.get(`/interview/${params.id}/questions`);
        if (res?.questions && res.questions.length > 0) {
          console.log(`[FRONTEND] Loaded ${res.questions.length} questions from API`);
          console.log(`[FRONTEND] Q1 section: ${res.questions[0]?.section} — should be "Introduction"`);
          setQuestions(res.questions);
          // Persist so refresh works, but always prefer API
          localStorage.setItem(`questions-${params.id as string}`, JSON.stringify(res.questions));
          return;
        }
      } catch (e) {
        console.warn("[FRONTEND] Could not load questions from API, trying localStorage", e);
      }

      // Fallback: localStorage (from the prepare page API call)
      const saved = localStorage.getItem(`questions-${params.id as string}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        console.log(`[FRONTEND] Loaded ${parsed.length} questions from localStorage`);
        console.log(`[FRONTEND] Q1 section: ${parsed[0]?.section}`);

        // Warn if no intro question
        if (parsed[0]?.section !== "Introduction") {
          console.warn("[FRONTEND] ⚠️  First question is NOT Introduction! Check your /prepare page API call.");
        }
        setQuestions(parsed);
        return;
      }

      // Last resort: dev fallback WITH intro question
      console.error("[FRONTEND] No questions found — using dev fallback WITH intro");
      setQuestions([
        {
          text: "Hello! I'm your AI interviewer for today. Welcome! Could you start by telling me a little about yourself and your background?",
          type: "behavioral",
          difficulty: "easy",
          section: "Introduction",
        },
        { text: "What are the differences between let, const, and var in JavaScript?", type: "technical", difficulty: "easy", section: "Conceptual" },
        { text: "Explain how database indexes work and when to use them.", type: "technical", difficulty: "medium", section: "Conceptual" },
        { text: "How would you design a rate limiter for an API?", type: "technical", difficulty: "hard", section: "Conceptual" },
      ]);
    };

    loadQuestions().finally(() => setIsLoadingQuestions(false));

    // Camera setup
    let activeStream: MediaStream | null = null;
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      .then(stream => {
        activeStream = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().then(() => setIsStreamReady(true)).catch(console.error);
          };
        }
      })
      .catch(err => { console.error("Camera failed:", err); toast.error("Camera access denied."); });

    return () => { if (activeStream) activeStream.getTracks().forEach(t => t.stop()); };
  }, [params.id]);

  // ── Security ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (isTerminated) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitchBlocked(true);
        proctorRef.current?.logViolation("tab_switch");
      }
    };
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        toast.error("📵 Exiting full-screen is not allowed. Violation logged.");
        proctorRef.current?.logViolation("fullscreen_exit");
        try { document.documentElement.requestFullscreen().catch(() => { }); } catch (e) { }
      }
    };
    const handleBlur = () => { setIsScreenshotActive(true); proctorRef.current?.logViolation("window_blur"); };
    const handleFocus = () => setIsScreenshotActive(false);

    const blockKeys = async (e: KeyboardEvent) => {
      if (e.key === "PrintScreen" || (e.metaKey && e.shiftKey && (e.key === "s" || e.key === "S"))) {
        e.preventDefault(); e.stopPropagation();
        setIsScreenshotActive(true);
        setTimeout(() => setIsScreenshotActive(false), 2500);
        try { await navigator.clipboard.writeText("CONFIDENTIAL MATERIAL"); } catch { }
        try { document.documentElement.requestFullscreen().catch(() => { }); } catch (e) { }
        toast.error("📵 Screenshots are strictly prohibited! Violation logged.");
        proctorRef.current?.logViolation("screenshot_attempt");
        return;
      }
      if (e.ctrlKey && e.key === "p") { e.preventDefault(); toast.error("📵 Printing not allowed."); return; }
      if (e.ctrlKey && (e.key === "s" || e.key === "S")) { e.preventDefault(); return; }
      if (e.key === "F12") { e.preventDefault(); return; }
    };
    const blockContextMenu = (e: MouseEvent) => { e.preventDefault(); return false; };

    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("keydown", blockKeys, true);
    document.addEventListener("contextmenu", blockContextMenu);

    return () => {
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("keydown", blockKeys, true);
      document.removeEventListener("contextmenu", blockContextMenu);
    };
  }, [isTerminated]);

  // ── Proctoring ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isStreamReady || isTerminated) return;
    const proctoring = startProctoring(
      params.id as string, videoRef.current, canvasRef.current,
      (count, reason) => {
        setViolations(count); playWarningSound("warning");
        setActiveWarning({ show: true, reason, count }); setModalCountdown(3);
        toast.error(`⚠️ Proctoring Warning (${count}/3)`);
      },
      (reason) => {
        setIsTerminated(true); setTerminationReason(reason);
        playWarningSound("termination");
        toast.error("Interview Terminated due to multiple violations.");
        setTimeout(() => router.push(`/results/${params.id}`), 4000);
      },
      (progress) => setCalibrationProgress(progress),
      () => { setCalibrationProgress(null); setIsCalibrated(true); toast.success("Gaze calibration complete!"); }
    );
    proctorRef.current = { logViolation: proctoring.logViolation };
    return () => proctoring.stopAll();
  }, [isStreamReady, isTerminated, params.id, router]);

  // ── Modal countdown ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!activeWarning || activeWarning.count >= 3 || modalCountdown <= 0) return;
    const timer = setTimeout(() => setModalCountdown(prev => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [activeWarning, modalCountdown]);

  // ── Question timer + TTS ───────────────────────────────────────────────────
  useEffect(() => {
    if (questions.length === 0 || isTerminated) return;
    const q = questions[currentIndex];
    if (!q) return;

    if (!spokenQuestionsRef.current.has(currentIndex)) {
      spokenQuestionsRef.current.add(currentIndex);
      setTimeLeft(60); // Set to 1 minute for ALL questions
      setTranscript("");
      setIsSpeaking(true);
      speakText(q.text).finally(() => setIsSpeaking(false));
    }

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { clearInterval(timer); handleSubmit(); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [currentIndex, questions, isTerminated]);

  // ── STT ────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (questions.length === 0 || isTerminated || !isMicOn || isSpeaking) return;
    let handle: any = null;
    const startDelay = setTimeout(() => {
      handle = startListening((text) => setTranscript(text));
      sttRef.current = handle;
    }, 500);
    return () => {
      clearTimeout(startDelay);
      if (handle) handle.stop();
      else if (sttRef.current) sttRef.current.stop();
      sttRef.current = null;
    };
  }, [currentIndex, questions, isTerminated, isMicOn, isSpeaking]);

  // ── Auto-save draft ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!params.id || isTerminated || questions.length === 0) return;
    const interval = setInterval(async () => {
      try {
        await api.post(`/interview/${params.id}/draft`, {
          question_index: currentIndex, code_draft: code, text_draft: transcript
        });
      } catch (e) { console.error("Draft save failed", e); }
    }, 5000);
    return () => clearInterval(interval);
  }, [params.id, currentIndex, code, transcript, isTerminated, questions]);

  // ── Poll admin warnings ────────────────────────────────────────────────────
  useEffect(() => {
    if (!params.id || isTerminated) return;
    const interval = setInterval(async () => {
      try {
        const res = await api.get(`/interview/${params.id}/warnings`);
        if (res.warnings?.length > 0) {
          const latest = res.warnings[res.warnings.length - 1];
          playWarningSound("warning");
          setAdminAlertMessage(latest.message);
          setActiveWarning({ show: true, reason: "admin_broadcast", count: violations });
          setModalCountdown(4);
          toast.error(`🚨 ADMIN: ${latest.message}`);
        }
      } catch (e) { console.error("Warnings poll failed", e); }
    }, 3000);
    return () => clearInterval(interval);
  }, [params.id, isTerminated, violations]);

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (isSubmitting || isTerminated) return;
    setIsSubmitting(true);
    try {
      const q = questions[currentIndex];
      const combinedResponse = isCodeSection
        ? `[Code Written]:\n${code}\n\n[Verbal Explanation]:\n${transcript || "No verbal response"}`
        : `[Written Answer]:\n${transcript || "No answer provided"}`;

      const evaluation = await api.post("/interview/submit-answer", {
        interview_id: params.id,
        question_id: `q-${currentIndex}`,
        transcript: combinedResponse,
        question_text: q.text,
      });
      setLatestEvaluation(evaluation);
      toast.success("Answer evaluated!");

        setTimeout(async () => {
        setLatestEvaluation(null);
        
        // Wait until we reach the end of our loaded questions before trying to fetch more or complete
        const isAtEnd = currentIndex >= questions.length - 1;
        
        if (isAtEnd) {
          try {
            const nextQRes = await api.post(`/interview/${params.id}/next-question`);
            
            if (nextQRes.completed) {
              await api.post("/interview/complete", { interview_id: params.id });
              localStorage.setItem("last_interview_id", params.id as string);
              router.push("/interview/complete");
              return;
            }
            
            setQuestions(prev => [...prev, nextQRes.question]);
            setCurrentIndex(prev => prev + 1);
          } catch (error) {
            console.error("Failed to fetch next adaptive question:", error);
            toast.error("Failed to generate next question. Concluding interview.");
            await api.post("/interview/complete", { interview_id: params.id });
            localStorage.setItem("last_interview_id", params.id as string);
            router.push("/interview/complete");
          }
        } else {
          setCurrentIndex(prev => prev + 1);
        }
      }, 4000);
    } catch {
      toast.error("Failed to submit answer");
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleMic = () => {
    if (videoRef.current?.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getAudioTracks();
      tracks.forEach(t => { t.enabled = !isMicOn; });
    }
    setIsMicOn(!isMicOn);
  };

  // ── Terminated screen ──────────────────────────────────────────────────────
  if (isTerminated) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex items-center justify-center p-6">
        <div className="text-center p-10 bg-white border border-red-200 rounded-3xl max-w-lg w-full shadow-lg relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-red-500 animate-pulse" />
          <AlertTriangle className="w-20 h-20 text-red-500 mx-auto mb-6 animate-bounce" />
          <h1 className="text-3xl font-extrabold text-red-500 mb-4">Interview Terminated</h1>
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 text-left">
            <p className="text-red-600 text-sm font-semibold text-center">SECURITY DISQUALIFICATION</p>
            <p className="text-zinc-600 text-xs mt-2">
              Reason: <span className="text-red-500 font-bold">{terminationReason ? getViolationDetails(terminationReason).title : "Multiple Violations"}</span>
            </p>
          </div>
          <p className="text-zinc-500 flex items-center justify-center gap-2 text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Redirecting to results...
          </p>
        </div>
      </div>
    );
  }

  // ── Loading screen ─────────────────────────────────────────────────────────
  if (isLoadingQuestions || questions.length === 0) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        <p className="text-sm text-zinc-500 font-medium">Loading your interview questions...</p>
      </div>
    );
  }

  // ── Main UI ────────────────────────────────────────────────────────────────
  return (
    <div
      className="min-h-screen bg-[#FAF9F5] text-[#1e1e1e] flex flex-col h-screen overflow-hidden font-sans relative"
      style={{ userSelect: "none" }}
      onCopy={e => e.preventDefault()}
      onCut={e => e.preventDefault()}
    >
      {/* Screenshot blackout */}
      {isScreenshotActive && (
        <div className="fixed inset-0 bg-black z-[999999] flex flex-col items-center justify-center pointer-events-none">
          <div className="text-red-500 flex flex-col items-center gap-4 animate-pulse">
            <ShieldAlert className="w-24 h-24" />
            <h1 className="text-4xl font-black tracking-widest uppercase">Screenshot Blocked</h1>
            <p className="text-xl font-bold">Violation has been recorded.</p>
          </div>
        </div>
      )}

      {/* Watermark */}
      <div aria-hidden="true" style={{ position: "fixed", inset: 0, zIndex: 9999, pointerEvents: "none", overflow: "hidden" }}>
        {Array.from({ length: 20 }).map((_, i) => (
          <div key={i} style={{
            position: "absolute", left: `${(i % 4) * 28 - 5}%`, top: `${Math.floor(i / 4) * 22 - 5}%`,
            transform: "rotate(-35deg)", fontSize: "11px", fontWeight: 700, letterSpacing: "0.15em",
            color: "rgba(0,0,0,0.035)", whiteSpace: "nowrap", userSelect: "none", pointerEvents: "none",
          }}>CONFIDENTIAL · DO NOT SHARE</div>
        ))}
      </div>

      {/* Top accent */}
      <div className="h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 w-full z-20" />

      {/* HEADER */}
      <header className="h-[64px] bg-white border-b border-zinc-200 px-6 flex items-center justify-between z-10 shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          <svg className="w-7 h-7" viewBox="0 0 32 32" fill="none">
            <path d="M16 2L6 8v16l10 6 10-6V8L16 2z" stroke="url(#hG)" strokeWidth="2.5" strokeLinejoin="round" />
            <rect x="14" y="14" width="4" height="10" rx="1.5" fill="url(#hG)" />
            <circle cx="16" cy="9.5" r="2.5" fill="#B857F6" />
            <defs>
              <linearGradient id="hG" x1="6" y1="2" x2="26" y2="30" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#4E88FA" /><stop offset="100%" stopColor="#B857F6" />
              </linearGradient>
            </defs>
          </svg>
          <span className="text-sm font-black tracking-wider uppercase text-zinc-800">Interview Pro</span>
        </div>

        {/* Section breadcrumb */}
        <div className="hidden md:flex items-center gap-1">
          {SECTIONS.map((sec, i) => {
            const done = completedSections.has(sec.key);
            const active = currentQ?.section === sec.key;
            const Icon = sec.icon;
            return (
              <div key={sec.key} className="flex items-center gap-1">
                <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all ${active ? `bg-${sec.color}-100 text-${sec.color}-700 border border-${sec.color}-200 shadow-sm` :
                    done ? "bg-emerald-50 text-emerald-600 border border-emerald-200" :
                      "bg-zinc-100 text-zinc-400 border border-zinc-200"
                  }`}>
                  <Icon className="w-3 h-3" />
                  {sec.label}
                  {done && <span className="ml-0.5">✓</span>}
                </div>
                {i < SECTIONS.length - 1 && <div className="w-4 h-px bg-zinc-300" />}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-100 rounded-full border border-zinc-200 text-xs font-semibold uppercase tracking-wider text-zinc-600">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            {currentIndex + 1} of {questions.length}
          </div>
          <div className={`w-24 rounded-full px-3 py-1.5 flex items-center justify-between border ${timeLeft < 20 ? "border-red-300 text-red-500 bg-red-50" : "border-zinc-200 text-zinc-700 bg-zinc-100"}`}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Time</span>
            <span className="text-sm font-extrabold">{Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, "0")}</span>
          </div>
        </div>
      </header>

      {/* CONTENT */}
      <div className="flex-1 flex flex-row p-5 gap-5" style={{ overflow: "hidden", minHeight: 0 }}>

        {/* LEFT: Question + Workspace */}
        <div style={{ width: "62%", flexShrink: 0 }} className="flex flex-col gap-4 h-full overflow-hidden">

          {/* Question card */}
          <div className={`bg-white border ${sectionColors.border} rounded-2xl p-5 shadow-sm flex items-start gap-4 shrink-0`}>
            <div className={`p-2.5 rounded-xl ${sectionColors.bg} ${sectionColors.icon} border ${sectionColors.border} mt-0.5 shrink-0`}>
              {getSectionIcon(currentQ?.section)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1.5">
                <span className={`text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${sectionColors.badge}`}>
                  {currentQ?.section} · Q{currentIndex + 1}
                </span>
                <span className="text-[9px] font-bold text-zinc-400 uppercase">{currentQ?.difficulty}</span>
                {/* Intro badge */}
                {isIntroSection && (
                  <span className="text-[9px] font-bold text-blue-500 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full uppercase tracking-wider">
                    🎙 Tell us about yourself
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold text-zinc-800 leading-relaxed">{currentQ?.text}</p>
            </div>
          </div>

          {/* Workspace */}
          <div className="flex-1 flex flex-col gap-3 overflow-hidden">

            {/* Intro: just a big open text area with a friendly prompt */}
            {isIntroSection && (
              <div className="flex-1 bg-white border border-blue-200 rounded-2xl overflow-hidden shadow-sm flex flex-col">
                <div className="bg-blue-50 border-b border-blue-200 px-4 py-2.5 flex items-center justify-between">
                  <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider flex items-center gap-2">
                    <MessageSquare className="w-3.5 h-3.5" /> Your Introduction
                  </span>
                  <span className="text-[9px] text-blue-400 font-semibold">Speak freely or type below</span>
                </div>
                <div className="flex-1 relative overflow-hidden">
                  <textarea
                    value={transcript}
                    onChange={e => { setTranscript(e.target.value); sttRef.current?.syncText(e.target.value); }}
                    placeholder={
                      isMicOn && isSttSupported
                        ? "🎙 Speak your introduction — it will appear here automatically.\n\nTip: Mention your background, key skills, and what you've been working on recently."
                        : "Type your introduction here.\n\nTip: Mention your background, key skills, and what you've been working on recently."
                    }
                    className="w-full h-full bg-white px-5 py-4 border-none outline-none focus:ring-0 resize-none text-sm leading-relaxed text-zinc-700 placeholder-zinc-300"
                    style={{ userSelect: "text" }}
                  />
                  {isSubmitting && (
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
                      <Loader2 className="w-7 h-7 animate-spin text-blue-500" />
                      <span className="text-sm font-bold text-zinc-600 animate-pulse">Processing...</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Code editor */}
            {isCodeSection && (
              <div className="flex-1 bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm flex flex-col">
                <div className="bg-zinc-50 border-b border-zinc-200 px-4 py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-red-400" />
                      <div className="w-3 h-3 rounded-full bg-yellow-400" />
                      <div className="w-3 h-3 rounded-full bg-green-400" />
                    </div>
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider ml-2">Code Editor</span>
                  </div>
                  <span className="text-[9px] text-zinc-400 font-semibold uppercase">Autosaving...</span>
                </div>
                <div className="flex flex-1 overflow-hidden bg-white relative">
                  <div className="text-zinc-400 select-none text-right pr-4 pl-3 pt-4 border-r border-zinc-100 w-10 text-xs shrink-0 overflow-hidden font-mono space-y-0.5">
                    {Array.from({ length: 20 }).map((_, i) => <div key={i}>{i + 1}</div>)}
                  </div>
                  <textarea
                    value={code}
                    onChange={e => setCode(e.target.value)}
                    placeholder="// Start coding here..."
                    className="w-full h-full bg-white pl-4 pt-4 pr-4 border-none outline-none focus:ring-0 resize-none font-mono text-sm leading-relaxed text-zinc-800 placeholder-zinc-300"
                    spellCheck={false}
                  />
                  {isSubmitting && (
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
                      <Loader2 className="w-7 h-7 animate-spin text-blue-500" />
                      <span className="text-sm font-bold text-zinc-600 animate-pulse">Evaluating...</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Non-coding answer area */}
            {!isCodeSection && !isIntroSection && (
              <div className="flex-1 bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm flex flex-col">
                <div className="bg-zinc-50 border-b border-zinc-200 px-4 py-2.5 flex items-center justify-between">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
                    <CheckSquare className="w-3.5 h-3.5 text-zinc-400" /> Your Answer
                  </span>
                  <span className="text-[9px] text-zinc-400 font-semibold uppercase">Autosaving...</span>
                </div>
                <div className="flex-1 relative overflow-hidden">
                  <textarea
                    value={transcript}
                    onChange={e => { setTranscript(e.target.value); sttRef.current?.syncText(e.target.value); }}
                    placeholder={
                      isMicOn && isSttSupported
                        ? "🎙 Speak your answer — it will appear here automatically.\nYou can also type or edit directly."
                        : "Type your answer here. Enable microphone for voice input."
                    }
                    className="w-full h-full bg-white px-5 py-4 border-none outline-none focus:ring-0 resize-none text-sm leading-relaxed text-zinc-700 placeholder-zinc-300"
                    style={{ userSelect: "text" }}
                  />
                  {isSubmitting && (
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
                      <Loader2 className="w-7 h-7 animate-spin text-purple-500" />
                      <span className="text-sm font-bold text-zinc-600 animate-pulse">Evaluating...</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Voice box for coding questions */}
            {isCodeSection && (
              <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-sm shrink-0">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                    {isMicOn && isSttSupported && <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping" />}
                    Verbal Explanation
                  </span>
                  <span className="text-[9px] text-zinc-400 font-semibold">Explain your approach out loud</span>
                </div>
                <textarea
                  value={transcript}
                  onChange={e => { setTranscript(e.target.value); sttRef.current?.syncText(e.target.value); }}
                  placeholder={isMicOn ? "🎙 Speak to explain your coding approach..." : "Type your explanation here..."}
                  className="w-full h-16 bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 text-xs text-zinc-700 placeholder-zinc-400 outline-none focus:border-zinc-300 resize-none"
                />
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Webcam + Feedback */}
        <div className="w-full lg:w-[38%] flex flex-col gap-4 h-full overflow-y-auto select-none">

          {/* Webcam */}
          <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm relative aspect-video flex-shrink-0 min-h-[160px]">
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover absolute inset-0" />
            <canvas ref={canvasRef} className="w-full h-full object-cover absolute inset-0 pointer-events-none z-10" />
            <div className="absolute top-2.5 left-2.5 right-2.5 flex justify-between items-center z-20">
              <div className="flex items-center gap-1.5 bg-white/80 backdrop-blur-md px-2.5 py-1 rounded-full border border-zinc-200 text-[9px] font-bold uppercase text-zinc-600">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" /> Live
              </div>
              {isMicOn && isSttSupported
                ? <div className="flex items-center gap-1.5 bg-blue-50/90 backdrop-blur-md px-2.5 py-1 rounded-full border border-blue-200 text-[9px] font-extrabold text-blue-600 animate-pulse">🎙 Mic Active</div>
                : <div className="flex items-center gap-1.5 bg-red-50/90 backdrop-blur-md px-2.5 py-1 rounded-full border border-red-200 text-[9px] font-extrabold text-red-500">🎙 Muted</div>
              }
            </div>
            {calibrationProgress !== null && (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-white/95 backdrop-blur-sm p-4 text-center">
                <RefreshCw className="w-10 h-10 text-blue-400 animate-spin mb-2" />
                <h3 className="text-sm font-bold text-zinc-700 mb-1 flex items-center gap-1.5"><Shield className="w-4 h-4 text-blue-400" /> Calibrating Gaze</h3>
                <p className="text-[10px] text-zinc-500">Face camera directly... {calibrationProgress}%</p>
              </div>
            )}
          </div>

          {/* Feedback cards */}
          <div className="space-y-3">
            {[
              { label: "Behavioral & Speech", key: "communication", icon: Activity, activeColor: "indigo", desc: "Real-time pacing, clarity, and keyword coverage tracked." },
              { label: "Technical Accuracy", key: "technical", icon: BarChart3, activeColor: "cyan", desc: "Analyzes logic structure, correctness, and complexity." },
              { label: "Overall Score", key: "overall", icon: MessageSquare, activeColor: "pink", desc: "Logic breakdown, approach structure, and design choices analyzed." },
            ].map(card => {
              const Icon = card.icon;
              const active = !!latestEvaluation;
              const score = latestEvaluation ? Math.round(latestEvaluation[card.key] ?? 0) : null;
              return (
                <div key={card.key} className={`p-4 rounded-2xl border transition-all duration-300 flex items-start gap-3 bg-white shadow-sm ${active ? `border-${card.activeColor}-200 ring-2 ring-${card.activeColor}-500/10` : "border-zinc-200"}`}>
                  <div className={`p-2 rounded-xl ${active ? `bg-${card.activeColor}-50 text-${card.activeColor}-500 border border-${card.activeColor}-200` : "bg-zinc-100 text-zinc-400"}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 text-left">
                    <div className="flex justify-between items-center mb-0.5">
                      <h4 className="text-xs font-bold text-zinc-700">{card.label}</h4>
                      {score !== null && (
                        <span className={`text-[10px] bg-${card.activeColor}-50 border border-${card.activeColor}-200 px-2 py-0.5 rounded-full text-${card.activeColor}-600 font-bold`}>
                          {score}%
                        </span>
                      )}
                    </div>
                    <p className="text-[10.5px] text-zinc-500 leading-normal">
                      {active && card.key === "communication" && latestEvaluation?.feedback
                        ? <><span className="font-semibold text-zinc-700">Feedback: </span>{latestEvaluation.feedback}</>
                        : active && card.key === "overall" && latestEvaluation
                          ? <>Depth: {Math.round(latestEvaluation.depth ?? 0)}% · Relevance: {Math.round(latestEvaluation.relevance ?? 0)}%</>
                          : card.desc
                      }
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Violations panel */}
          <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-sm flex items-center justify-between shrink-0">
            <div>
              <p className="text-[10px] uppercase font-bold text-zinc-400 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> Proctor Warnings
              </p>
              <p className="text-[10px] text-zinc-400 mt-0.5">{violations} of 3 used</p>
            </div>
            <div className="flex gap-2">
              {[0, 1, 2].map(i => (
                <div key={i} className={`h-3.5 w-3.5 rounded-full border transition-all ${violations > i ? "bg-red-500 border-red-400 shadow-[0_0_8px_rgba(239,68,68,0.5)]" : "bg-zinc-100 border-zinc-300"}`} />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <footer className="h-[72px] bg-white border-t border-zinc-200 px-6 flex items-center justify-between z-10 shrink-0 shadow-sm">
        <button
          onClick={toggleMic}
          className={`px-4 py-2.5 rounded-xl flex items-center gap-2 border text-xs font-bold transition-all ${isMicOn ? "bg-zinc-100 border-zinc-200 text-zinc-600 hover:bg-zinc-200" : "bg-red-50 text-red-500 border-red-200 hover:bg-red-100"}`}
        >
          {isMicOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          {isMicOn ? "Mute Mic" : "Unmute Mic"}
        </button>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1">
            {questions.map((_, i) => (
              <div key={i} className={`h-2 w-2 rounded-full transition-all ${i < currentIndex ? "bg-emerald-400" : i === currentIndex ? "bg-blue-500 scale-125" : "bg-zinc-300"}`} />
            ))}
          </div>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || !!latestEvaluation}
            className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-6 py-2.5 rounded-xl font-bold hover:opacity-95 flex items-center gap-2 text-xs shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Evaluating...</>
              : <>{isIntroSection ? "Continue →" : "Submit Answer"} <Send className="w-3.5 h-3.5" /></>
            }
          </button>
        </div>
      </footer>

      {/* Tab switch overlay */}
      {tabSwitchBlocked && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/95 backdrop-blur-xl p-4">
          <div className="bg-white border border-red-100 rounded-3xl max-w-sm w-full p-8 shadow-2xl text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-red-500 via-orange-400 to-red-500" />
            <div className="w-20 h-20 mx-auto mb-5 rounded-full bg-red-50 border-2 border-red-200 flex items-center justify-center">
              <AlertTriangle className="w-9 h-9 text-red-500 animate-pulse" />
            </div>
            <span className="inline-block text-[10px] font-bold uppercase tracking-widest px-3 py-1 bg-red-50 border border-red-200 text-red-500 rounded-full mb-3">Tab Switch Detected</span>
            <h2 className="text-xl font-extrabold text-zinc-800 mb-2">Leaving the tab is not allowed</h2>
            <p className="text-zinc-500 text-xs leading-relaxed mb-6">Switching tabs or applications is strictly prohibited during an active interview session.</p>
            <button onClick={() => setTabSwitchBlocked(false)} className="w-full py-3 bg-zinc-900 hover:bg-zinc-700 text-white rounded-2xl font-bold text-sm shadow-lg">
              Return to Interview →
            </button>
          </div>
        </div>
      )}

      {/* Warning modal */}
      {activeWarning?.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white border border-red-200 rounded-3xl max-w-md w-full p-8 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-500 via-amber-500 to-red-500" />
            <div className="flex items-start gap-4 mb-5">
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-500 animate-pulse">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <div className="text-left">
                <span className="text-[10px] font-bold uppercase tracking-widest text-red-500 px-2 py-0.5 bg-red-50 border border-red-200 rounded-full">
                  {getViolationDetails(activeWarning.reason, adminAlertMessage).severity}
                </span>
                <h2 className="text-lg font-extrabold text-zinc-800 mt-2">
                  {getViolationDetails(activeWarning.reason, adminAlertMessage).title}
                </h2>
              </div>
            </div>
            <p className="text-zinc-600 text-xs leading-relaxed mb-5 text-left">
              {getViolationDetails(activeWarning.reason, adminAlertMessage).desc}
            </p>
            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 mb-6">
              <p className="text-[10px] font-bold text-zinc-500 uppercase mb-2">Violation Count</p>
              <div className="flex items-center gap-2">
                {[0, 1, 2].map(i => (
                  <div key={i} className={`h-2 w-10 rounded transition-all ${activeWarning.count > i ? "bg-red-500" : "bg-zinc-200"}`} />
                ))}
                <span className="ml-auto text-xs font-bold text-red-500">{activeWarning.count} / 3</span>
              </div>
            </div>
            <button
              onClick={() => setActiveWarning({ ...activeWarning, show: false })}
              disabled={modalCountdown > 0}
              className={`w-full py-3 rounded-2xl font-bold flex items-center justify-center text-xs uppercase ${modalCountdown > 0 ? "bg-zinc-100 border border-zinc-200 text-zinc-400 cursor-not-allowed" : "bg-zinc-800 text-white hover:bg-zinc-700 shadow"}`}
            >
              {modalCountdown > 0 ? `Acknowledge (${modalCountdown}s)` : "I Understand — Resume Interview"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}