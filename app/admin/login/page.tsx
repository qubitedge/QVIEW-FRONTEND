"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Shield, Lock, Eye, EyeOff, AlertTriangle } from "lucide-react";

export default function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFailed(false);
    await new Promise(r => setTimeout(r, 600));
    if (password === "admin123") {
      localStorage.setItem("admin_token", "admin-mock-token");
      toast.success("Admin access granted. Welcome back.");
      router.push("/admin/dashboard");
    } else {
      setFailed(true);
      setLoading(false);
      toast.error("Invalid credentials. Access denied.");
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#1e1e1e] flex items-center justify-center p-6 relative overflow-hidden">

      {/* Background glows */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[radial-gradient(circle_at_70%_10%,rgba(78,136,250,0.08)_0%,transparent_70%)] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-[radial-gradient(circle_at_30%_90%,rgba(184,87,246,0.07)_0%,transparent_70%)] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">

        {/* Logo */}
        <div className="flex items-center justify-center gap-2.5 mb-10">
          <svg className="w-8 h-8" viewBox="0 0 32 32" fill="none">
            <path d="M16 2L6 8v16l10 6 10-6V8L16 2z" fill="url(#alG)" opacity="0.12" />
            <path d="M16 2L6 8v16l10 6 10-6V8L16 2z" stroke="url(#alG)" strokeWidth="2.2" strokeLinejoin="round" />
            <rect x="14" y="14" width="4" height="10" rx="1.5" fill="url(#alG)" />
            <circle cx="16" cy="9.5" r="2.5" fill="#B857F6" />
            <defs>
              <linearGradient id="alG" x1="6" y1="2" x2="26" y2="30" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#4E88FA" />
                <stop offset="100%" stopColor="#B857F6" />
              </linearGradient>
            </defs>
          </svg>
          <span className="text-base font-black uppercase tracking-wider text-zinc-800">Interview Pro</span>
        </div>

        {/* Card */}
        <div className="bg-white border border-zinc-200 rounded-3xl p-10 shadow-sm">

          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex p-4 bg-red-50 border border-red-200 rounded-2xl mb-5">
              <Shield className="w-8 h-8 text-red-500" />
            </div>
            <h1 className="text-2xl font-extrabold text-zinc-800 tracking-tight mb-1.5">Admin Portal</h1>
            <p className="text-sm text-zinc-500">Restricted access · Authorised personnel only</p>
          </div>

          {/* Error banner */}
          {failed && (
            <div className="flex items-center gap-2.5 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-6">
              <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
              <span className="text-xs font-semibold text-red-600">Incorrect password. Please try again.</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">
                Admin Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock className="w-4 h-4 text-zinc-400" />
                </div>
                <input
                  type={showPass ? "text" : "password"}
                  required
                  placeholder="Enter admin password"
                  className={`w-full bg-white border rounded-2xl pl-11 pr-11 py-3 text-sm text-zinc-800 placeholder-zinc-400 focus:outline-none focus:ring-2 transition-all shadow-sm ${
                    failed ? 'border-red-300 focus:ring-red-500/20 focus:border-red-400' : 'border-zinc-200 focus:ring-blue-500/20 focus:border-blue-400'
                  }`}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setFailed(false); }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-400 hover:text-zinc-600 transition-colors"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !password}
              className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white font-extrabold py-3.5 rounded-2xl hover:opacity-95 transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
            >
              {loading ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Verifying...</>
              ) : (
                <><Shield className="w-4 h-4" /> Access Admin Dashboard</>
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-[10px] text-zinc-400 font-medium">
            This portal is not publicly accessible. All actions are logged.
          </div>
        </div>

        {/* Back to site */}
        <div className="text-center mt-6">
          <a href="/" className="text-xs text-zinc-400 hover:text-zinc-600 transition-colors font-semibold">
            ← Back to main site
          </a>
        </div>
      </div>
    </div>
  );
}
