"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { io, type Socket } from "socket.io-client";

const API = process.env.NEXT_PUBLIC_API_URL!;

type QuizQuestion = {
  id: number;
  question_text: string;
  options: string[];
  genre: string;
  order_index: number;
  status: "PENDING" | "ACTIVE" | "BUZZED" | "REVEALED";
  image_url?: string | null;
  correct_index: number;
};
type Show = { id: number; title: string; status: string; niche: string | null; hook: string | null; questions: QuizQuestion[] };

const GENRE_LABEL: Record<string, string> = {
  CURRENT_AFFAIRS: "Current Affairs", SCIENCE: "Science", HISTORY: "History",
  SPORTS: "Sports", GEOGRAPHY: "Geography", GENERAL_KNOWLEDGE: "General Knowledge",
  TECHNOLOGY: "Technology", ENTERTAINMENT: "Entertainment", LITERATURE: "Literature",
  MATHEMATICS: "Mathematics",
};

const NICHE_GROUPS: { label: string; niches: string[] }[] = [
  {
    label: "Lifestyle & Interests",
    niches: [
      "Couples", "Sex Education", "Dog Lovers", "Cat Lovers", "Food Lovers", "Coffee Lovers",
      "Travelers", "Fitness Freaks", "Parents", "Book Lovers", "Nature Lovers",
      "Fashion Lovers", "Bike Lovers", "Car Lovers", "Gamers", "Animal Lovers",
    ],
  },
  {
    label: "Knowledge & Education",
    niches: [
      "Students", "History Buffs", "Science Geeks", "Math Lovers",
      "Geography Nerds", "General Knowledge", "Indians", "Americans",
    ],
  },
  {
    label: "Entertainment & Music",
    niches: [
      "Movie Fans", "Music Lovers", "K-Pop Fans", "Bollywood Fans",
      "Netflix Fans", "Marvel Fans", "Harry Potter Fans", "Anime Fans",
    ],
  },
  {
    label: "Sports Editions",
    niches: [
      "Sports Fans", "Cricket Fans", "Football Fans", "Basketball Fans",
    ],
  },
  {
    label: "Tech & Business",
    niches: [
      "Tech Fans", "Entrepreneurs", "Tesla Fans", "Apple Fans", "Startup Founders",
    ],
  },
  {
    label: "Fan Edition",
    niches: ["Fan Edition"],
  },
  {
    label: "Current Affairs",
    niches: [
      "News Lovers", "Political Junkies", "World Affairs", "India Today",
      "US Politics Fans", "Economy Watchers",
    ],
  },
];

const CELEBRITY_GROUPS: { label: string; names: string[] }[] = [
  {
    label: "Politicians & Leaders",
    names: ["Narendra Modi", "Barack Obama", "Donald Trump", "Vladimir Putin", "APJ Abdul Kalam"],
  },
  {
    label: "Entrepreneurs",
    names: ["Elon Musk", "Steve Jobs", "Jeff Bezos", "Bill Gates", "Ratan Tata", "Mukesh Ambani", "Warren Buffett", "Mark Zuckerberg"],
  },
  {
    label: "Cricket",
    names: ["Virat Kohli", "MS Dhoni", "Sachin Tendulkar", "Rohit Sharma", "Jasprit Bumrah"],
  },
  {
    label: "Football",
    names: ["Cristiano Ronaldo", "Lionel Messi", "Neymar", "Kylian Mbappé"],
  },
  {
    label: "Bollywood",
    names: ["Shah Rukh Khan", "Amitabh Bachchan", "Salman Khan", "Deepika Padukone", "Ranveer Singh"],
  },
  {
    label: "Global Stars",
    names: ["Taylor Swift", "BTS", "Michael Jackson", "Dwayne Johnson", "LeBron James", "Roger Federer"],
  },
];

const OPTION_LABELS = ["A", "B", "C", "D"];

