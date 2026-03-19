"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_URL!;

type Show = {
  id: number;
  title: string;
  status: "LOBBY" | "ACTIVE" | "FINISHED";
  host_token: string;
  created_at: string;
  video_path: string | null;
  contestants: { name: string; side: string; score: number }[];
  _count: { questions: number };
};

export default function QuizHomeClient() {
  const [shows, setShows] = useState<Show[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [bulkStatus, setBulkStatus] = useState<"idle" | "running" | "done">("idle");
  const [bulkProgress, setBulkProgress] = useState<{ done: number; total: number } | null>(null);
  const bulkPollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function fetchShows() {
    return fetch(`${API}/quiz/shows`)
      .then((r) => r.json())
      .then(setShows)
      .finally(() => setLoading(false));
  }

  useEffect(() => { fetchShows(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    await fetch(`${API}/quiz/shows`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTitle.trim() }),
    });
    setNewTitle("");
    await fetchShows();
    setCreating(false);
  }

  async function handleRecordAll() {
    const RECORDER = "http://localhost:4545";
    try {
      const res = await fetch(`${RECORDER}/record-all`);
      const data = await res.json();
      if (!res.ok) { alert(data.error ?? "Recorder error"); return; }
      if (data.queued === 0) { alert("All shows are already recorded!"); return; }
      setBulkStatus("running");
      setBulkProgress({ done: 0, total: data.queued });
      bulkPollRef.current = setInterval(async () => {
        try {
          const s = await fetch(`${RECORDER}/status/all`).then((r) => r.json());
          if (s.done !== undefined) setBulkProgress({ done: s.done + s.failed, total: s.total });
          if (s.current === null && s.queue?.length === 0) {
            clearInterval(bulkPollRef.current!);
            setBulkStatus("done");
            await fetchShows();
            alert(`✅ Bulk recording complete — ${s.done} saved, ${s.failed} failed`);
          }
        } catch { /* recorder may be busy */ }
      }, 2000);
    } catch {
      alert("❌ Could not reach recorder.\nRun:  node scripts/record-server.mjs");
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <div className="max-w-3xl mx-auto p-6">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#6c47ff] flex items-center justify-center">
              <span className="text-white font-black text-sm">OS</span>
            </div>
            <div>
              <h1 className="text-2xl font-black">Quiz Shows</h1>
              <p className="text-zinc-500 text-sm">OpenSchools Live Quiz</p>
            </div>
          </div>
          <button
            onClick={handleRecordAll}
            disabled={bulkStatus === "running"}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors disabled:opacity-50 ${
              bulkStatus === "running" ? "bg-red-900 text-red-300 animate-pulse" :
              bulkStatus === "done"    ? "bg-green-900 text-green-300" :
              "bg-rose-700 hover:bg-rose-600 text-white"
            }`}
          >
            {bulkStatus === "running"
              ? `● Recording… (${bulkProgress?.done ?? 0}/${bulkProgress?.total ?? "?"})`
              : bulkStatus === "done" ? "✓ All Recorded"
              : "🎬 Record All Unrecorded"}
          </button>
        </div>

        {/* Create new show */}
        <form onSubmit={handleCreate} className="rounded-2xl bg-zinc-900 p-5 mb-8 flex gap-3">
          <input
            className="flex-1 bg-zinc-800 rounded-xl px-4 py-2.5 text-sm border border-zinc-700 focus:outline-none focus:border-[#6c47ff]"
            placeholder='Show title — e.g. "Episode 1 · Science"'
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <button
            type="submit"
            disabled={creating || !newTitle.trim()}
            className="px-5 py-2.5 rounded-xl bg-[#6c47ff] hover:bg-[#5a38e0] text-sm font-bold transition-colors disabled:opacity-50"
          >
            {creating ? "Creating…" : "New Show"}
          </button>
        </form>

        {/* Shows list */}
        {loading ? (
          <p className="text-zinc-500 text-sm">Loading…</p>
        ) : shows.length === 0 ? (
          <p className="text-zinc-600 text-sm">No shows yet. Create one above.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {shows.map((show) => (
              <div key={show.id} className="rounded-2xl bg-zinc-900 p-5">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h2 className="font-black text-lg">{show.title}</h2>
                    <p className="text-zinc-500 text-xs mt-0.5">
                      {show._count.questions} questions · {show.contestants.length} contestants
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {show.video_path && (
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-950 text-rose-400">
                        🎬 Recorded
                      </span>
                    )}
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                      show.status === "LOBBY" ? "bg-zinc-800 text-zinc-400" :
                      show.status === "ACTIVE" ? "bg-green-900 text-green-400" :
                      "bg-zinc-800 text-zinc-600"
                    }`}>
                      {show.status}
                    </span>
                  </div>
                </div>

                {show.contestants.length > 0 && (
                  <div className="flex gap-3 mb-4">
                    {show.contestants.map((c) => (
                      <div key={c.side} className="flex items-center gap-2 bg-zinc-800 rounded-lg px-3 py-1.5">
                        <span className="text-zinc-500 text-xs">{c.side}</span>
                        <span className="text-white text-sm font-semibold">{c.name}</span>
                        <span className="text-[#6c47ff] text-sm font-black">{c.score}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <Link
                    href={`/quiz/${show.id}/host?token=${show.host_token}`}
                    className="px-4 py-2 rounded-lg bg-[#6c47ff] hover:bg-[#5a38e0] text-sm font-bold transition-colors"
                  >
                    Host Panel
                  </Link>
                  <Link
                    href={`/quiz/${show.id}`}
                    target="_blank"
                    className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm transition-colors"
                  >
                    Stream Widget ↗
                  </Link>
                  <Link
                    href={`/quiz/${show.id}/contestant`}
                    target="_blank"
                    className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm transition-colors"
                  >
                    Contestant View ↗
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
