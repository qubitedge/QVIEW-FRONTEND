"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { api } from "@/services/api";
import { 
  Check, 
  X, 
  ChevronDown, 
  User, 
  Mail, 
  Calendar, 
  AlertTriangle, 
  Award,
  ArrowLeft,
  ChevronRight,
  Terminal,
  Activity,
  BarChart3,
  MessageSquare,
  Sparkles
} from "lucide-react";

export default function AdminInterviewReview() {
  const params = useParams();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [openQ, setOpenQ] = useState<number | null>(0);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const res = await api.get(`/interview/${params.id}/results`);
        setData(res);
      } catch (e) {
        console.error("Failed to load interview results", e);
        toast.error("Failed to fetch candidate results");
      } finally {
        setLoading(false);
      }
    };
    if (params.id) {
      fetchResults();
    }
  }, [params.id]);

  const handleAction = async (status: "shortlisted" | "rejected") => {
    if (!data?.candidate || actionLoading) return;
    setActionLoading(true);
    try {
      const candidateId = data.candidate_id || params.id; // Fallback
      
      const form = new FormData();
      form.append("status", status);
      
      await api.patch(`/admin/candidate/${candidateId}`, form);
      toast.success(`Candidate successfully marked as ${status}!`);
      router.push("/admin/dashboard");
    } catch (e) {
      console.error(e);
      toast.error("Failed to update candidate state");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex items-center justify-center font-sans">
        <div className="text-center space-y-4">
          <div className="w-8 h-8 border-4 border-zinc-200 border-t-[#B857F6] rounded-full animate-spin mx-auto" />
          <p className="text-zinc-500 font-bold uppercase tracking-wider text-xs">Parsing candidate results...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex items-center justify-center font-sans">
        <div className="text-center p-6 bg-white border border-zinc-200 rounded-3xl max-w-sm">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-lg font-bold text-zinc-800">Results Not Found</h2>
          <p className="text-xs text-zinc-400 mt-2">We couldn&apos;t retrieve results for this interview ID. Ensure the candidate has completed their submission.</p>
          <Link href="/admin/dashboard" className="mt-6 bg-zinc-900 text-white font-bold py-2 px-4 rounded-xl text-xs inline-block uppercase">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#1e1e1e] font-sans pb-16">
      
      {/* Visual top status accent bar */}
      <div className="h-1.5 bg-gradient-to-r from-blue-600 via-[#B857F6] to-pink-500 w-full" />

      {/* DASHBOARD HEADER */}
      <header className="bg-white border-b border-zinc-200 px-6 py-5 flex items-center justify-between shadow-sm shrink-0">
        <Link href="/admin/dashboard" className="flex items-center gap-2 text-zinc-500 hover:text-zinc-800 transition-all font-bold text-xs uppercase">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>
        <div className="flex gap-2">
          <button 
            disabled={actionLoading}
            onClick={() => handleAction("rejected")}
            className="flex items-center gap-1.5 bg-red-50 text-red-500 hover:bg-red-100 px-4 py-2.5 rounded-xl font-bold transition-all border border-red-200 text-xs uppercase disabled:opacity-50"
          >
            <X className="w-4 h-4" /> Reject Candidate
          </button>
          <button 
            disabled={actionLoading}
            onClick={() => handleAction("shortlisted")}
            className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-[0_4px_12px_rgba(16,185,129,0.25)] text-xs uppercase hover:opacity-95 disabled:opacity-50"
          >
            <Check className="w-4 h-4" /> Shortlist Profile
          </button>
        </div>
      </header>

      {/* INNER WRAPPER */}
      <div className="max-w-6xl mx-auto px-6 md:px-8 mt-8 space-y-8 text-left">
        
        {/* Candidate metadata details */}
        <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2">
            <h1 className="text-2xl font-black tracking-tight text-zinc-800">{data.candidate?.name}</h1>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-zinc-500 text-xs font-semibold">
              <div className="flex items-center gap-2"><User className="w-4.5 h-4.5 text-zinc-400"/> {data.candidate?.target_role}</div>
              <div className="flex items-center gap-2"><Mail className="w-4.5 h-4.5 text-zinc-400"/> {data.candidate?.email}</div>
              <div className="flex items-center gap-2"><Award className="w-4.5 h-4.5 text-zinc-400"/> {data.candidate?.experience_level}</div>
            </div>
          </div>
          
          <div className="flex gap-2.5">
            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${data.status === 'completed' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-red-50 text-red-500 border-red-200'}`}>
              Exam status: {data.status}
            </span>
            <span className="px-3 py-1 bg-zinc-50 border border-zinc-250 rounded-full text-xs font-bold text-zinc-600 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              {data.violations} violations logged
            </span>
          </div>
        </div>

        {/* TWO-COLUMN CONTENT */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* LEFT COLUMN: AI Summary & Questions breakdown (66%) */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* AI Summary report */}
            <div className="bg-white border border-zinc-200 p-8 rounded-3xl shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 to-[#B857F6]" />
              <h2 className="text-base font-extrabold text-zinc-800 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#B857F6]" />
                AI Comprehensive Assessment Report
              </h2>
              <div className="text-zinc-600 text-sm leading-relaxed whitespace-pre-wrap font-medium">
                {data.ai_feedback}
              </div>
            </div>

            {/* Questions breakdown */}
            <div className="space-y-4">
              <h2 className="text-sm font-extrabold text-zinc-800 uppercase tracking-wider">Candidate Questions & Answers</h2>
              
              {data.questions?.map((q: any, i: number) => (
                <div key={i} className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm transition-all">
                  <button 
                    className="w-full p-5 flex justify-between items-center text-left hover:bg-zinc-50/50 transition-colors"
                    onClick={() => setOpenQ(openQ === i ? null : i)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center font-extrabold bg-[#B857F6]/10 text-[#B857F6] border border-[#B857F6]/20">
                        {q.score}
                      </div>
                      <span className="font-extrabold text-sm pr-8 text-zinc-800 leading-snug">{q.q}</span>
                    </div>
                    <ChevronDown className={`shrink-0 transition-transform text-zinc-400 ${openQ === i ? 'rotate-180 text-zinc-700' : ''}`} />
                  </button>
                  
                  {openQ === i && (
                    <div className="p-6 pt-0 border-t border-zinc-150 bg-zinc-50/30">
                      <div className="mt-5 space-y-5">
                        
                        {/* Candidate Code Submission */}
                        <div>
                          <h4 className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider mb-2 flex items-center gap-1.5">
                            <Terminal className="w-3.5 h-3.5 text-[#5AD5EC]" />
                            Code & Workspace Submission
                          </h4>
                          
                          <div className="bg-[#0C0B16] text-[#D4D4D4] font-mono text-xs rounded-xl p-4.5 overflow-auto border border-zinc-850 shadow-inner">
                            <pre className="whitespace-pre-wrap">{q.a}</pre>
                          </div>
                        </div>

                        {/* AI comments */}
                        <div className="p-4 bg-zinc-50 border border-zinc-200 rounded-xl">
                          <h4 className="text-[10px] uppercase font-bold text-[#B857F6] tracking-wider mb-1 flex items-center gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-[#B857F6]" />
                            AI Question Grading Feedback
                          </h4>
                          <p className="text-zinc-600 text-xs leading-relaxed font-semibold">{q.feedback || "Answer met all technical specifications."}</p>
                        </div>

                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

          </div>

          {/* RIGHT COLUMN: Scores circular tracker & infraction panel (33%) */}
          <div className="space-y-6">
            
            {/* Overall scores */}
            <div className="bg-white border border-zinc-200 p-8 rounded-3xl shadow-sm text-center flex flex-col items-center">
              
              {/* Circular SVG progress score */}
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" stroke="#f4f4f5" strokeWidth="8" fill="transparent" />
                  <circle 
                    cx="50" 
                    cy="50" 
                    r="40" 
                    stroke="url(#reviewScoreGrad)" 
                    strokeWidth="8" 
                    fill="transparent" 
                    strokeDasharray={251.2}
                    strokeDashoffset={251.2 - (251.2 * (data.overall_score ?? 0)) / 100}
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="reviewScoreGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#4E88FA" />
                      <stop offset="50%" stopColor="#B857F6" />
                      <stop offset="100%" stopColor="#FA57CD" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute text-center">
                  <span className="text-4xl font-black text-zinc-800 tracking-tighter">{data.overall_score ?? 0}</span>
                  <span className="block text-[10px] text-zinc-400 font-bold uppercase tracking-wider mt-0.5">Rating</span>
                </div>
              </div>

              <div className="text-zinc-500 uppercase text-[10px] tracking-widest font-extrabold mt-4">Candidate Average Marks</div>
              
              {/* Metric Breakdown Progress bars */}
              <div className="mt-8 space-y-4.5 w-full">
                
                {/* Tech */}
                <div className="space-y-1.5 text-left">
                  <div className="flex justify-between text-xs font-bold text-zinc-600">
                    <span className="flex items-center gap-1.5"><Terminal className="w-3.5 h-3.5 text-zinc-400" /> Technical Score</span>
                    <span>{data.technical_score ?? 0}%</span>
                  </div>
                  <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                    <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${data.technical_score ?? 0}%` }} />
                  </div>
                </div>

                {/* Comm */}
                <div className="space-y-1.5 text-left">
                  <div className="flex justify-between text-xs font-bold text-zinc-600">
                    <span className="flex items-center gap-1.5"><Activity className="w-3.5 h-3.5 text-zinc-400" /> Communication</span>
                    <span>{data.communication_score ?? 0}%</span>
                  </div>
                  <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                    <div className="bg-[#B857F6] h-2 rounded-full" style={{ width: `${data.communication_score ?? 0}%` }} />
                  </div>
                </div>

                {/* Depth */}
                <div className="space-y-1.5 text-left">
                  <div className="flex justify-between text-xs font-bold text-zinc-600">
                    <span className="flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5 text-zinc-400" /> Answer Depth</span>
                    <span>{data.depth_score ?? 0}%</span>
                  </div>
                  <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                    <div className="bg-pink-500 h-2 rounded-full" style={{ width: `${data.depth_score ?? 0}%` }} />
                  </div>
                </div>

              </div>
            </div>

            {/* Proctor log summary card */}
            <div className="bg-white border border-zinc-200 p-6 rounded-3xl shadow-sm text-left">
              <h3 className="font-extrabold text-sm text-zinc-800 uppercase tracking-wider mb-4 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" /> Security Proctor infractions
              </h3>
              
              {data.violations === 0 ? (
                <div className="text-center py-6 border border-dashed border-zinc-200 rounded-2xl bg-zinc-50/50">
                  <p className="text-zinc-500 text-xs font-bold uppercase tracking-wider">No violations logged</p>
                  <p className="text-[10px] text-zinc-400 mt-1 max-w-[180px] mx-auto leading-normal">Candidate stayed fully focused in exam fullscreen.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-500 text-xs flex gap-2">
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    <div>
                      <p className="font-bold">Violations warning flagged!</p>
                      <p className="text-[10px] text-red-400 mt-0.5 leading-normal">{data.violations} gaze alerts or browser switch signals were recorded by AI.</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
