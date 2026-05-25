"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { api } from "@/services/api";
import { Loader2, ArrowRight, Mail, Lock, Cpu } from "lucide-react";

export default function Login() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [rememberMe, setRememberMe] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setLoading(true);
      const form = new FormData();
      form.append("email", formData.email);
      form.append("password", formData.password);
      
      const res = await api.post("/auth/login", form);
      localStorage.setItem("jwt_token", res.access_token);
      
      toast.success("Welcome back!");
      router.push("/interview/prepare");

    } catch (error: any) {
      toast.error(error.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#1e1e1e] flex flex-col items-center justify-between p-6 relative font-sans overflow-hidden selection:bg-[#5AD5EC]/20">

      {/* Pastel Background Glows */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[radial-gradient(circle_at_70%_20%,rgba(184,87,246,0.12)_0%,rgba(250,87,205,0.08)_40%,transparent_80%)] pointer-events-none z-0"></div>
      <div className="absolute -bottom-20 -left-20 w-[600px] h-[600px] bg-[radial-gradient(circle_at_30%_70%,rgba(90,213,236,0.12)_0%,rgba(184,87,246,0.06)_40%,transparent_80%)] pointer-events-none z-0"></div>

      {/* Floating Glossy 3D Spheres */}
      <div className="absolute top-1/4 right-[10%] w-36 h-36 rounded-full bg-gradient-to-br from-white/70 via-pink-200/30 to-purple-300/20 shadow-[inset_-8px_-8px_20px_rgba(250,87,205,0.05),8px_12px_25px_rgba(0,0,0,0.04)] backdrop-blur-[2px] pointer-events-none z-0 animate-float-1"></div>
      <div className="absolute bottom-1/4 left-[12%] w-28 h-28 rounded-full bg-gradient-to-br from-white/60 via-cyan-100/30 to-blue-200/20 shadow-[inset_-6px_-6px_15px_rgba(90,213,236,0.05),6px_8px_15px_rgba(0,0,0,0.03)] backdrop-blur-[1px] pointer-events-none z-0 animate-float-2"></div>

      {/* Top Header Logo */}
      <header className="w-full max-w-7xl mx-auto flex justify-start items-center h-16 z-10">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 flex items-center justify-center relative">
            <svg className="w-7 h-7 transition-transform group-hover:scale-105" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M16 2L6 8v16l10 6 10-6V8L16 2z" fill="url(#logoHexGrad)" opacity="0.15" />
              <path d="M16 2L6 8v16l10 6 10-6V8L16 2z" stroke="url(#logoHexGrad)" strokeWidth="2.5" strokeLinejoin="round" />
              <rect x="14" y="14" width="4" height="10" rx="1.5" fill="url(#logoHexGrad)" />
              <circle cx="16" cy="9.5" r="2.5" fill="#B857F6" />
              <defs>
                <linearGradient id="logoHexGrad" x1="6" y1="2" x2="26" y2="30" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#4E88FA" />
                  <stop offset="50%" stopColor="#B857F6" />
                  <stop offset="100%" stopColor="#FA57CD" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <span className="text-md font-black tracking-wider text-[#1a1a1a] uppercase">
            Interview Pro
          </span>
        </Link>
      </header>

      {/* Main Login Form Card */}
      <div className="w-full flex items-center justify-center my-auto z-10">
        <div className="max-w-md w-full bg-white/70 border border-zinc-200/80 p-8 rounded-3xl backdrop-blur-md shadow-[0_20px_50px_rgba(0,0,0,0.03)] relative overflow-hidden">
          
          <div className="text-center mb-8">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1a1a1a] tracking-tight mb-2">Welcome Back</h1>
            <p className="text-zinc-500 text-sm">Sign in to continue your interview process.</p>
          </div>
          
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Email Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input 
                  type="email" 
                  required 
                  placeholder="name@company.com"
                  className="w-full bg-white border border-zinc-200 rounded-xl pl-10.5 pr-4 py-3.5 text-[15px] text-[#1e1e1e] placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#5AD5EC]/40 focus:border-[#5AD5EC] transition-all"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider">Password</label>
                <Link 
                  href="#"
                  onClick={() => toast.info("Password reset feature is coming soon!")}
                  className="text-xs font-semibold text-[#4E88FA] hover:text-[#3d70db] transition-colors"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input 
                  type="password" 
                  required 
                  placeholder="••••••••"
                  className="w-full bg-white border border-zinc-200 rounded-xl pl-10.5 pr-4 py-3.5 text-[15px] text-[#1e1e1e] placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#5AD5EC]/40 focus:border-[#5AD5EC] transition-all"
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                />
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center">
              <input
                id="remember-me"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 text-blue-600 focus:ring-[#5AD5EC]"
              />
              <label htmlFor="remember-me" className="ml-2 block text-sm text-zinc-500 font-medium cursor-pointer select-none">
                Remember this device
              </label>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full mt-8 bg-gradient-to-r from-[#4E88FA] via-[#B857F6] to-[#FA57CD] text-white font-bold py-4 rounded-xl hover:opacity-95 shadow-[0_4px_15px_rgba(184,87,246,0.15)] transition-all flex items-center justify-center gap-2 disabled:opacity-50 hover:scale-[1.01] active:scale-[0.99]"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Log In"}
              {!loading && <ArrowRight className="w-5 h-5" />}
            </button>
          </form>

          <div className="text-center mt-6 pt-6 border-t border-zinc-200/60 text-sm">
            <span className="text-zinc-500">Don't have an account? </span>
            <Link href="/register" className="font-semibold text-[#B857F6] hover:text-[#a042db] transition-colors">
              Sign Up Free
            </Link>
          </div>
        </div>
      </div>

      {/* Footer copyright */}
      <footer className="w-full max-w-7xl mx-auto flex justify-center items-center h-16 z-10 text-xs text-zinc-400">
        &copy; {new Date().getFullYear()} Interview Pro. All rights reserved.
      </footer>
    </div>
  );
}
