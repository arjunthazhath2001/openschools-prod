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
  niche: string | null;
  month_group: number;
  audio_ready: boolean;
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
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [movingId, setMovingId] = useState<number | null>(null);
  const [moveTargets, setMoveTargets] = useState<Record<number, number>>({});
  const [replacingAllId, setReplacingAllId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [expandedMonths, setExpandedMonths] = useState<Set<number>>(new Set());
  const [rangeFrom, setRangeFrom] = useState(1);
  const [rangeTo, setRangeTo] = useState(30);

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

  function toggleMonth(month: number) {
    setExpandedMonths((prev) => {
      const next = new Set(prev);
      if (next.has(month)) next.delete(month); else next.add(month);
      return next;
    });
  }

  function toggleSelect(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleSelectMonth(monthShowIds: number[]) {
    const allSelected = monthShowIds.every((id) => selectedIds.has(id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) monthShowIds.forEach((id) => next.delete(id));
      else monthShowIds.forEach((id) => next.add(id));
      return next;
    });
  }

  function selectRange(from: number, to: number) {
    // Global order: sort by month_group asc, then id asc — same as display order
    const ordered = [...shows].sort((a, b) =>
      a.month_group !== b.month_group ? a.month_group - b.month_group : a.id - b.id
    );
    const slice = ordered.slice(from - 1, to); // 1-based
    setSelectedIds((prev) => {
      const next = new Set(prev);
      slice.forEach((s) => next.add(s.id));
      return next;
    });
    // Also expand the months that contain these shows so they're visible
    const monthsToOpen = new Set(slice.map((s) => s.month_group));
    setExpandedMonths((prev) => new Set([...prev, ...monthsToOpen]));
  }

  async function handleRecordSelected() {
    if (selectedIds.size === 0) return;
    const RECORDER = "http://localhost:4545";
    try {
      const ids = Array.from(selectedIds).join(",");
      const res = await fetch(`${RECORDER}/record-selected?ids=${ids}`);
      const data = await res.json();
      if (!res.ok) { alert(data.error ?? "Recorder error"); return; }
      if (data.queued === 0) { alert("All selected shows are already recording!"); return; }
      setSelectedIds(new Set());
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
            alert(`✅ Recording complete — ${s.done} saved, ${s.failed} failed`);
          }
        } catch { /* recorder may be busy */ }
      }, 2000);
    } catch {
      alert("❌ Could not reach recorder.\nRun:  node scripts/record-server.mjs");
    }
  }

  async function handleReplaceAll(showId: number) {
    if (!confirm("Replace ALL 5 questions + audio for this show? This cannot be undone.")) return;
    setReplacingAllId(showId);
    const r = await fetch(`${API}/quiz/shows/${showId}/replace-all`, { method: "POST" });
    if (!r.ok) { const err = await r.json(); alert(err.error ?? "Replace failed"); }
    await fetchShows();
    setReplacingAllId(null);
  }

  async function handleDeleteShow(showId: number) {
    if (!confirm("Delete this show and all its questions? This cannot be undone.")) return;
    setDeletingId(showId);
    await fetch(`${API}/quiz/shows/${showId}`, { method: "DELETE" });
    await fetchShows();
    setDeletingId(null);
  }

  async function handleMoveShow(showId: number) {
    const target = moveTargets[showId];
    if (!target) return;
    setMovingId(showId);
    await fetch(`${API}/quiz/shows/${showId}/month`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ month: target }),
    });
    setMoveTargets((p) => { const n = { ...p }; delete n[showId]; return n; });
    await fetchShows();
    setMovingId(null);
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
          <div className="flex items-center gap-2">
            {selectedIds.size > 0 && (
              <button
                onClick={handleRecordSelected}
                disabled={bulkStatus === "running"}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition-colors disabled:opacity-50"
              >
                🎬 Record Selected ({selectedIds.size})
              </button>
            )}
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
        </div>

        {/* Range selector */}
        {shows.length > 0 && (
          <div className="rounded-2xl bg-zinc-900 p-4 mb-4 flex flex-wrap items-center gap-3">
            <span className="text-xs text-zinc-400 font-semibold uppercase tracking-widest">Select range</span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-500">From</span>
              <input
                type="number"
                min={1}
                max={shows.length}
                value={rangeFrom}
                onChange={(e) => setRangeFrom(Math.max(1, Number(e.target.value)))}
                className="w-16 bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs text-white text-center focus:outline-none focus:border-indigo-500"
              />
              <span className="text-xs text-zinc-500">to</span>
              <input
                type="number"
                min={1}
                max={shows.length}
                value={rangeTo}
                onChange={(e) => setRangeTo(Math.max(1, Number(e.target.value)))}
                className="w-16 bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs text-white text-center focus:outline-none focus:border-indigo-500"
              />
            </div>
            {/* Preset buttons */}
            <div className="flex gap-1.5 flex-wrap">
              {[[1,30],[31,60],[61,90],[91,120]].map(([f, t]) => (
                <button
                  key={f}
                  onClick={() => { setRangeFrom(f!); setRangeTo(t!); }}
                  className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 text-xs transition-colors"
                >
                  {f}–{t}
                </button>
              ))}
            </div>
            <button
              onClick={() => selectRange(rangeFrom, rangeTo)}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors"
            >
              Select {Math.min(rangeTo, shows.length) - rangeFrom + 1} shows
            </button>
            {selectedIds.size > 0 && (
              <button
                onClick={() => setSelectedIds(new Set())}
                className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                Clear all
              </button>
            )}
          </div>
        )}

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

        {/* Shows list grouped by month */}
        {loading ? (
          <p className="text-zinc-500 text-sm">Loading…</p>
        ) : shows.length === 0 ? (
          <p className="text-zinc-600 text-sm">No shows yet. Create one above.</p>
        ) : (() => {
          const maxMonth = Math.max(...shows.map((s) => s.month_group), 1);
          const monthOptions = Array.from({ length: maxMonth + 3 }, (_, i) => i + 1);
          const byMonth: Record<number, Show[]> = {};
          for (const s of shows) {
            (byMonth[s.month_group] ??= []).push(s);
          }
          return Object.entries(byMonth)
            .sort((a, b) => Number(a[0]) - Number(b[0]))
            .map(([month, monthShows]) => {
              const monthIds = monthShows.map((s) => s.id);
              const allMonthSelected = monthIds.every((id) => selectedIds.has(id));
              const isExpanded = expandedMonths.has(Number(month));
              return (
              <div key={month} className="mb-4">
                {/* Month toggle header */}
                <button
                  onClick={() => toggleMonth(Number(month))}
                  className="w-full flex items-center gap-3 py-3 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 transition-colors mb-1 group"
                >
                  <span className="text-zinc-400 text-sm transition-transform duration-200" style={{ display: "inline-block", transform: isExpanded ? "rotate(90deg)" : "rotate(0deg)" }}>▶</span>
                  <h2 className="text-base font-black text-white">Month {month}</h2>
                  <span className="text-xs text-zinc-500">{monthShows.length} shows</span>
                  {selectedIds.size > 0 && monthIds.some((id) => selectedIds.has(id)) && (
                    <span className="text-xs text-indigo-400 font-semibold">
                      {monthIds.filter((id) => selectedIds.has(id)).length} selected
                    </span>
                  )}
                  <div className="flex-1" />
                  {monthShows.filter(s => s.audio_ready).length === monthShows.length && (
                    <span className="text-xs text-emerald-400 font-bold">All Audio Ready ✓</span>
                  )}
                </button>

                {isExpanded && (
                <div className="mb-6">
                  {/* Select all row */}
                  <div className="flex items-center gap-2 px-1 mb-3">
                    <button
                      onClick={() => toggleSelectMonth(monthIds)}
                      className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
                    >
                      {allMonthSelected ? "Deselect all" : "Select all"}
                    </button>
                  </div>
                  <div className="flex flex-col gap-4">
                  {monthShows.map((show, idx) => (
                    <div
                      key={show.id}
                      className={`rounded-2xl p-5 transition-colors ${selectedIds.has(show.id) ? "bg-indigo-950/60 border border-indigo-700/50" : "bg-zinc-900"}`}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(show.id)}
                            onChange={() => toggleSelect(show.id)}
                            className="w-4 h-4 rounded accent-indigo-500 cursor-pointer shrink-0"
                          />
                          <span className="text-zinc-600 font-black text-sm w-6 text-right shrink-0">{idx + 1}</span>
                          <div>
                            <h2 className="font-black text-lg">{show.title}</h2>
                            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                              <span className="text-zinc-500 text-xs">{show._count.questions} questions</span>
                              {show.niche && (
                                <span className="px-2 py-0.5 rounded-full bg-indigo-900/60 text-indigo-300 text-xs font-semibold">
                                  {show.niche}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {show.audio_ready && (
                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-950 text-emerald-400">
                              🎙 Audio Ready
                            </span>
                          )}
                          {show.video_path && (
                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-950 text-rose-400">
                              🎬 Recorded
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 items-center">
                        <Link
                          href={`/quiz/${show.id}/host?token=${show.host_token}`}
                          className="px-4 py-2 rounded-lg bg-[#6c47ff] hover:bg-[#5a38e0] text-sm font-bold transition-colors"
                        >
                          Host Panel
                        </Link>
                        {show.niche && (
                          <button
                            onClick={() => handleReplaceAll(show.id)}
                            disabled={replacingAllId === show.id}
                            className="px-3 py-2 rounded-lg bg-amber-700/60 hover:bg-amber-700 text-amber-300 text-xs font-bold transition-colors disabled:opacity-50"
                          >
                            {replacingAllId === show.id ? "Replacing All…" : "↺ Replace All"}
                          </button>
                        )}
                        {/* Move to month */}
                        <select
                          className="bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-2 text-xs text-zinc-300 focus:outline-none focus:border-zinc-500"
                          value={moveTargets[show.id] ?? ""}
                          onChange={(e) => setMoveTargets((p) => ({ ...p, [show.id]: Number(e.target.value) }))}
                        >
                          <option value="" disabled>Move to…</option>
                          {monthOptions.filter((m) => m !== show.month_group).map((m) => (
                            <option key={m} value={m}>Month {m}</option>
                          ))}
                        </select>
                        <button
                          onClick={() => handleMoveShow(show.id)}
                          disabled={!moveTargets[show.id] || movingId === show.id}
                          className="px-3 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-xs font-bold transition-colors disabled:opacity-40"
                        >
                          {movingId === show.id ? "Moving…" : "Move"}
                        </button>
                        {/* Delete show */}
                        <button
                          onClick={() => handleDeleteShow(show.id)}
                          disabled={deletingId === show.id}
                          className="px-3 py-2 rounded-lg bg-red-900/60 hover:bg-red-800 text-red-400 text-xs font-bold transition-colors disabled:opacity-50 ml-auto"
                        >
                          {deletingId === show.id ? "Deleting…" : "Delete"}
                        </button>
                      </div>
                    </div>
                  ))}
                  </div>
                </div>
                )}
              </div>
              );
            })
        })()}
      </div>
    </div>
  );
}