// HostPanel — the admin dashboard for managing a live quiz show.
//
// Capabilities:
//   • Generate AI questions (Claude) for a chosen niche/topic
//   • Generate ElevenLabs voice audio for all questions at once
//   • Edit the show title and hook (catchy opener line)
//   • Add/replace/delete question images via Cloudinary URL
//   • Activate all questions so contestants can buzz
//   • Unreveal a previously-revealed answer (host mistake correction)
//   • Trigger OBS recording via the local record-server.mjs script
//     (polls http://localhost:4545 — must be running on the host machine)
//   • Replace a single question with a freshly generated one
//
// The panel is backed by both REST calls (for mutations) and a WebSocket
// connection (so question status badges update in real time as the show progresses).
export default function HostPanel() {
  return null; // DISABLED — Live Quiz Show Module
  // eslint-disable-next-line no-unreachable
  const { showId } = useParams<{ showId: string }>();
  const socketRef = useRef<Socket | null>(null);

  const [show, setShow]                   = useState<Show | null>(null);
  const [loading, setLoading]             = useState(true);
  const [generating, setGenerating]       = useState(false);      // AI question generation in progress
  const [generatingAudio, setGeneratingAudio] = useState(false);  // ElevenLabs voice generation in progress
  const [replacingId, setReplacingId]     = useState<number | null>(null); // question id being replaced
  const [lastTokens, setLastTokens]       = useState<{ input: number; output: number } | null>(null); // token usage from last generate call
  const [recordStatus, setRecordStatus]   = useState<"idle" | "recording" | "done" | "error">("idle");
  const recordPollRef = useRef<ReturnType<typeof setInterval> | null>(null); // polls record-server.mjs for status
  const [hookEdit, setHookEdit]           = useState(false);    // inline hook textarea visible
  const [hookDraft, setHookDraft]         = useState("");
  const [savingHook, setSavingHook]       = useState(false);
  const [titleEdit, setTitleEdit]         = useState(false);    // inline title input visible
  const [titleDraft, setTitleDraft]       = useState("");
  const [savingTitle, setSavingTitle]     = useState(false);
  const [lightboxUrl, setLightboxUrl]     = useState<string | null>(null); // expanded image overlay
  const [imageEditId, setImageEditId]     = useState<number | null>(null); // question whose image is being edited
  const [imageDraft, setImageDraft]       = useState("");

  // ── Generate-questions form state ──────────────────────────────────────────
  const [genCount, setGenCount]           = useState(5);                             // number of questions to generate
  const [genTopic, setGenTopic]           = useState("");                            // optional topic hint for Claude
  const [genNiche, setGenNiche]           = useState(NICHE_GROUPS[0]!.niches[0]!);  // target audience niche
  const [genCelebrity, setGenCelebrity]   = useState(CELEBRITY_GROUPS[0]!.names[0]!); // used only for Fan Edition
  const [genImageBased, setGenImageBased] = useState(false);                         // all questions should use visual identification

  // Fan Edition swaps the generic niche with "<Celebrity> Fans" so Claude generates
  // questions specifically about that celebrity rather than a broad topic.
  const isFanEdition    = genNiche === "Fan Edition";
  const effectiveNiche  = isFanEdition ? `${genCelebrity} Fans` : genNiche;

  const fetchShow = useCallback(() => {
    return fetch(`${API}/quiz/shows/${showId}`)
      .then((r) => r.json())
      .then(setShow);
  }, [showId]);

  useEffect(() => {
    fetchShow().finally(() => setLoading(false));
  }, [fetchShow]);

  useEffect(() => {
    const socket = io(API, { transports: ["websocket"] });
    socketRef.current = socket;
    socket.on("connect", () => socket.emit("join_show", { showId: Number(showId) }));
    return () => { socket.disconnect(); };
  }, [showId]);

  // Convenience wrapper for POST requests to /quiz/*.
  // Returns parsed JSON on success, or null (and shows an alert) on failure.
  async function post(path: string, body?: object) {
    const r = await fetch(`${API}/quiz${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) {
      const err = await r.json();
      alert(err.error ?? "Request failed");
      return null;
    }
    return r.json();
  }

  // Convenience wrapper for DELETE requests to /quiz/*.
  async function del(path: string) {
    const r = await fetch(`${API}/quiz${path}`, { method: "DELETE" });
    if (!r.ok) { const err = await r.json(); alert(err.error ?? "Delete failed"); }
  }

  async function handleGenerateAudio() {
    setGeneratingAudio(true);
    const result = await post(`/shows/${showId}/generate-audio`);
    await fetchShow();
    setGeneratingAudio(false);
    if (result) alert("✅ Audio generated for all questions! Open Autoplay now.");
  }

  async function handleGenerate() {
    setGenerating(true);
    const result = await post(`/shows/${showId}/questions/generate`, {
      count: genCount,
      topic_hint: genTopic || undefined,
      niche: effectiveNiche || undefined,
      is_image_based: effectiveNiche ? genImageBased : undefined,
    });
    if (result?.tokens) setLastTokens(result.tokens);
    setGenTopic("");
    await fetchShow();
    setGenerating(false);
  }

  async function handleActivateAll() {
    for (const q of show?.questions ?? []) {
      await post(`/shows/${showId}/questions/${q.id}/activate`);
    }
    await fetchShow();
  }

  async function handleUnreveal(questionId: number) {
    await post(`/shows/${showId}/questions/${questionId}/unreveal`);
    await fetchShow();
  }

  // Triggers OBS recording via the local record-server.mjs HTTP server (port 4545).
  // The recorder script launches a headless Chromium that opens /quiz/[showId]/autoplay?autostart=1,
  // waits for OBS to start rolling, then polls document.title for "QUIZ-READY" and "QUIZ-DONE"
  // signals from the AutoplayPage to know when to start and stop the recording.
  // After triggering, this handler polls /status every 2 s until the recording finishes.
  async function handleRecord() {
    const RECORDER = `http://localhost:4545`; // local record-server.mjs — not accessible remotely
    try {
      const res = await fetch(`${RECORDER}/record/${showId}`);
      if (!res.ok) {
        const err = await res.json();
        alert(err.error ?? "Recorder error");
        return;
      }
      setRecordStatus("recording");
      // Poll until the recorder reports "done" or "error" (typically a few minutes)
      recordPollRef.current = setInterval(async () => {
        try {
          const s = await fetch(`${RECORDER}/status/${showId}`).then((r) => r.json());
          if (s.status === "done" || s.status === "error") {
            clearInterval(recordPollRef.current!);
            recordPollRef.current = null;
            setRecordStatus(s.status);
            if (s.status === "done") alert(`✅ Reel saved!\n${s.file}`);
            else alert("❌ Recording failed — check the terminal running record-server.mjs");
          }
        } catch { /* server may not be reachable yet at the start of a long recording */ }
      }, 2000);
    } catch {
      // record-server.mjs is not running — remind the host to start it
      alert("❌ Could not reach recorder.\nRun:  node scripts/record-server.mjs");
    }
  }

  async function handleSaveTitle() {
    if (!titleDraft.trim()) return;
    setSavingTitle(true);
    await fetch(`${API}/quiz/shows/${showId}/title`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: titleDraft.trim() }),
    });
    await fetchShow();
    setTitleEdit(false);
    setSavingTitle(false);
  }

  async function handleSaveHook() {
    if (!hookDraft.trim()) return;
    setSavingHook(true);
    await fetch(`${API}/quiz/shows/${showId}/hook`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hook: hookDraft.trim() }),
    });
    await fetchShow();
    setHookEdit(false);
    setSavingHook(false);
  }

  async function handleDeleteQuestion(questionId: number) {
    await del(`/shows/${showId}/questions/${questionId}`);
    await fetchShow();
  }

  async function handleReplaceQuestion(questionId: number) {
    setReplacingId(questionId);
    const r = await fetch(`${API}/quiz/shows/${showId}/questions/${questionId}/replace`, { method: "POST" });
    if (!r.ok) { const err = await r.json(); alert(err.error ?? "Replace failed"); }
    await fetchShow();
    setReplacingId(null);
  }

  async function handleSaveImage(questionId: number, url: string) {
    await fetch(`${API}/quiz/shows/${showId}/questions/${questionId}/image`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_url: url || null }),
    });
    setImageEditId(null);
    setImageDraft("");
    await fetchShow();
  }

  if (loading) return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
      <p className="text-zinc-400">Loading…</p>
    </div>
  );

  if (!show) return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
      <p className="text-red-400">Show not found</p>
    </div>
  );

  return (
    <>
    <div className="min-h-screen bg-zinc-950 text-white">
      <div className="max-w-3xl mx-auto p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <p className="text-zinc-500 text-xs uppercase tracking-widest mb-1">Host Panel</p>
            {titleEdit ? (
              <div className="flex items-center gap-2">
                <input
                  className="bg-zinc-800 rounded-lg px-3 py-1.5 text-lg font-black border border-zinc-600 focus:outline-none focus:border-indigo-500"
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleSaveTitle(); if (e.key === "Escape") setTitleEdit(false); }}
                  autoFocus
                />
                <button onClick={handleSaveTitle} disabled={savingTitle} className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-xs font-bold disabled:opacity-50">
                  {savingTitle ? "…" : "Save"}
                </button>
                <button onClick={() => setTitleEdit(false)} className="px-3 py-1.5 rounded-lg bg-zinc-700 text-xs">Cancel</button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 group">
                  <h1 className="text-2xl font-black">{show.title}</h1>
                  <button
                    onClick={() => { setTitleDraft(show.title); setTitleEdit(true); }}
                    className="text-zinc-600 hover:text-zinc-300 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    ✎
                  </button>
                </div>
                {show.niche && (
                  <span className="mt-1 inline-block px-2.5 py-0.5 rounded-full bg-indigo-900/60 text-indigo-300 text-xs font-semibold">
                    {show.niche}
                  </span>
                )}
              </>
            )}
          </div>
          <div className="flex items-center gap-3">
            <a
              href={`/quiz/${showId}/autoplay`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-lg bg-indigo-900 text-indigo-300 text-sm hover:bg-indigo-800 transition-colors"
            >
              ▶ Autoplay ↗
            </a>
            <button
              onClick={handleRecord}
              disabled={recordStatus === "recording"}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors disabled:opacity-50 ${
                recordStatus === "recording" ? "bg-red-900 text-red-300 animate-pulse" :
                recordStatus === "done"      ? "bg-green-900 text-green-300" :
                recordStatus === "error"     ? "bg-red-900 text-red-300" :
                "bg-rose-700 hover:bg-rose-600 text-white"
              }`}
            >
              {recordStatus === "recording" ? "● Recording…" :
               recordStatus === "done"      ? "✓ Saved" :
               recordStatus === "error"     ? "✗ Failed" :
               "🎬 Record Reel"}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          {/* Hook */}
          {(show.hook || hookEdit) && (
            <div className="rounded-2xl bg-zinc-900 p-5">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xs uppercase tracking-widest text-zinc-500">Hook</h2>
                {!hookEdit && (
                  <button
                    onClick={() => { setHookDraft(show.hook ?? ""); setHookEdit(true); }}
                    className="text-xs text-indigo-400 hover:text-indigo-300"
                  >
                    Edit
                  </button>
                )}
              </div>
              {hookEdit ? (
                <div className="flex flex-col gap-2">
                  <textarea
                    className="w-full bg-zinc-800 rounded-xl px-4 py-3 text-sm border border-zinc-700 focus:outline-none focus:border-indigo-500 resize-none"
                    rows={3}
                    value={hookDraft}
                    onChange={(e) => setHookDraft(e.target.value)}
                  />
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => setHookEdit(false)}
                      className="px-4 py-1.5 rounded-lg bg-zinc-800 text-zinc-400 text-xs hover:bg-zinc-700"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveHook}
                      disabled={savingHook}
                      className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50"
                    >
                      {savingHook ? "Saving…" : "Save & Regen Audio"}
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-white text-sm font-semibold leading-relaxed">{show.hook}</p>
              )}
            </div>
          )}

          {/* Generate questions */}
          <div className="rounded-2xl bg-zinc-900 p-5">
            <h2 className="text-xs uppercase tracking-widest text-zinc-500 mb-4">Generate Questions</h2>

            {/* Row 1: Count */}
            <div className="flex gap-3 mb-3">
              <label className="flex items-center gap-2 text-sm text-zinc-400">
                Questions:
              </label>
              <select
                className="w-20 bg-zinc-800 rounded-lg px-3 py-2 text-sm border border-zinc-700 focus:outline-none focus:border-zinc-500"
                value={genCount}
                onChange={(e) => setGenCount(Number(e.target.value))}
              >
                {[1,2,3,4,5,6,7,8,10].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>

            {/* Row 2: Niche */}
            <div className="mb-3">
              <select
                className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-sm border border-zinc-700 focus:outline-none focus:border-zinc-500"
                value={genNiche}
                onChange={(e) => setGenNiche(e.target.value)}
              >
                <option value="">— No niche (classic mode) —</option>
                {NICHE_GROUPS.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.niches.map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {/* Row 2b: Celebrity picker (Fan Edition only) */}
            {isFanEdition && (
              <div className="mb-3">
                <select
                  className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-sm border border-indigo-700 focus:outline-none focus:border-indigo-500"
                  value={genCelebrity}
                  onChange={(e) => setGenCelebrity(e.target.value)}
                >
                  {CELEBRITY_GROUPS.map((group) => (
                    <optgroup key={group.label} label={group.label}>
                      {group.names.map((name) => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <p className="text-indigo-400 text-xs mt-1.5 px-1">
                  Niche → <strong>{effectiveNiche}</strong>
                </p>
              </div>
            )}

            {/* Row 3: Image-based toggle */}
            {genNiche && (
              <label className="flex items-center gap-3 mb-3 cursor-pointer select-none">
                <div
                  onClick={() => setGenImageBased((v) => !v)}
                  className={`w-10 h-6 rounded-full transition-colors relative flex-shrink-0 ${genImageBased ? "bg-indigo-600" : "bg-zinc-700"}`}
                >
                  <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${genImageBased ? "translate-x-5" : "translate-x-1"}`} />
                </div>
                <span className="text-sm text-zinc-300">Image-based questions (all visual ID)</span>
              </label>
            )}

            {/* Row 4: Topic hint */}
            <input
              className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-sm mb-3 border border-zinc-700 focus:outline-none focus:border-zinc-500"
              placeholder="Topic hint (optional) — e.g. Indian history, 2024 elections"
              value={genTopic}
              onChange={(e) => setGenTopic(e.target.value)}
            />

            <button
              onClick={handleGenerate}
              disabled={generating}
              className={`w-full py-2 rounded-lg text-sm font-bold transition-colors disabled:opacity-50 ${
                effectiveNiche ? "bg-indigo-600 hover:bg-indigo-700" : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              {generating
                ? (effectiveNiche ? "Generating + recording hook…" : "Generating…")
                : (effectiveNiche ? `Generate Reel (${effectiveNiche})` : "Generate Questions")}
            </button>
            {lastTokens && (
              <p className="text-zinc-500 text-xs mt-2 text-right">
                Last call — in: <span className="text-zinc-300">{lastTokens.input.toLocaleString()}</span> · out: <span className="text-zinc-300">{lastTokens.output.toLocaleString()}</span> tokens
              </p>
            )}
          </div>

          {/* Question list */}
          <div className="rounded-2xl bg-zinc-900 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs uppercase tracking-widest text-zinc-500">
                Questions ({show.questions.length})
              </h2>
              {show.questions.length > 0 && (
                <div className="flex gap-2">
                  <button
                    onClick={handleActivateAll}
                    className="px-4 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold transition-colors"
                  >
                    ✓ Activate All
                  </button>
                  <button
                    onClick={handleGenerateAudio}
                    disabled={generatingAudio}
                    className="px-4 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold transition-colors disabled:opacity-50"
                  >
                    {generatingAudio ? "Recording voices…" : "🎙 Generate Audio for All"}
                  </button>
                </div>
              )}
            </div>
            {show.questions.length === 0 && (
              <p className="text-zinc-600 text-sm">Generate questions above to get started.</p>
            )}
            <div className="flex flex-col gap-3">
              {show.questions.map((q) => (
                <div
                  key={q.id}
                  className={`rounded-xl p-4 transition-all duration-300 ${
                    q.status === "ACTIVE"
                      ? "bg-blue-900/30 border border-blue-600/50"
                      : q.status === "BUZZED"
                      ? "bg-orange-900/30 border border-orange-600/50"
                      : q.status === "REVEALED"
                      ? "bg-zinc-800/50 border border-zinc-700/30 opacity-60"
                      : "bg-zinc-800 border border-zinc-700/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-zinc-500 text-xs">Q{q.order_index + 1}</span>
                        <span className="text-blue-400 text-xs">{GENRE_LABEL[q.genre]}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          q.status === "ACTIVE" ? "bg-green-900 text-green-400" :
                          q.status === "BUZZED" ? "bg-orange-900 text-orange-400" :
                          q.status === "REVEALED" ? "bg-zinc-700 text-zinc-500" :
                          "bg-zinc-700 text-zinc-400"
                        }`}>
                          {q.status}
                        </span>
                      </div>
                      <p className="text-white text-sm font-semibold mb-2">{q.question_text}</p>
                      {/* Image management */}
                      {q.image_url && imageEditId !== q.id && (
                        <div className="relative inline-block mt-1">
                          <img
                            src={q.image_url}
                            alt=""
                            className="h-20 rounded-lg object-cover cursor-pointer"
                            onClick={() => setLightboxUrl(q.image_url!)}
                          />
                          <div className="flex gap-1 mt-1">
                            <button
                              onClick={() => { setImageEditId(q.id); setImageDraft(""); }}
                              className="text-xs px-2 py-0.5 rounded bg-zinc-700 hover:bg-zinc-600 text-zinc-300"
                            >Replace</button>
                            <button
                              onClick={() => handleSaveImage(q.id, "")}
                              className="text-xs px-2 py-0.5 rounded bg-red-900/60 hover:bg-red-800 text-red-400"
                            >Delete</button>
                          </div>
                        </div>
                      )}
                      {!q.image_url && imageEditId !== q.id && (
                        <button
                          onClick={() => { setImageEditId(q.id); setImageDraft(""); }}
                          className="text-xs px-2 py-0.5 rounded bg-zinc-700 hover:bg-zinc-600 text-zinc-400 mt-1"
                        >+ Add image</button>
                      )}
                      {imageEditId === q.id && (
                        <div className="flex gap-2 mt-2">
                          <input
                            autoFocus
                            className="flex-1 bg-zinc-900 border border-zinc-600 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-[#6c47ff]"
                            placeholder="Paste image URL (Cloudinary, etc.)"
                            value={imageDraft}
                            onChange={(e) => setImageDraft(e.target.value)}
                            onKeyDown={(e) => { if (e.key === "Enter") handleSaveImage(q.id, imageDraft); if (e.key === "Escape") setImageEditId(null); }}
                          />
                          <button onClick={() => handleSaveImage(q.id, imageDraft)} className="text-xs px-3 py-1 rounded bg-[#6c47ff] hover:bg-[#5a38e0] text-white font-bold">Save</button>
                          <button onClick={() => setImageEditId(null)} className="text-xs px-2 py-1 rounded bg-zinc-700 text-zinc-400">Cancel</button>
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      {q.status === "REVEALED" && (
                        <button
                          onClick={() => handleUnreveal(q.id)}
                          className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-xs font-bold transition-colors"
                        >
                          Unreveal
                        </button>
                      )}
                      <button
                        onClick={() => handleReplaceQuestion(q.id)}
                        disabled={replacingId === q.id}
                        className="px-3 py-1.5 rounded-lg bg-amber-700/60 hover:bg-amber-700 text-amber-300 text-xs transition-colors disabled:opacity-50"
                      >
                        {replacingId === q.id ? "Replacing…" : "Replace"}
                      </button>
                      <button
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="px-3 py-1.5 rounded-lg bg-red-900/60 hover:bg-red-800 text-red-400 text-xs transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {/* Options — correct answer highlighted */}
                  <div className="grid grid-cols-2 gap-2">
                    {q.options.map((opt: string, i: number) => {
                      const isCorrect = i === q.correct_index;
                      return (
                        <div
                          key={i}
                          className={`flex items-center gap-2 p-2 rounded-lg text-xs ${
                            isCorrect ? "bg-green-900/30 text-green-400" : "bg-zinc-900/50 text-zinc-500"
                          }`}
                        >
                          <span className={`font-black w-4 h-4 rounded flex items-center justify-center flex-shrink-0 text-[10px] ${
                            isCorrect ? "bg-green-700 text-white" : "bg-zinc-700 text-zinc-400"
                          }`}>
                            {OPTION_LABELS[i]}
                          </span>
                          {opt}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>

    {/* Lightbox */}
    {lightboxUrl && (
      <div
        className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-6"
        onClick={() => setLightboxUrl(null)}
      >
        <img src={lightboxUrl} alt="" className="max-w-full max-h-full rounded-xl object-contain" />
      </div>
    )}
    </>
  );
}
