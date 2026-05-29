"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/services/api";
import {
  ChevronDown,
  AlertTriangle,
  CheckCircle2,
  BarChart3,
  Activity,
  MessageSquare,
  Shield,
  Home,
  RefreshCw,
  Terminal,
  ClipboardList,
  Brain,
  Calculator
} from "lucide-react";

const SECTION_ICONS: Record<string, any> = {
  "Coding": Terminal,
  "Conceptual": ClipboardList,
  "Aptitude": Calculator,
  "Reasoning": Brain,
  "System Design": Brain,
};

const getScoreColor = (score: number) => {
  if (score >= 80) return { text: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200", ring: "ring-emerald-500/20" };
  if (score >= 60) return { text: "text-amber-600", bg: "bg-amber-50", border: "border-amber-200", ring: "ring-amber-500/20" };
  return { text: "text-red-500", bg: "bg-red-50", border: "border-red-200", ring: "ring-red-500/20" };
};

export default function Results() {
  const params = useParams();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [openQ, setOpenQ] = useState<number | null>(0);

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const resultsRes = await api.get(`/interview/${params.id}/results`);
        if (resultsRes.status === "failed") {
          setData({
            overall_score: 0,
            technical_score: 0,
            communication_score: 0,
            depth_score: 0,
            ai_feedback: "⚠️ ASSESSMENT VOIDED: This interview was automatically terminated and voided due to multiple proctoring violations.",
            violations: resultsRes.violations,
            questions: resultsRes.questions?.map((q: any) => ({ ...q, score: 0, feedback: "Voided due to termination." })) || [],
            candidate: resultsRes.candidate
          });
        } else {
          setData({
            overall_score: resultsRes.overall_score || 0,
            technical_score: resultsRes.technical_score || 0,
            communication_score: resultsRes.communication_score || 0,
            depth_score: resultsRes.depth_score || 0,
            ai_feedback: resultsRes.ai_feedback || "The candidate completed the interview.",
            violations: resultsRes.violations,
            questions: resultsRes.questions || [],
            candidate: resultsRes.candidate
          });
        }
      } catch (e) {
        console.error("Failed to fetch results:", e);
        setData({
          overall_score: 0, technical_score: 0, communication_score: 0, depth_score: 0,
          ai_feedback: "⚠️ ERROR: Could not retrieve interview data. The session may have expired.",
          violations: 0, questions: []
        });
      } finally {
        setLoading(false);
      }
    };
    fetchResults();
  }, [params.id]);

  if (loading) return (
    <div className="min-h-screen bg-[#FAF9F5] flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="w-12 h-12 border-3 border-zinc-200 border-t-blue-500 rounded-full animate-spin mx-auto" />
        <p className="text-zinc-500 text-sm font-semibold">Loading your results...</p>
      </div>
    </div>
  );

  if (!data) return (
    <div className="min-h-screen bg-[#FAF9F5] flex items-center justify-center">
      <p className="text-zinc-500">No data found.</p>
    </div>
  );

  const overallColors = getScoreColor(data.overall_score);

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#1e1e1e] p-6 md:p-10 relative overflow-hidden">

      {/* Background glows */}
      <div className="absolute top-0 right-0 w-[700px] h-[700px] bg-[radial-gradient(circle_at_70%_10%,rgba(90,213,236,0.1)_0%,transparent_70%)] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-[radial-gradient(circle_at_30%_90%,rgba(184,87,246,0.08)_0%,transparent_70%)] pointer-events-none" />

      <div className="max-w-4xl mx-auto space-y-8 relative z-10">

        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <svg width="28" height="28" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M50 15 L85 35 L85 75 L50 95 L15 75 L15 35 Z" stroke="#0B2545" strokeWidth="8" fill="none" strokeLinejoin="round"/>
              <path d="M50 15 L50 55 L15 35" stroke="#0B2545" strokeWidth="8" fill="none" strokeLinejoin="round"/>
              <path d="M50 55 L85 35" stroke="#0B2545" strokeWidth="8" fill="none" strokeLinejoin="round"/>
              <path d="M50 55 L50 95" stroke="#0B2545" strokeWidth="8" fill="none" strokeLinejoin="round"/>
              <path d="M15 35 L50 15 L85 35 L50 55 Z" fill="#29B6F6"/>
              <path d="M15 35 L50 55 L50 95 L15 75 Z" fill="#1565C0"/>
            </svg>
            <span className="text-sm font-extrabold text-[#0B2545] tracking-tight ml-2" style={{ fontFamily: 'sans-serif' }}>qubitedge</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-zinc-800 tracking-tight">Interview Assessment</h1>
            {data.candidate && (
              <p className="text-zinc-500 text-sm mt-1">
                {data.candidate.name} · <span className="text-zinc-400">{data.candidate.target_role}</span>
              </p>
            )}
          </div>
          <button
            onClick={() => router.push("/")}
            className="flex items-center gap-2 text-xs font-bold text-zinc-600 bg-white border border-zinc-200 px-4 py-2.5 rounded-xl hover:bg-zinc-50 transition-all shadow-sm"
          >
            <Home className="w-4 h-4" /> Home
          </button>
        </div>

        {/* Score Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">

          {/* Overall Score - Large card */}
          <div className={`md:col-span-2 bg-white border ${overallColors.border} rounded-3xl p-7 flex flex-col items-center justify-center text-center shadow-sm ring-2 ${overallColors.ring}`}>
            <div className={`text-5xl font-extrabold mb-1 ${overallColors.text}`}>{data.overall_score}</div>
            <div className="text-xs text-zinc-400 uppercase tracking-wider font-bold">Overall Score</div>
            <div className={`mt-3 px-3 py-1 text-[10px] font-bold rounded-full ${overallColors.bg} ${overallColors.text} border ${overallColors.border}`}>
              {data.overall_score >= 80 ? "Excellent" : data.overall_score >= 60 ? "Good" : "Needs Improvement"}
            </div>
          </div>

          {/* Metric cards */}
          {[
            { label: "Technical", value: data.technical_score, icon: BarChart3 },
            { label: "Communication", value: data.communication_score, icon: Activity },
            { label: "Depth", value: data.depth_score, icon: MessageSquare },
            { label: "Violations", value: data.violations, icon: Shield, isViolation: true },
          ].map((metric) => {
            const colors = metric.isViolation
              ? (metric.value > 0 ? { text: "text-red-500", bg: "bg-red-50", border: "border-red-200" } : { text: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200" })
              : getScoreColor(metric.value);
            const Icon = metric.icon;
            return (
              <div key={metric.label} className={`bg-white border ${colors.border} rounded-2xl p-4 flex flex-col justify-between shadow-sm`}>
                <div className={`p-2 rounded-xl ${colors.bg} w-fit mb-3`}>
                  <Icon className={`w-4 h-4 ${colors.text}`} />
                </div>
                <div>
                  <div className={`text-2xl font-extrabold ${colors.text}`}>{metric.value}</div>
                  <div className="text-[10px] text-zinc-400 uppercase tracking-wider font-bold mt-0.5">{metric.label}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* AI Feedback */}
        <div className="bg-white border border-zinc-200 rounded-3xl p-7 shadow-sm">
          <h2 className="text-base font-bold text-zinc-800 mb-4 flex items-center gap-2">
            <div className="p-1.5 bg-blue-50 rounded-lg border border-blue-200">
              <Activity className="w-4 h-4 text-blue-500" />
            </div>
            AI Assessment Summary
          </h2>
          <div className="text-zinc-600 text-sm leading-relaxed whitespace-pre-wrap">{data.ai_feedback}</div>
        </div>

        {/* Question Breakdown */}
        {data.questions.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-base font-bold text-zinc-800 flex items-center gap-2">
              <div className="p-1.5 bg-purple-50 rounded-lg border border-purple-200">
                <ClipboardList className="w-4 h-4 text-purple-500" />
              </div>
              Detailed Breakdown
            </h2>
            {data.questions.map((q: any, i: number) => {
              const qColors = getScoreColor(q.score);
              return (
                <div key={i} className={`bg-white border ${openQ === i ? 'border-zinc-300 shadow-md' : 'border-zinc-200 shadow-sm'} rounded-2xl overflow-hidden transition-all duration-200`}>
                  <button
                    className="w-full p-4 flex justify-between items-center text-left hover:bg-zinc-50 transition-colors"
                    onClick={() => setOpenQ(openQ === i ? null : i)}
                  >
                    <div className="flex items-center gap-3 pr-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm border flex-shrink-0 ${qColors.bg} ${qColors.text} ${qColors.border}`}>
                        {q.score}
                      </div>
                      <span className="text-sm font-semibold text-zinc-700 leading-snug line-clamp-2">{q.q}</span>
                    </div>
                    <ChevronDown className={`shrink-0 w-4 h-4 text-zinc-400 transition-transform ${openQ === i ? 'rotate-180' : ''}`} />
                  </button>

                  {openQ === i && (
                    <div className="px-5 pb-5 border-t border-zinc-100 pt-4 space-y-4">
                      <div>
                        <h4 className="text-[10px] uppercase tracking-wider font-bold text-zinc-400 mb-1.5">Your Answer</h4>
                        <p className="text-zinc-600 text-xs leading-relaxed bg-zinc-50 border border-zinc-200 rounded-xl p-3 whitespace-pre-wrap font-mono">{q.a}</p>
                      </div>
                      <div>
                        <h4 className="text-[10px] uppercase tracking-wider font-bold text-zinc-400 mb-1.5">AI Feedback</h4>
                        <p className="text-zinc-600 text-sm leading-relaxed">{q.feedback}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Footer */}
        <div className="text-center text-xs text-zinc-400 pt-4 pb-2">
          <div className="text-center text-xs text-zinc-400 pt-4 pb-2">Generated by Qubitedge AI &nbsp;·&nbsp; {new Date().toLocaleDateString()}</div>
        </div>
      </div>
    </div>
  );
}
