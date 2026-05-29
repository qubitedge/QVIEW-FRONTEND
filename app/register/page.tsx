"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { api } from "@/services/api";
import { 
  Upload, 
  Loader2, 
  ArrowRight, 
  User, 
  Mail, 
  Lock, 
  Briefcase, 
  Award, 
  CheckCircle2, 
  Terminal, 
  Activity, 
  BarChart3, 
  MessageSquare,
  Sparkles
} from "lucide-react";

const TECHNOLOGIES = [
  "Python", "C", "C++", "Java", "JavaScript", "TypeScript",
  "React", "Angular", "Vue.js", "Next.js", "Node.js", "Express.js",
  "HTML & CSS", "SQL", "PostgreSQL", "MongoDB", "Redis",
  "AWS", "Google Cloud", "Azure",
  "Docker", "Kubernetes", "CI/CD", "Git & GitHub",
  "System Design", "Data Structures & Algorithms",
  "Computer Science Fundamentals", "Operating Systems", "Networking",
  "Artificial Intelligence (AI)", "Machine Learning (ML)", "Cybersecurity"
];

export default function Register() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ 
    name: "", 
    email: "", 
    password: "",
    target_role: "Software Engineer",
    experience_level: "Junior (0-2 years)",
    topics: ["Python"]
  });
  
  const [inputType, setInputType] = useState<"topics" | "resume">("topics");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [agreed, setAgreed] = useState(false);

  const toggleTopic = (tech: string) => {
    setFormData(prev => {
      const current = prev.topics;
      if (current.includes(tech)) {
        if (current.length === 1) {
          toast.error("Please select at least one topic");
          return prev;
        }
        return { ...prev, topics: current.filter(t => t !== tech) };
      } else {
        return { ...prev, topics: [...current, tech] };
      }
    });
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) {
      toast.error("You must agree to the Terms of Service");
      return;
    }

    try {
      setLoading(true);
      toast.info("Registering account...");
      
      const regRes = await api.post("/auth/register", formData);
      const candidateId = regRes.id;
      
      let resumeText = "";
      if (inputType === "resume" && resumeFile) {
        toast.info("Uploading and parsing resume...");
        const fd = new FormData();
        fd.append("file", resumeFile);
        fd.append("candidate_id", candidateId);
        try {
          const uploadRes = await api.post("/resume/upload", fd);
          resumeText = uploadRes.extracted_text;
        } catch (e) {
          console.warn("Resume upload failed", e);
          toast.warning("Could not parse resume, falling back to topic only.");
        }
      } else if (inputType === "resume" && !resumeFile) {
        toast.error("Please upload a resume first");
        setLoading(false);
        return;
      }
      
      const questionProfile = {
        topic: inputType === "topics" ? formData.topics.join(", ") : "Custom Resume Profile",
        target_role: formData.target_role,
        experience_level: formData.experience_level,
        candidate_name: formData.name,
        resume_text: resumeText
      };
      localStorage.setItem("candidate_id", candidateId);
      localStorage.setItem("question_profile", JSON.stringify(questionProfile));
      
      toast.success("Registration complete! Get ready for your interview.");
      router.push("/interview/prepare");

    } catch (error: any) {
      toast.error(error.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#1e1e1e] font-sans flex flex-col lg:flex-row selection:bg-[#5AD5EC]/20 relative overflow-hidden">
      
      {/* Pastel Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-[radial-gradient(circle_at_center,rgba(90,213,236,0.15)_0%,transparent_70%)] pointer-events-none z-0"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-[radial-gradient(circle_at_center,rgba(184,87,246,0.15)_0%,transparent_70%)] pointer-events-none z-0"></div>

      {/* Floating spheres in background */}
      <div className="absolute top-24 left-[45%] w-16 h-16 rounded-full bg-gradient-to-br from-white/80 via-cyan-100/30 to-blue-200/20 shadow-[inset_-4px_-4px_12px_rgba(90,213,236,0.1),4px_6px_12px_rgba(0,0,0,0.03)] backdrop-blur-[2px] pointer-events-none z-0 animate-float-3"></div>
      <div className="absolute bottom-24 left-12 w-28 h-28 rounded-full bg-gradient-to-br from-white/70 via-pink-100/20 to-purple-200/10 shadow-[inset_-8px_-8px_20px_rgba(250,87,205,0.08),6px_8px_20px_rgba(0,0,0,0.04)] backdrop-blur-[3px] pointer-events-none z-0 animate-float-1"></div>

      {/* LEFT PANEL: Form & Branding */}
      <div className="w-full lg:w-[45%] flex flex-col justify-between p-6 md:p-12 min-h-screen z-10 relative">
        
        {/* Logo */}
        <div className="w-full flex justify-between items-center mb-8">
          <Link href="/" className="flex items-center gap-2.5 group">
          	<div className="flex flex-col items-start gap-0.5 group">
	  <span className="text-[10px] font-black tracking-widest uppercase text-zinc-400">
	    Interview Pro
	  </span>
	  <div className="flex items-center">
	    <svg width="28" height="28" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
	      <path d="M50 15 L85 35 L85 75 L50 95 L15 75 L15 35 Z" stroke="#0B2545" strokeWidth="8" fill="none" strokeLinejoin="round"/>
	      <path d="M50 15 L50 55 L15 35" stroke="#0B2545" strokeWidth="8" fill="none" strokeLinejoin="round"/>
	      <path d="M50 55 L85 35" stroke="#0B2545" strokeWidth="8" fill="none" strokeLinejoin="round"/>
	      <path d="M50 55 L50 95" stroke="#0B2545" strokeWidth="8" fill="none" strokeLinejoin="round"/>
	      <path d="M15 35 L50 15 L85 35 L50 55 Z" fill="#29B6F6"/>
	      <path d="M15 35 L50 55 L50 95 L15 75 Z" fill="#1565C0"/>
	    </svg>
	    <span className="text-xl font-extrabold text-[#0B2545] tracking-tight ml-2" style={{ fontFamily: 'sans-serif' }}>qubitedge</span>
	  </div>
	</div>          </Link>
        </div>


        {/* Center Card form */}
        <div className="w-full max-w-md mx-auto my-auto py-4">
          <div className="bg-white/70 border border-zinc-200/60 p-8 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.02)] backdrop-blur-md relative overflow-hidden">
            <div className="text-left mb-6">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1a1a1a] tracking-tight mb-1.5">Join Interview Pro</h1>
              <p className="text-zinc-500 text-sm">Fill in your details to start your fair interview journey.</p>
            </div>
            
            <form onSubmit={handleRegister} className="space-y-4">

              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Full Name</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input 
                    type="text" 
                    required 
                    placeholder="John Doe"
                    className="w-full bg-white border border-zinc-200/80 rounded-2xl pl-11 pr-4 py-3 text-[14px] text-[#1e1e1e] placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#5AD5EC]/30 focus:border-[#5AD5EC] transition-all shadow-sm"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Email Address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input 
                    type="email" 
                    required 
                    placeholder="join@example.com"
                    className="w-full bg-white border border-zinc-200/80 rounded-2xl pl-11 pr-4 py-3 text-[14px] text-[#1e1e1e] placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#5AD5EC]/30 focus:border-[#5AD5EC] transition-all shadow-sm"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input 
                    type="password" 
                    required 
                    placeholder="••••••••"
                    className="w-full bg-white border border-zinc-200/80 rounded-2xl pl-11 pr-4 py-3 text-[14px] text-[#1e1e1e] placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#5AD5EC]/30 focus:border-[#5AD5EC] transition-all shadow-sm"
                    value={formData.password}
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Target Role</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                      <Briefcase className="w-4 h-4" />
                    </div>
                    <select
                      className="w-full bg-white border border-zinc-200/80 rounded-2xl pl-11 pr-3 py-3 text-[13px] text-[#1e1e1e] focus:outline-none focus:ring-2 focus:ring-[#5AD5EC]/30 focus:border-[#5AD5EC] transition-all appearance-none cursor-pointer shadow-sm"
                      value={formData.target_role}
                      onChange={(e) => setFormData({...formData, target_role: e.target.value})}
                    >
                      <option value="Software Engineer">Software Eng.</option>
                      <option value="Frontend Engineer">Frontend Eng.</option>
                      <option value="Backend Engineer">Backend Eng.</option>
                      <option value="Product Manager">Product Mgr.</option>
                      <option value="Data Scientist">Data Scientist</option>
                      <option value="Product Designer">Designer</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Experience</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                      <Award className="w-4 h-4" />
                    </div>
                    <select
                      className="w-full bg-white border border-zinc-200/80 rounded-2xl pl-11 pr-3 py-3 text-[13px] text-[#1e1e1e] focus:outline-none focus:ring-2 focus:ring-[#5AD5EC]/30 focus:border-[#5AD5EC] transition-all appearance-none cursor-pointer shadow-sm"
                      value={formData.experience_level}
                      onChange={(e) => setFormData({...formData, experience_level: e.target.value})}
                    >
                      <option value="Junior (0-2 years)">Junior (0-2y)</option>
                      <option value="Mid (2-5 years)">Mid (2-5y)</option>
                      <option value="Senior (5+ years)">Senior (5y+)</option>
                    </select>
                  </div>
                </div>
              </div>
              
              <div className="mb-4">
                <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">Interview Base</label>
                <div className="flex bg-zinc-100 rounded-xl p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => setInputType("topics")}
                    className={`flex-1 text-xs font-semibold py-2 rounded-lg transition-all ${
                      inputType === "topics" 
                        ? 'bg-white text-blue-600 shadow-sm' 
                        : 'text-zinc-500 hover:text-zinc-700'
                    }`}
                  >
                    Select Topics
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputType("resume")}
                    className={`flex-1 text-xs font-semibold py-2 rounded-lg transition-all ${
                      inputType === "resume" 
                        ? 'bg-white text-purple-600 shadow-sm' 
                        : 'text-zinc-500 hover:text-zinc-700'
                    }`}
                  >
                    Upload Resume
                  </button>
                </div>
              </div>

              {inputType === "topics" && (
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <Terminal className="w-3.5 h-3.5" />
                    Interview Topics (Select Multiple)
                  </label>
                  <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-3 bg-white/50 border border-zinc-200/80 rounded-2xl shadow-inner scrollbar-thin scrollbar-thumb-zinc-300">
                    {TECHNOLOGIES.map(tech => {
                      const isSelected = formData.topics.includes(tech);
                      return (
                        <button
                          key={tech}
                          type="button"
                          onClick={() => toggleTopic(tech)}
                          className={`px-3 py-1.5 text-[11px] font-bold rounded-full transition-all border ${
                            isSelected 
                              ? 'bg-[#5AD5EC] text-white border-[#5AD5EC] shadow-[0_2px_10px_rgba(90,213,236,0.3)]' 
                              : 'bg-white text-zinc-600 border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50'
                          }`}
                        >
                          {tech}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {inputType === "resume" && (
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Upload Resume (PDF/DOCX)</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                      <Upload className="w-4 h-4" />
                    </div>
                    <input 
                      type="file" 
                      accept=".pdf,.docx"
                      className="w-full bg-white border border-zinc-200/80 rounded-2xl pl-11 pr-4 py-2.5 text-[13px] text-[#1e1e1e] focus:outline-none focus:ring-2 focus:ring-[#5AD5EC]/30 focus:border-[#5AD5EC] transition-all shadow-sm file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-[11px] file:font-semibold file:bg-[#5AD5EC]/10 file:text-[#4E88FA] hover:file:bg-[#5AD5EC]/20 cursor-pointer"
                      onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                    />
                  </div>
                </div>
              )}

              <div className="flex items-start pt-1">
                <input
                  id="agreed"
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-zinc-300 text-blue-600 focus:ring-[#5AD5EC]/40"
                />
                <label htmlFor="agreed" className="ml-2 block text-[11px] text-zinc-500 leading-normal select-none cursor-pointer">
                  I agree to the <span className="font-semibold text-[#4E88FA] hover:underline">Terms of Service</span> and <span className="font-semibold text-[#4E88FA] hover:underline">Privacy Policy</span>.
                </label>
              </div>

              <button 
                type="submit" 
                disabled={loading}
                className="w-full mt-4 bg-gradient-to-r from-[#4E88FA] via-[#B857F6] to-[#FA57CD] text-white font-extrabold py-3.5 rounded-2xl hover:opacity-95 shadow-[0_6px_20px_rgba(184,87,246,0.2)] transition-all flex items-center justify-center gap-2 disabled:opacity-50 hover:scale-[1.01] active:scale-[0.99]"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Complete Registration"}
                {!loading && <ArrowRight className="w-5 h-5" />}
              </button>
            </form>
          </div>
        </div>

        {/* Company logo section */}
        <div className="w-full pt-6 border-t border-zinc-200/50">
          <div className="flex justify-center lg:justify-start">
            <div className="flex items-center">
              <svg width="40" height="40" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M50 15 L85 35 L85 75 L50 95 L15 75 L15 35 Z" stroke="#0B2545" strokeWidth="8" fill="none" strokeLinejoin="round"/>
                <path d="M50 15 L50 55 L15 35" stroke="#0B2545" strokeWidth="8" fill="none" strokeLinejoin="round"/>
                <path d="M50 55 L85 35" stroke="#0B2545" strokeWidth="8" fill="none" strokeLinejoin="round"/>
                <path d="M50 55 L50 95" stroke="#0B2545" strokeWidth="8" fill="none" strokeLinejoin="round"/>
                <path d="M15 35 L50 15 L85 35 L50 55 Z" fill="#29B6F6"/>
                <path d="M15 35 L50 55 L50 95 L15 75 Z" fill="#1565C0"/>
              </svg>
              <span className="text-3xl font-extrabold text-[#0B2545] tracking-tight ml-3" style={{ fontFamily: 'sans-serif' }}>qubitedge</span>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: High fidelity visual preview mockup (Light Theme) */}
      <div className="hidden lg:flex lg:w-[55%] bg-gradient-to-br from-[#F8FAFC] via-[#F1F5F9] to-[#E2E8F0] text-slate-800 p-12 flex-col justify-center items-center relative overflow-hidden min-h-screen">
        
        {/* Colorful floating spheres in light section */}
        <div className="absolute top-[10%] right-[-5%] w-[450px] h-[450px] bg-[radial-gradient(circle_at_center,rgba(167,139,250,0.2)_0%,transparent_70%)] pointer-events-none"></div>
        <div className="absolute bottom-[5%] left-[-5%] w-[450px] h-[450px] bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.15)_0%,transparent_70%)] pointer-events-none"></div>

        {/* Glossy Glassmorphic Sphere */}
        <div className="absolute bottom-12 right-12 w-32 h-32 rounded-full bg-gradient-to-br from-white/80 via-blue-100/50 to-indigo-100/40 shadow-[inset_-6px_-6px_20px_rgba(255,255,255,0.8),6px_8px_20px_rgba(0,0,0,0.05)] backdrop-blur-md pointer-events-none z-10 animate-float-2">
          <div className="absolute top-[15%] left-[20%] w-8 h-4 bg-gradient-to-b from-white/60 to-transparent rounded-full rotate-[-30deg]"></div>
        </div>

        {/* macOS Editor Mockup Window Container */}
        <div className="w-full max-w-xl relative z-10 scale-[0.95] xl:scale-100 transition-all">
          
          {/* Mockup Editor Window */}
          <div className="bg-white/80 border border-slate-200/60 rounded-3xl overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,0.06)] backdrop-blur-xl relative">
            
            {/* macOS window title bar */}
            <div className="bg-slate-50/80 border-b border-slate-200/80 px-5 py-4 flex items-center justify-between">
              <div className="flex gap-2">
                <div className="w-3.5 h-3.5 rounded-full bg-[#FF5F56] border border-[#E0443E]"></div>
                <div className="w-3.5 h-3.5 rounded-full bg-[#FFBD2E] border border-[#DEA123]"></div>
                <div className="w-3.5 h-3.5 rounded-full bg-[#27C93F] border border-[#1AAB29]"></div>
              </div>
              <div className="text-[11px] font-bold text-slate-500 tracking-wide flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-blue-500" />
                find_path.py
              </div>
              <div className="w-10"></div>
            </div>

            {/* Window Content */}
            <div className="p-6 font-mono text-xs md:text-sm leading-relaxed text-slate-700 min-h-[280px]">
              <div className="text-slate-400 mb-1 flex items-center gap-2">
                <span className="text-indigo-500 font-medium"># Real-Time Coding Challenge: "Find the Path"</span>
              </div>
              
              <div className="flex mt-3">
                <div className="text-slate-300 select-none text-right pr-4 border-r border-slate-200 space-y-1.5 w-8 font-medium">
                  {Array.from({ length: 9 }).map((_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>
                
                <div className="pl-4 space-y-1.5 text-slate-700 flex-1">
                  <div>
                    <span className="text-pink-600 font-semibold">def</span> <span className="text-blue-600 font-semibold">find_path</span>(graph, start, end):
                  </div>
                  <div className="text-slate-400 pl-4 italic">
                    """Check if path exists between nodes"""
                  </div>
                  <div className="pl-4">
                    visited = <span className="text-pink-600 font-semibold">set</span>()
                  </div>
                  <div className="pl-4">
                    queue = [start]
                  </div>
                  <div className="pl-4">
                    <span className="text-pink-600 font-semibold">while</span> queue:
                  </div>
                  <div className="pl-8">
                    node = queue.pop(<span className="text-purple-600 font-semibold">0</span>)
                  </div>
                  <div className="pl-8">
                    <span className="text-pink-600 font-semibold">if</span> node == end: <span className="text-pink-600 font-semibold">return True</span>
                  </div>
                  <div className="pl-8">
                    <span className="text-pink-600 font-semibold">if</span> node <span className="text-pink-600 font-semibold">not in</span> visited:
                  </div>
                  <div className="pl-12">
                    visited.add(node)
                  </div>
                </div>
              </div>
            </div>
            
            {/* Visual bottom coding status slider */}
            <div className="bg-slate-50/60 border-t border-slate-200/80 px-6 py-4 flex items-center justify-between text-xs text-slate-500 font-medium">
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                <span>Neutral gaze secure</span>
              </div>
              <div className="flex items-center gap-3">
                <span>Auto-save active</span>
                <div className="w-16 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-gradient-to-r from-blue-400 to-indigo-500 h-1.5 rounded-full" style={{ width: '70%' }}></div>
                </div>
              </div>
            </div>
          </div>

          {/* FLOATING CARD 1: Saved Snippet (Top Right Overlay) */}
          <div className="absolute -top-12 -right-6 w-44 bg-white/90 border border-white p-4 rounded-2xl shadow-[0_15px_35px_rgba(0,0,0,0.05)] backdrop-blur-xl animate-float-1 z-20">
            <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Saved Snippet</span>
            <div className="font-mono text-[11px] text-slate-700 space-y-1">
              <div><span className="text-pink-600 font-semibold">def</span> <span className="text-blue-600 font-semibold">solve</span>():</div>
              <div className="pl-4 text-slate-400 italic">pass</div>
            </div>
          </div>

          {/* FLOATING CARD 2: Behavioral & Speech Analysis */}
          <div className="absolute top-[25%] -right-16 w-[280px] bg-white/90 border border-white p-4 rounded-2xl shadow-[0_20px_40px_rgba(0,0,0,0.06)] backdrop-blur-xl flex items-start gap-4 animate-float-3 z-20 hover:scale-105 transition-transform cursor-pointer">
            <div className="p-2.5 bg-indigo-50 border border-indigo-100 rounded-xl text-indigo-500 shadow-sm">
              <Activity className="w-5 h-5 animate-pulse" />
            </div>
            <div className="text-left">
              <h4 className="text-xs font-extrabold text-slate-800 tracking-wide">Behavioral Analysis</h4>
              <p className="text-[11px] text-slate-500 leading-relaxed mt-1.5 font-medium">
                <span className="font-bold text-indigo-600">Analysis:</span> Confident speech, consistent pacing. <span className="font-bold text-emerald-600">Tip:</span> Technical term clarity.
              </p>
            </div>
          </div>

          {/* FLOATING CARD 3: Structural Integrity Score */}
          <div className="absolute top-[52%] -right-12 w-[280px] bg-white/90 border border-white p-4 rounded-2xl shadow-[0_20px_40px_rgba(0,0,0,0.06)] backdrop-blur-xl flex items-start gap-4 animate-float-1 z-20 hover:scale-105 transition-transform cursor-pointer">
            <div className="p-2.5 bg-blue-50 border border-blue-100 rounded-xl text-blue-500 shadow-sm">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div className="text-left">
              <h4 className="text-xs font-extrabold text-slate-800 tracking-wide">Integrity Score</h4>
              <p className="text-[11px] text-slate-500 leading-relaxed mt-1.5 font-medium">
                <span className="font-bold text-blue-600">Code Score:</span> 85%. Good logic flow. <span className="font-bold text-blue-600">Efficiency:</span> Optimal.
              </p>
            </div>
          </div>

          {/* FLOATING CARD 4: Problem Solving Feedback */}
          <div className="absolute top-[78%] -right-16 w-[280px] bg-white/90 border border-white p-4 rounded-2xl shadow-[0_20px_40px_rgba(0,0,0,0.06)] backdrop-blur-xl flex items-start gap-4 animate-float-2 z-20 hover:scale-105 transition-transform cursor-pointer">
            <div className="p-2.5 bg-pink-50 border border-pink-100 rounded-xl text-pink-500 shadow-sm">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div className="text-left">
              <h4 className="text-xs font-extrabold text-slate-800 tracking-wide">Live Feedback</h4>
              <p className="text-[11px] text-slate-500 leading-relaxed mt-1.5 font-medium">
                <span className="font-bold text-pink-600">Logic Check:</span> Excellent breakdown. Approach is structured and clear.
              </p>
            </div>
          </div>
          
        </div>

        {/* Small bottom footer brand message */}
        <div className="mt-16 text-center text-xs font-medium text-slate-400 max-w-md relative z-10 leading-relaxed border-t border-slate-200/60 pt-6">
          <Sparkles className="w-4 h-4 inline-block mr-1.5 text-blue-500 animate-spin duration-3000" />
          Interactive Proctoring Calibration begins after registration.
        </div>
      </div>

    </div>
  );
}
