"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { api } from "@/services/api";
import {
  Users, BarChart3, AlertTriangle, Search, Filter, Tv,
  BellRing, Send, Shield, Clock, Briefcase, X, Loader2,
  CheckCircle2, XCircle, TrendingUp, Eye, Terminal,
  ArrowUpRight, RefreshCw, ChevronDown, ChevronUp, LogOut
} from "lucide-react";

function StatCard({ label, value, sub, icon: Icon, color }: any) {
  const colorMap: Record<string, string> = {
    blue: "bg-blue-50 text-blue-500 border-blue-200",
    purple: "bg-purple-50 text-purple-500 border-purple-200",
    emerald: "bg-emerald-50 text-emerald-500 border-emerald-200",
    amber: "bg-amber-50 text-amber-500 border-amber-200",
    red: "bg-red-50 text-red-500 border-red-200",
  };
  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
      <div className={`p-3 rounded-xl border ${colorMap[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider">{label}</p>
        <h3 className="text-2xl font-extrabold text-zinc-800 mt-0.5 leading-none">{value}</h3>
        {sub && <p className="text-[10px] text-zinc-400 font-medium mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

const SCORE_COLOR = (score: number) =>
  score >= 80 ? "text-emerald-600 bg-emerald-50 border-emerald-200"
  : score >= 60 ? "text-amber-600 bg-amber-50 border-amber-200"
  : "text-red-500 bg-red-50 border-red-200";

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState({ total: 0, active_writing: 0, completed: 0, failed: 0, avg_score: 0, flagged: 0 });
  const [interviews, setInterviews] = useState<any[]>([]);
  const [violationsLog, setViolationsLog] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("users");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortField, setSortField] = useState("started_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  // Live monitor
  const [monitoringId, setMonitoringId] = useState<string | null>(null);
  const [liveDraft, setLiveDraft] = useState({ code_draft: "", text_draft: "", updated_at: "" });
  const [customWarnMessage, setCustomWarnMessage] = useState("");

  // Guard: redirect if not admin
  useEffect(() => {
    const token = localStorage.getItem("admin_token");
    if (!token) router.push("/admin/login");
  }, [router]);

  // Fetch dashboard data every 5 seconds
  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await api.get("/admin/dashboard");
        setStats(res.stats);
        setInterviews(res.interviews || []);
        setViolationsLog(res.violations_log || []);
      } catch (e) {
        console.error("Dashboard pull failed", e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  // Poll live draft when monitoring
  useEffect(() => {
    if (!monitoringId) return;
    const fetchDraft = async () => {
      try {
        const res = await api.get(`/interview/${monitoringId}/draft`);
        setLiveDraft(res);
      } catch (e) { console.error("Draft pull failed", e); }
    };
    fetchDraft();
    const interval = setInterval(fetchDraft, 2000);
    return () => clearInterval(interval);
  }, [monitoringId]);

  const handleSendWarning = async (msg: string) => {
    if (!monitoringId || !msg.trim()) return;
    try {
      await api.post(`/admin/interview/${monitoringId}/warn`, { message: msg });
      toast.success(`Warning dispatched to candidate.`);
      if (msg === customWarnMessage) setCustomWarnMessage("");
    } catch (e) { toast.error("Failed to send warning."); }
  };

  const handleLogout = () => {
    localStorage.removeItem("admin_token");
    router.push("/admin/login");
  };

  const toggleSort = (field: string) => {
    if (sortField === field) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDir("desc"); }
  };

  // Filtering + sorting
  const filtered = interviews
    .filter(i => {
      const matchSearch = (i.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (i.email || "").toLowerCase().includes(searchQuery.toLowerCase());
      const matchRole = roleFilter === "all" || i.target_role === roleFilter;
      const matchStatus = statusFilter === "all" || i.status === statusFilter;
      return matchSearch && matchRole && matchStatus;
    })
    .sort((a, b) => {
      const mul = sortDir === "asc" ? 1 : -1;
      if (sortField === "overall_score") return (a.overall_score - b.overall_score) * mul;
      if (sortField === "violations_count") return (a.violations_count - b.violations_count) * mul;
      return (a.started_at || "").localeCompare(b.started_at || "") * mul;
    });

  const activeNow = interviews.filter(i => i.status === "active");
  const monitoredCandidate = interviews.find(i => i.id === monitoringId);

  // Group per candidate to show how many interviews they've written
  const candidateMap: Record<string, { name: string; email: string; role: string; interviews: any[] }> = {};
  interviews.forEach(i => {
    const key = i.email || i.candidate_id;
    if (!candidateMap[key]) {
      candidateMap[key] = { name: i.name, email: i.email, role: i.target_role, interviews: [] };
    }
    candidateMap[key].interviews.push(i);
  });
  const candidates = Object.values(candidateMap);

  if (loading && interviews.length === 0) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="w-10 h-10 animate-spin text-purple-500 mx-auto" />
          <p className="text-zinc-500 text-sm font-semibold">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  const SortIcon = ({ field }: { field: string }) => (
    sortField === field
      ? sortDir === "asc" ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
      : <ChevronDown className="w-3 h-3 opacity-30" />
  );

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#1e1e1e] font-sans pb-16">

      {/* Top accent */}
      <div className="h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 w-full" />

      {/* Header */}
      <header className="bg-white border-b border-zinc-200 px-6 md:px-10 py-4 flex items-center justify-between shadow-sm sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-red-50 border border-red-200 rounded-xl">
            <Shield className="w-5 h-5 text-red-500" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-zinc-800 leading-none">Admin Dashboard</h1>
            <p className="text-[10px] text-zinc-400 font-semibold mt-0.5">Interview Pro · Restricted Access</p>
          </div>
          <div className="flex items-center gap-1.5 ml-4 px-3 py-1 bg-zinc-100 rounded-full border border-zinc-200 text-[10px] font-bold text-zinc-500">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live
          </div>
        </div>

        {/* Tabs */}
        <div className="hidden md:flex bg-zinc-100 p-1 rounded-xl gap-1">
          {[
            { key: "users", label: "Candidates" },
            { key: "interviews", label: "All Interviews" },
            { key: "live", label: `Live (${activeNow.length})`, live: true },
            { key: "analytics", label: "Analytics" },
          ].map(t => (
            <button key={t.key} onClick={() => setActiveTab(t.key)}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${activeTab === t.key ? 'bg-white text-zinc-800 shadow-sm' : 'text-zinc-500 hover:text-zinc-700'}`}>
              {t.live && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
              {t.label}
            </button>
          ))}
        </div>

        <button onClick={handleLogout} className="flex items-center gap-2 text-xs font-semibold text-zinc-500 hover:text-red-500 transition-colors px-3 py-2 rounded-xl hover:bg-red-50">
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </header>

      <div className="max-w-7xl mx-auto px-6 md:px-10 mt-8 space-y-8">

        {/* Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard label="Total Interviews" value={stats.total} icon={BarChart3} color="blue" />
          <StatCard label="Writing Now" value={stats.active_writing} sub={stats.active_writing > 0 ? "In progress" : "None active"} icon={Tv} color="red" />
          <StatCard label="Completed" value={stats.completed} sub="Passed" icon={CheckCircle2} color="emerald" />
          <StatCard label="Terminated" value={stats.failed} sub="Violations" icon={XCircle} color="amber" />
          <StatCard label="Avg Score" value={`${stats.avg_score}%`} sub="All candidates" icon={TrendingUp} color="purple" />
        </div>

        {/* ─── TAB: CANDIDATES ─── */}
        {activeTab === "users" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-zinc-800">All Candidates</h2>
              <span className="text-xs text-zinc-400 font-semibold">{candidates.length} registered</span>
            </div>

            <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-zinc-50 border-b border-zinc-200">
                  <tr className="text-zinc-400 font-bold uppercase tracking-wider">
                    <th className="px-5 py-3.5">Candidate</th>
                    <th className="px-5 py-3.5">Target Role</th>
                    <th className="px-5 py-3.5 text-center">Interviews Taken</th>
                    <th className="px-5 py-3.5 text-center">Best Score</th>
                    <th className="px-5 py-3.5 text-center">Avg Score</th>
                    <th className="px-5 py-3.5 text-center">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {candidates.map((c, idx) => {
                    const completed = c.interviews.filter((i: any) => i.status === "completed");
                    const scores = completed.map((i: any) => i.overall_score || 0);
                    const bestScore = scores.length > 0 ? Math.max(...scores) : null;
                    const avgScore = scores.length > 0 ? Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length) : null;
                    const latestStatus = c.interviews[0]?.status;

                    return (
                      <tr key={idx} className="hover:bg-zinc-50 transition-colors">
                        <td className="px-5 py-4">
                          <div className="font-bold text-zinc-800">{c.name || "—"}</div>
                          <div className="text-zinc-400 text-[10px] mt-0.5">{c.email}</div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1.5">
                            <Briefcase className="w-3 h-3 text-zinc-400" />
                            <span className="text-zinc-600">{c.role || "—"}</span>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-center">
                          <span className="font-extrabold text-zinc-800">{c.interviews.length}</span>
                          <span className="text-zinc-400 ml-1">session{c.interviews.length !== 1 ? "s" : ""}</span>
                        </td>
                        <td className="px-5 py-4 text-center">
                          {bestScore !== null ? (
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${SCORE_COLOR(bestScore)}`}>
                              {bestScore}/100
                            </span>
                          ) : <span className="text-zinc-300">—</span>}
                        </td>
                        <td className="px-5 py-4 text-center">
                          {avgScore !== null ? (
                            <div className="flex flex-col items-center gap-1">
                              <span className="font-bold text-zinc-700">{avgScore}%</span>
                              <div className="w-16 h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                                <div className={`h-full rounded-full ${avgScore >= 80 ? 'bg-emerald-400' : avgScore >= 60 ? 'bg-amber-400' : 'bg-red-400'}`} style={{ width: `${avgScore}%` }} />
                              </div>
                            </div>
                          ) : <span className="text-zinc-300">—</span>}
                        </td>
                        <td className="px-5 py-4 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                            latestStatus === "active" ? "bg-blue-50 text-blue-600 border-blue-200 animate-pulse"
                            : latestStatus === "completed" ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                            : latestStatus === "failed" ? "bg-red-50 text-red-500 border-red-200"
                            : "bg-zinc-100 text-zinc-400 border-zinc-200"
                          }`}>
                            {latestStatus || "—"}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            onClick={() => { setActiveTab("interviews"); setSearchQuery(c.email); }}
                            className="inline-flex items-center gap-1.5 text-[10px] font-bold text-blue-600 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-xl hover:bg-blue-100 transition-all"
                          >
                            View Sessions <ArrowUpRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {candidates.length === 0 && (
                    <tr><td colSpan={7} className="text-center py-12 text-zinc-400 font-semibold">No candidates registered yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── TAB: ALL INTERVIEWS ─── */}
        {activeTab === "interviews" && (
          <div className="space-y-5">
            {/* Filters */}
            <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-sm flex flex-wrap gap-3 items-center">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search by name or email..."
                  className="w-full border border-zinc-200 rounded-xl pl-9 pr-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-zinc-700 placeholder-zinc-400 bg-zinc-50"
                />
              </div>
              <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)}
                className="border border-zinc-200 rounded-xl px-3 py-2.5 text-xs text-zinc-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-zinc-50">
                <option value="all">All Roles</option>
                <option value="Software Engineer">Software Engineer</option>
                <option value="Frontend Engineer">Frontend Engineer</option>
                <option value="Backend Engineer">Backend Engineer</option>
                <option value="Product Manager">Product Manager</option>
                <option value="Data Scientist">Data Scientist</option>
              </select>
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                className="border border-zinc-200 rounded-xl px-3 py-2.5 text-xs text-zinc-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-zinc-50">
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="failed">Terminated</option>
              </select>
              <span className="text-xs text-zinc-400 font-semibold">{filtered.length} results</span>
            </div>

            <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-zinc-50 border-b border-zinc-200">
                  <tr className="text-zinc-400 font-bold uppercase tracking-wider">
                    <th className="px-5 py-3.5">Candidate</th>
                    <th className="px-5 py-3.5">Role / Level</th>
                    <th className="px-5 py-3.5 cursor-pointer select-none" onClick={() => toggleSort("started_at")}>
                      <div className="flex items-center gap-1">Date <SortIcon field="started_at" /></div>
                    </th>
                    <th className="px-5 py-3.5 text-center cursor-pointer select-none" onClick={() => toggleSort("overall_score")}>
                      <div className="flex items-center gap-1 justify-center">Score <SortIcon field="overall_score" /></div>
                    </th>
                    <th className="px-5 py-3.5 text-center cursor-pointer select-none" onClick={() => toggleSort("violations_count")}>
                      <div className="flex items-center gap-1 justify-center">Warnings <SortIcon field="violations_count" /></div>
                    </th>
                    <th className="px-5 py-3.5 text-center">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {filtered.map((i) => (
                    <tr key={i.id} className="hover:bg-zinc-50 transition-colors">
                      <td className="px-5 py-4">
                        <div className="font-bold text-zinc-800">{i.name || "—"}</div>
                        <div className="text-zinc-400 text-[10px] mt-0.5">{i.email}</div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="text-zinc-700">{i.target_role}</div>
                        <div className="text-zinc-400 text-[10px] mt-0.5">{i.experience_level}</div>
                      </td>
                      <td className="px-5 py-4 text-zinc-500">
                        <div>{i.started_at?.split(" ")[0] || "—"}</div>
                        <div className="text-zinc-400 text-[10px]">{i.started_at?.split(" ")[1]?.slice(0, 5) || ""}</div>
                      </td>
                      <td className="px-5 py-4 text-center">
                        {i.status === "completed" ? (
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${SCORE_COLOR(i.overall_score)}`}>
                            {i.overall_score}/100
                          </span>
                        ) : <span className="text-zinc-300">—</span>}
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span className={`font-bold ${i.violations_count > 0 ? 'text-red-500' : 'text-zinc-400'}`}>
                          {i.violations_count}/3
                        </span>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                          i.status === "active" ? "bg-blue-50 text-blue-600 border-blue-200 animate-pulse"
                          : i.status === "completed" ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                          : "bg-red-50 text-red-500 border-red-200"
                        }`}>
                          {i.status === "completed" ? "Passed" : i.status === "failed" ? "Terminated" : "Active"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center gap-2 justify-end">
                          {i.status === "active" && (
                            <button onClick={() => { setMonitoringId(i.id); }}
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-3 py-1.5 rounded-xl hover:bg-red-100 transition-all">
                              <Tv className="w-3 h-3" /> Monitor
                            </button>
                          )}
                          {i.status !== "active" && (
                            <Link href={`/admin/interview/${i.id}`}
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-zinc-600 bg-zinc-100 border border-zinc-200 px-3 py-1.5 rounded-xl hover:bg-zinc-200 transition-all">
                              <Eye className="w-3 h-3" /> Report
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr><td colSpan={7} className="text-center py-12 text-zinc-400 font-semibold">No interviews match your filters.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── TAB: LIVE MONITOR ─── */}
        {activeTab === "live" && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-red-50 border border-red-200 rounded-full text-[10px] font-bold text-red-500">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                {activeNow.length} Candidate{activeNow.length !== 1 ? "s" : ""} Writing Now
              </div>
            </div>

            {activeNow.length === 0 ? (
              <div className="bg-white border border-zinc-200 rounded-2xl p-16 text-center shadow-sm">
                <Clock className="w-12 h-12 text-zinc-300 mx-auto mb-4" />
                <p className="font-bold text-zinc-500">No candidates are currently taking an interview.</p>
                <p className="text-xs text-zinc-400 mt-1">Live candidates will appear here automatically.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {activeNow.map(i => (
                  <div key={i.id} className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                          <span className="text-[10px] font-bold text-red-500 uppercase tracking-widest">Live</span>
                        </div>
                        <div className="font-extrabold text-zinc-800">{i.name}</div>
                        <div className="text-[10px] text-zinc-400 mt-0.5">{i.email}</div>
                      </div>
                      <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${i.violations_count > 0 ? 'bg-red-50 text-red-500 border-red-200' : 'bg-zinc-100 text-zinc-400 border-zinc-200'}`}>
                        {i.violations_count}/3 warnings
                      </span>
                    </div>
                    <div className="space-y-2 text-xs text-zinc-500 mb-4">
                      <div className="flex items-center gap-2"><Briefcase className="w-3.5 h-3.5 text-zinc-400" />{i.target_role}</div>
                      <div className="flex items-center gap-2"><Clock className="w-3.5 h-3.5 text-zinc-400" />Started {i.started_at?.split(" ")[1]?.slice(0, 5) || "—"}</div>
                    </div>
                    <button
                      onClick={() => setMonitoringId(i.id)}
                      className="w-full bg-zinc-800 text-white text-xs font-bold py-2.5 rounded-xl hover:bg-zinc-700 transition-all flex items-center justify-center gap-2"
                    >
                      <Tv className="w-3.5 h-3.5 text-red-400" /> Open Live Monitor
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── TAB: ANALYTICS ─── */}
        {activeTab === "analytics" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* Score Distribution */}
            <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm">
              <h3 className="text-sm font-extrabold text-zinc-800 mb-5 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-500" /> Score Distribution
              </h3>
              {(["90-100", "80-89", "70-79", "<70"] as const).map(bracket => {
                const completed = interviews.filter(i => i.status === "completed");
                const count = completed.filter(i => {
                  const s = i.overall_score || 0;
                  if (bracket === "90-100") return s >= 90;
                  if (bracket === "80-89") return s >= 80 && s < 90;
                  if (bracket === "70-79") return s >= 70 && s < 80;
                  return s < 70;
                }).length;
                const pct = completed.length ? (count / completed.length) * 100 : 0;
                const colors = bracket === "90-100" ? "bg-emerald-400" : bracket === "80-89" ? "bg-blue-400" : bracket === "70-79" ? "bg-amber-400" : "bg-red-400";
                return (
                  <div key={bracket} className="space-y-1.5 mb-4">
                    <div className="flex justify-between text-xs font-semibold text-zinc-600">
                      <span>{bracket}%</span>
                      <span>{count} candidate{count !== 1 ? "s" : ""} ({Math.round(pct)}%)</span>
                    </div>
                    <div className="h-3 bg-zinc-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-700 ${colors}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Role Breakdown */}
            <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm">
              <h3 className="text-sm font-extrabold text-zinc-800 mb-5 flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-purple-500" /> Interviews by Role
              </h3>
              {Object.entries(
                interviews.reduce((acc: any, i) => {
                  acc[i.target_role || "Other"] = (acc[i.target_role || "Other"] || 0) + 1;
                  return acc;
                }, {})
              ).sort((a: any, b: any) => b[1] - a[1]).map(([role, count]: any) => {
                const pct = interviews.length ? (count / interviews.length) * 100 : 0;
                return (
                  <div key={role} className="space-y-1.5 mb-4">
                    <div className="flex justify-between text-xs font-semibold text-zinc-600">
                      <span className="truncate max-w-[180px]">{role}</span>
                      <span>{count} ({Math.round(pct)}%)</span>
                    </div>
                    <div className="h-3 bg-zinc-100 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-blue-400 to-purple-500 rounded-full transition-all duration-700" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
              {interviews.length === 0 && <p className="text-zinc-400 text-sm text-center py-8">No data yet.</p>}
            </div>

            {/* Recent Violations Log */}
            <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm lg:col-span-2">
              <h3 className="text-sm font-extrabold text-zinc-800 mb-5 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" /> Recent Proctor Violations
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
                {violationsLog.length > 0 ? violationsLog.map((v, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-3 bg-red-50 border border-red-100 rounded-xl">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-zinc-700">{v.type.replace(/_/g, " ").toUpperCase()}</p>
                      <p className="text-[10px] text-zinc-400 mt-0.5">{v.timestamp?.split(" ")[1]?.slice(0, 8) || v.timestamp}</p>
                    </div>
                  </div>
                )) : (
                  <div className="col-span-2 text-center py-8 text-zinc-400 text-sm">No violations logged recently.</div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ─── LIVE MONITOR DRAWER ─── */}
      {monitoringId && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-end p-4">
          <div className="bg-white border border-zinc-200 w-full max-w-lg h-[calc(100vh-32px)] rounded-2xl shadow-2xl flex flex-col relative overflow-hidden">

            {/* Drawer header */}
            <div className="p-5 border-b border-zinc-100 flex items-start justify-between shrink-0">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                  <span className="text-[10px] font-bold text-red-500 uppercase tracking-widest">Live Monitor</span>
                </div>
                <h2 className="text-base font-extrabold text-zinc-800">{monitoredCandidate?.name}</h2>
                <p className="text-xs text-zinc-400">{monitoredCandidate?.target_role} · {monitoredCandidate?.email}</p>
              </div>
              <button onClick={() => setMonitoringId(null)} className="p-2 hover:bg-zinc-100 rounded-xl text-zinc-400 hover:text-zinc-600 transition-all">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live code */}
            <div className="flex-1 flex flex-col gap-4 p-5 overflow-y-auto min-h-0">
              <div className="flex items-center gap-2 text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                <Terminal className="w-4 h-4 text-blue-500" /> Live Code Draft
                <span className="ml-auto text-zinc-300">{liveDraft.updated_at ? `Updated ${liveDraft.updated_at.split(" ")[1]?.slice(0, 8)}` : "Waiting..."}</span>
              </div>
              <div className="flex-1 bg-zinc-900 text-zinc-300 font-mono text-xs rounded-2xl p-4 overflow-auto min-h-[200px]">
                {liveDraft.code_draft
                  ? <pre className="whitespace-pre-wrap">{liveDraft.code_draft}</pre>
                  : <span className="text-zinc-600 italic block text-center py-8">No code written yet...</span>}
              </div>
              {liveDraft.text_draft && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <div className="text-[10px] font-bold text-blue-500 uppercase tracking-widest mb-1.5">Verbal Explanation</div>
                  <p className="text-xs text-zinc-700 italic leading-relaxed">"{liveDraft.text_draft}"</p>
                </div>
              )}
            </div>

            {/* Warning controls */}
            <div className="border-t border-zinc-100 p-5 space-y-3 shrink-0">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1.5">
                  <BellRing className="w-3.5 h-3.5 text-amber-400 animate-pulse" /> Send Warning
                </span>
                <span className="text-[10px] text-red-500 font-bold bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">
                  {monitoredCandidate?.violations_count || 0}/3 logged
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {["Keep your eyes on screen.", "Adjust webcam — face not visible.", "Stop copying text.", "Remain in fullscreen mode."].map(msg => (
                  <button key={msg} onClick={() => handleSendWarning(msg)}
                    className="bg-zinc-100 hover:bg-amber-50 hover:border-amber-200 hover:text-amber-700 border border-zinc-200 text-zinc-600 font-semibold py-2 px-3 rounded-xl text-[10px] transition-all text-left truncate">
                    {msg}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input type="text" value={customWarnMessage} onChange={e => setCustomWarnMessage(e.target.value)}
                  placeholder="Custom warning message..."
                  className="flex-1 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                />
                <button onClick={() => handleSendWarning(customWarnMessage)} disabled={!customWarnMessage.trim()}
                  className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 rounded-xl font-bold text-xs disabled:opacity-40 flex items-center gap-1.5 transition-all">
                  Send <Send className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
