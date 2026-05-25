"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Sparkles } from "lucide-react";

export default function Complete() {
  const router = useRouter();

  useEffect(() => {
    const interviewId = localStorage.getItem("last_interview_id");
    const fallbackId = localStorage.getItem("candidate_id") || "mock";
    const redirectId = interviewId || fallbackId;
    const timer = setTimeout(() => {
      router.push(`/results/${redirectId}`);
    }, 3500);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#1e1e1e] flex items-center justify-center p-6 relative overflow-hidden">

      {/* Background glows */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[radial-gradient(circle_at_70%_20%,rgba(90,213,236,0.12)_0%,transparent_70%)] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-[radial-gradient(circle_at_30%_80%,rgba(184,87,246,0.10)_0%,transparent_70%)] pointer-events-none" />

      <div className="max-w-md w-full text-center space-y-6 relative z-10">

        {/* Success icon */}
        <div className="relative w-28 h-28 mx-auto">
          <div className="absolute inset-0 bg-emerald-400/20 rounded-full animate-ping" />
          <div className="absolute inset-3 bg-emerald-100 rounded-full" />
          <CheckCircle2 className="w-28 h-28 text-emerald-500 relative z-10" />
        </div>

        {/* Content card */}
        <div className="bg-white border border-zinc-200 rounded-3xl p-10 shadow-sm space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 border border-emerald-200 rounded-full text-[10px] font-bold uppercase tracking-widest text-emerald-600">
            <Sparkles className="w-3.5 h-3.5" />
            Session Complete
          </div>

          <h1 className="text-3xl font-extrabold text-zinc-800 tracking-tight">Interview Complete!</h1>
          <p className="text-zinc-500 text-sm leading-relaxed">
            Great job! Your responses have been recorded and are now being analyzed by our AI evaluation engine.
          </p>

          <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 uppercase tracking-wide">
              <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
              Generating comprehensive AI report...
            </div>
            <div className="h-1.5 bg-zinc-200 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 rounded-full animate-pulse w-2/3" />
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 text-zinc-500 text-xs">
            <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />
            Redirecting to your results...
          </div>
        </div>

        {/* Logo */}
        <div className="flex items-center justify-center gap-2 opacity-50">
          <svg className="w-5 h-5" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M16 2L6 8v16l10 6 10-6V8L16 2z" stroke="url(#cG)" strokeWidth="2.5" strokeLinejoin="round" />
            <rect x="14" y="14" width="4" height="10" rx="1.5" fill="url(#cG)" />
            <circle cx="16" cy="9.5" r="2.5" fill="#B857F6" />
            <defs>
              <linearGradient id="cG" x1="6" y1="2" x2="26" y2="30" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#4E88FA" />
                <stop offset="100%" stopColor="#B857F6" />
              </linearGradient>
            </defs>
          </svg>
          <span className="text-xs font-black uppercase tracking-wider text-zinc-600">Interview Pro</span>
        </div>
      </div>
    </div>
  );
}
