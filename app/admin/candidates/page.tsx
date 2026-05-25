"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Filter, MoreVertical } from "lucide-react";

export default function CandidatesList() {
  const [candidates, setCandidates] = useState([
    { id: '1', name: "Alice Smith", email: "alice@example.com", score: 92, status: "completed", violations: 0 },
    { id: '2', name: "Bob Jones", email: "bob@example.com", score: 75, status: "completed", violations: 1 },
    { id: '3', name: "Charlie Brown", email: "charlie@example.com", score: 0, status: "pending", violations: 0 },
    { id: '4', name: "Diana Prince", email: "diana@example.com", score: 40, status: "failed", violations: 3 },
  ]);

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-12">
      <div className="max-w-6xl mx-auto space-y-8">
        
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <h1 className="text-3xl font-bold">Candidates</h1>
          <div className="flex gap-4 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input 
                type="text" 
                placeholder="Search candidates..." 
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <button className="bg-zinc-900 border border-zinc-800 p-2 rounded-lg hover:bg-zinc-800 transition-colors">
              <Filter className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-950/50 text-zinc-400">
                <tr>
                  <th className="p-4 font-medium">Name</th>
                  <th className="p-4 font-medium">Email</th>
                  <th className="p-4 font-medium">Score</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium">Violations</th>
                  <th className="p-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {candidates.map((c) => (
                  <tr key={c.id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="p-4 font-medium">{c.name}</td>
                    <td className="p-4 text-zinc-400">{c.email}</td>
                    <td className="p-4">
                      {c.status === "completed" ? (
                        <span className={`font-bold ${c.score >= 80 ? 'text-green-500' : 'text-yellow-500'}`}>{c.score}</span>
                      ) : (
                        <span className="text-zinc-500">-</span>
                      )}
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded-md text-xs font-medium border ${
                        c.status === 'completed' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                        c.status === 'failed' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                        'bg-zinc-800 text-zinc-400 border-zinc-700'
                      }`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={c.violations > 0 ? 'text-red-500 font-medium' : 'text-zinc-500'}>
                        {c.violations}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <Link 
                        href={`/admin/interview/${c.id}`} 
                        className="text-blue-500 hover:underline font-medium"
                      >
                        Review
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
