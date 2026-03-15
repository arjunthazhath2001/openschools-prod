"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { io, type Socket } from "socket.io-client";

const API = process.env.NEXT_PUBLIC_API_URL!;

type Contestant = { id: number; name: string; username: string; plain_password: string | null; side: "LEFT" | "RIGHT"; score: number };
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
type Show = { id: number; title: string; status: string; host_token: string; contestants: Contestant[]; questions: QuizQuestion[] };
type BuzzWinner = { contestantId: number; side: "LEFT" | "RIGHT"; name: string; delta_ms: number; questionId: number };
type SecondChance = { questionId: number; contestantId: number; name: string; side: "LEFT" | "RIGHT" };

const GENRES = [
  "CURRENT_AFFAIRS","SCIENCE","HISTORY","SPORTS","GEOGRAPHY",
  "GENERAL_KNOWLEDGE","TECHNOLOGY","ENTERTAINMENT","LITERATURE","MATHEMATICS",
];
const GENRE_LABEL: Record<string, string> = {
  CURRENT_AFFAIRS: "Current Affairs", SCIENCE: "Science", HISTORY: "History",
  SPORTS: "Sports", GEOGRAPHY: "Geography", GENERAL_KNOWLEDGE: "General Knowledge",
  TECHNOLOGY: "Technology", ENTERTAINMENT: "Entertainment", LITERATURE: "Literature",
  MATHEMATICS: "Mathematics",
};
const OPTION_LABELS = ["A", "B", "C", "D"];

function CredRow({ label, value, masked = false }: { label: string; value: string; masked?: boolean }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    if (masked) return;
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  return (
    <div className="flex items-center gap-2">
      <span className="text-zinc-500 text-xs w-16 flex-shrink-0">{label}</span>
      <code className="flex-1 text-xs bg-zinc-700 rounded px-2 py-1 text-zinc-200 truncate">{value}</code>
      <button
        onClick={copy}
        disabled={masked}
        className="text-xs px-2 py-1 rounded bg-zinc-600 hover:bg-zinc-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex-shrink-0"
      >
        {copied ? "✓" : "Copy"}
      </button>
    </div>
  );
}

export default function HostPanel() {
  const { showId } = useParams<{ showId: string }>();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const socketRef = useRef<Socket | null>(null);

  const [show, setShow] = useState<Show | null>(null);
  const [buzzWinner, setBuzzWinner] = useState<BuzzWinner | null>(null);
  // buzzConfirmedId is set once the server's background DB write completes.
  // The ✓/✗ buttons are only shown after this — it arrives ~20–50ms after buzz_winner.
  const [buzzConfirmedId, setBuzzConfirmedId] = useState<number | null>(null);
  // buzzQuestionId tracks which question was buzzed — set from buzz_winner (not from DB status
  // which may lag behind the in-memory broadcast by ~50ms).
  const [buzzQuestionId, setBuzzQuestionId] = useState<number | null>(null);
  const [secondChance, setSecondChance] = useState<SecondChance | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const coverRevealedRef = useRef(false);
  const showRef = useRef<Show | null>(null);
  useEffect(() => { showRef.current = show; }, [show]);

  // Generate form state
  const [genGenre, setGenGenre] = useState("CURRENT_AFFAIRS");
  const [genCount, setGenCount] = useState(5);
  const [genTopic, setGenTopic] = useState("");

  // Add contestant form
  const [ctName, setCtName] = useState("");
  const [ctUsername, setCtUsername] = useState("");
  const [ctPassword, setCtPassword] = useState("");
  const [ctSide, setCtSide] = useState<"LEFT" | "RIGHT">("LEFT");
  const [addingContestant, setAddingContestant] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editUsername, setEditUsername] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editingNameId, setEditingNameId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [savingName, setSavingName] = useState(false);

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

    socket.on("connect", () => {
      socket.emit("join_show", { showId: Number(showId) });
    });

    socket.on("buzz_winner", (data: BuzzWinner) => {
      console.log("[host] buzz_winner received", data);
      setBuzzWinner(data);
      setBuzzConfirmedId(null);
      setBuzzQuestionId(data.questionId);
      console.log("[host] buzzQuestionId set to", data.questionId);
      setSecondChance(null);
      fetchShow();
    });

    socket.on("buzz_confirmed", ({ buzzId }: { buzzId: number }) => {
      console.log("[host] buzz_confirmed received buzzId=", buzzId);
      setBuzzConfirmedId(buzzId);
    });

    socket.on("buzz_cancelled", () => {
      console.log("[host] buzz_cancelled received");
      setBuzzWinner(null);
      setBuzzConfirmedId(null);
      setBuzzQuestionId(null);
    });

    socket.on("second_chance_active", (data: SecondChance) => {
      console.log("[host] second_chance_active received", data);
      setBuzzWinner(null);
      setBuzzConfirmedId(null);
      setSecondChance(data);
    });

    socket.on("scores_update", () => fetchShow());

    return () => { socket.disconnect(); };
  }, [showId, fetchShow]);

  // Spacebar → cover reveal + activate first pending question (mirrors stream widget)
  useEffect(() => {
    function handleSpace(e: KeyboardEvent) {
      if (e.code !== "Space") return;
      if (coverRevealedRef.current) return;
      // Ignore spacebar if user is typing in an input/textarea/select
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
      coverRevealedRef.current = true;
      socketRef.current?.emit("cover_reveal", { showId: Number(showId) });
      // Activate the first PENDING question
      const currentShow = showRef.current;
      const firstPending = currentShow?.questions.find((q) => q.status === "PENDING");
      if (firstPending) {
        fetch(`${API}/quiz/shows/${showId}/questions/${firstPending.id}/activate`, { method: "POST" })
          .then(() => fetchShow());
      }
    }
    window.addEventListener("keydown", handleSpace);
    return () => window.removeEventListener("keydown", handleSpace);
  }, [showId, fetchShow]);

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

  async function del(path: string) {
    const r = await fetch(`${API}/quiz${path}`, { method: "DELETE" });
    if (!r.ok) { const err = await r.json(); alert(err.error ?? "Delete failed"); }
  }

  async function handleAddContestant() {
    if (!ctName || !ctUsername || !ctPassword) return;
    setAddingContestant(true);
    await post(`/shows/${showId}/contestants`, {
      name: ctName, username: ctUsername, password: ctPassword, side: ctSide,
    });
    setCtName(""); setCtUsername(""); setCtPassword("");
    await fetchShow();
    setAddingContestant(false);
  }

  async function handleUpdateName(contestantId: number) {
    if (!editName.trim()) return;
    setSavingName(true);
    await fetch(`${API}/quiz/shows/${showId}/contestants/${contestantId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName.trim() }),
    });
    setEditingNameId(null);
    setEditName("");
    await fetchShow();
    setSavingName(false);
  }

  async function handleUpdateContestant(contestantId: number) {
    if (!editUsername || !editPassword) return;
    setSavingEdit(true);
    await fetch(`${API}/quiz/shows/${showId}/contestants/${contestantId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: editUsername, password: editPassword }),
    });
    setEditingId(null);
    setEditUsername(""); setEditPassword("");
    await fetchShow();
    setSavingEdit(false);
  }

  async function handleGenerate() {
    setGenerating(true);
    setBuzzWinner(null);
    await post(`/shows/${showId}/questions/generate`, {
      genre: genGenre, count: genCount, topic_hint: genTopic || undefined,
    });
    setGenTopic("");
    await fetchShow();
    setGenerating(false);
  }

  async function handleActivate(questionId: number) {
    setBuzzWinner(null);
    await post(`/shows/${showId}/questions/${questionId}/activate`);
    await fetchShow();
  }

  async function handleReveal(questionId: number) {
    await post(`/shows/${showId}/questions/${questionId}/reveal`);
    await fetchShow();
  }

  async function handleUnreveal(questionId: number) {
    await post(`/shows/${showId}/questions/${questionId}/unreveal`);
    await fetchShow();
  }

  async function handleMarkQuestion(questionId: number, isCorrect: boolean) {
    console.log("[host] handleMarkQuestion called questionId=", questionId, "isCorrect=", isCorrect);
    setBuzzWinner(null);
    setBuzzConfirmedId(null);
    setBuzzQuestionId(null);
    setSecondChance(null);
    const result = await post(`/shows/${showId}/questions/${questionId}/mark`, { is_correct: isCorrect });
    console.log("[host] handleMarkQuestion API result=", result);
    await fetchShow();
  }

  async function handleMarkResult(buzzId: number, isCorrect: boolean) {
    // Clear immediately so the buzz panel disappears before fetchShow completes
    setBuzzWinner(null);
    setBuzzConfirmedId(null);
    setBuzzQuestionId(null);
    setSecondChance(null);
    await post(`/shows/${showId}/buzzes/${buzzId}/result`, { is_correct: isCorrect });
    await fetchShow();
  }

  async function handleMarkSecondChance(questionId: number, contestantId: number, isCorrect: boolean) {
    setSecondChance(null);
    setBuzzWinner(null);
    setBuzzConfirmedId(null);
    await post(`/shows/${showId}/questions/${questionId}/second-chance`, { contestant_id: contestantId, is_correct: isCorrect });
    await fetchShow();
  }

  async function handleEndShow() {
    if (!confirm("End the show and declare a winner?")) return;
    await post(`/shows/${showId}/end`);
    await fetchShow();
  }

  async function handleDeleteQuestion(questionId: number) {
    await del(`/shows/${showId}/questions/${questionId}`);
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
    <div className="min-h-screen bg-zinc-950 text-white">
      <div className="max-w-5xl mx-auto p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <p className="text-zinc-500 text-xs uppercase tracking-widest mb-1">Host Panel</p>
            <h1 className="text-2xl font-black">{show.title}</h1>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={`/quiz/${showId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 text-sm hover:bg-zinc-700 transition-colors"
            >
              Stream Widget ↗
            </a>
            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
              show.status === "LOBBY" ? "bg-zinc-800 text-zinc-400" :
              show.status === "ACTIVE" ? "bg-green-900 text-green-400" :
              "bg-zinc-800 text-zinc-600"
            }`}>
              {show.status}
            </span>
            {show.status !== "FINISHED" && (
              <button
                onClick={handleEndShow}
                className="px-4 py-2 rounded-lg bg-red-900 text-red-300 text-sm hover:bg-red-800 transition-colors"
              >
                End Show
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6">
          {/* Left column — contestants + scores */}
          <div className="col-span-1 flex flex-col gap-6">
            {/* Scores */}
            <div className="rounded-2xl bg-zinc-900 p-5">
              <h2 className="text-xs uppercase tracking-widest text-zinc-500 mb-4">Contestants</h2>
              {show.contestants.length === 0 && (
                <p className="text-zinc-600 text-sm">No contestants yet</p>
              )}
              {show.contestants.map((c) => (
                <div key={c.id} className={`mb-3 p-3 rounded-xl ${
                  buzzWinner?.contestantId === c.id ? "bg-orange-900/30 border border-orange-600/50" : "bg-zinc-800"
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      {editingNameId === c.id ? (
                        <input
                          autoFocus
                          className="bg-zinc-700 rounded px-2 py-1 text-sm text-white placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-blue-500 w-full"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") handleUpdateName(c.id); if (e.key === "Escape") { setEditingNameId(null); setEditName(""); } }}
                        />
                      ) : (
                        <div>
                          <p className="font-bold text-sm">{c.name}</p>
                          <p className="text-zinc-500 text-xs">{c.side}</p>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                      {editingNameId === c.id ? (
                        <>
                          <button onClick={() => handleUpdateName(c.id)} disabled={savingName} className="text-xs px-2 py-1 rounded bg-green-700 hover:bg-green-600 disabled:opacity-40 transition-colors">{savingName ? "…" : "Save"}</button>
                          <button onClick={() => { setEditingNameId(null); setEditName(""); }} className="text-xs px-2 py-1 rounded bg-zinc-600 hover:bg-zinc-500 transition-colors">✕</button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => { setEditingNameId(c.id); setEditName(c.name); }} className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors" title="Edit name">✎</button>
                          <p className="text-2xl font-black">{c.score}</p>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Buzz status */}
            {buzzWinner && (
              <div className="rounded-2xl bg-orange-900/20 border border-orange-600/40 p-5">
                <h2 className="text-xs uppercase tracking-widest text-orange-400 mb-3">Buzzed!</h2>
                <p className="font-black text-lg">{buzzWinner.name}</p>
                <p className="text-zinc-400 text-sm mt-1">
                  {buzzWinner.delta_ms < 1000
                    ? `${buzzWinner.delta_ms.toFixed(0)}ms`
                    : `${(buzzWinner.delta_ms / 1000).toFixed(2)}s`}
                </p>
                {buzzConfirmedId !== null ? (
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => handleMarkResult(buzzConfirmedId, true)}
                      className="flex-1 py-2 rounded-lg bg-green-700 hover:bg-green-600 text-sm font-bold transition-colors"
                    >
                      ✓ Correct
                    </button>
                    <button
                      onClick={() => handleMarkResult(buzzConfirmedId, false)}
                      className="flex-1 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-sm font-bold transition-colors"
                    >
                      ✗ Wrong
                    </button>
                  </div>
                ) : buzzWinner && (
                  <p className="text-zinc-500 text-xs mt-3">Confirming…</p>
                )}
              </div>
            )}

            {/* Second chance panel */}
            {secondChance && (
              <div className="rounded-2xl bg-purple-900/20 border border-purple-600/40 p-5">
                <h2 className="text-xs uppercase tracking-widest text-purple-400 mb-3">2nd Chance</h2>
                <p className="font-black text-lg">{secondChance.name}</p>
                <p className="text-zinc-400 text-sm mt-1">{secondChance.side} • no buzz needed</p>
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={() => handleMarkSecondChance(secondChance.questionId, secondChance.contestantId, true)}
                    className="flex-1 py-2 rounded-lg bg-green-700 hover:bg-green-600 text-sm font-bold transition-colors"
                  >
                    ✓ Correct
                  </button>
                  <button
                    onClick={() => handleMarkSecondChance(secondChance.questionId, secondChance.contestantId, false)}
                    className="flex-1 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-sm font-bold transition-colors"
                  >
                    ✗ Wrong
                  </button>
                </div>
              </div>
            )}

            {/* Add contestant */}
            {show.contestants.length < 2 && show.status === "LOBBY" && (
              <div className="rounded-2xl bg-zinc-900 p-5">
                <h2 className="text-xs uppercase tracking-widest text-zinc-500 mb-4">Add Contestant</h2>
                <input
                  className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-sm mb-2 border border-zinc-700 focus:outline-none focus:border-zinc-500"
                  placeholder="Name"
                  value={ctName}
                  onChange={(e) => setCtName(e.target.value)}
                />
                <input
                  className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-sm mb-2 border border-zinc-700 focus:outline-none focus:border-zinc-500"
                  placeholder="Username"
                  value={ctUsername}
                  onChange={(e) => setCtUsername(e.target.value)}
                />
                <input
                  className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-sm mb-2 border border-zinc-700 focus:outline-none focus:border-zinc-500"
                  placeholder="Password"
                  value={ctPassword}
                  onChange={(e) => setCtPassword(e.target.value)}
                />
                <select
                  className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-sm mb-3 border border-zinc-700 focus:outline-none focus:border-zinc-500"
                  value={ctSide}
                  onChange={(e) => setCtSide(e.target.value as "LEFT" | "RIGHT")}
                >
                  <option value="LEFT">LEFT</option>
                  <option value="RIGHT">RIGHT</option>
                </select>
                <button
                  onClick={handleAddContestant}
                  disabled={addingContestant || !ctName || !ctUsername || !ctPassword}
                  className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-sm font-bold transition-colors disabled:opacity-50"
                >
                  {addingContestant ? "Adding…" : "Add Contestant"}
                </button>
              </div>
            )}

            {/* Contestant credentials */}
            {show.contestants.length > 0 && (
              <div className="rounded-2xl bg-zinc-900 p-5">
                <h2 className="text-xs uppercase tracking-widest text-zinc-500 mb-3">Credentials</h2>
                {show.contestants.map((c) => {
                  const pwd = c.plain_password ?? "••••••••";
                  const loginUrl = `${window.location.origin}/quiz/${showId}/contestant`;
                  const shareText = `OpenSchools Quiz\nURL: ${loginUrl}\nUsername: ${c.username}\nPassword: ${pwd}`;
                  return (
                    <div key={c.id} className="mb-4 p-3 rounded-xl bg-zinc-800">
                      <p className="text-xs font-bold text-zinc-300 mb-2">{c.name} <span className="text-zinc-500">({c.side})</span></p>
                      <div className="flex flex-col gap-1.5">
                        <CredRow label="URL" value={loginUrl} />
                        <CredRow label="Username" value={c.username} />
                        <CredRow label="Password" value={pwd} masked={!c.plain_password} />
                        <div className="flex gap-2 mt-1">
                          <button
                            onClick={() => navigator.clipboard.writeText(shareText)}
                            className="flex-1 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-bold transition-colors"
                          >
                            Copy for WhatsApp
                          </button>
                          <button
                            onClick={() => { setEditingId(c.id); setEditUsername(c.username); setEditPassword(""); }}
                            className="py-1.5 px-3 rounded-lg bg-zinc-600 hover:bg-zinc-500 text-xs font-bold transition-colors"
                          >
                            Edit
                          </button>
                        </div>
                        {editingId === c.id && (
                          <div className="mt-2 flex flex-col gap-1.5 border-t border-zinc-600 pt-2">
                            <input
                              className="bg-zinc-700 rounded px-2 py-1.5 text-xs text-white placeholder-zinc-400 focus:outline-none"
                              placeholder="New username"
                              value={editUsername}
                              onChange={(e) => setEditUsername(e.target.value)}
                            />
                            <input
                              type="password"
                              className="bg-zinc-700 rounded px-2 py-1.5 text-xs text-white placeholder-zinc-400 focus:outline-none"
                              placeholder="New password"
                              value={editPassword}
                              onChange={(e) => setEditPassword(e.target.value)}
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleUpdateContestant(c.id)}
                                disabled={savingEdit || !editUsername || !editPassword}
                                className="flex-1 py-1.5 rounded-lg bg-green-700 hover:bg-green-600 disabled:opacity-40 text-xs font-bold transition-colors"
                              >
                                {savingEdit ? "Saving…" : "Save"}
                              </button>
                              <button
                                onClick={() => { setEditingId(null); setEditUsername(""); setEditPassword(""); }}
                                className="py-1.5 px-3 rounded-lg bg-zinc-600 hover:bg-zinc-500 text-xs transition-colors"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right column — questions */}
          <div className="col-span-2 flex flex-col gap-6">
            {/* Generate questions */}
            <div className="rounded-2xl bg-zinc-900 p-5">
              <h2 className="text-xs uppercase tracking-widest text-zinc-500 mb-4">Generate Questions</h2>
              <div className="flex gap-3 mb-3">
                <select
                  className="flex-1 bg-zinc-800 rounded-lg px-3 py-2 text-sm border border-zinc-700 focus:outline-none focus:border-zinc-500"
                  value={genGenre}
                  onChange={(e) => setGenGenre(e.target.value)}
                >
                  {GENRES.map((g) => (
                    <option key={g} value={g}>{GENRE_LABEL[g]}</option>
                  ))}
                </select>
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
              <input
                className="w-full bg-zinc-800 rounded-lg px-3 py-2 text-sm mb-3 border border-zinc-700 focus:outline-none focus:border-zinc-500"
                placeholder="Topic hint (optional) — e.g. Indian history, 2024 elections"
                value={genTopic}
                onChange={(e) => setGenTopic(e.target.value)}
              />
              <button
                onClick={handleGenerate}
                disabled={generating}
                className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-sm font-bold transition-colors disabled:opacity-50"
              >
                {generating ? "Generating…" : "Generate Questions"}
              </button>
            </div>

            {/* Question list */}
            <div className="rounded-2xl bg-zinc-900 p-5">
              <h2 className="text-xs uppercase tracking-widest text-zinc-500 mb-4">
                Questions ({show.questions.length})
              </h2>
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
                        <div className="flex items-center gap-2">
                          {q.image_url && (
                            <img src={q.image_url} alt="" className="w-8 h-8 rounded-md object-cover flex-shrink-0" />
                          )}
                          <p className="text-white text-sm font-semibold">{q.question_text}</p>
                        </div>
                      </div>
                      <div className="flex gap-2 flex-shrink-0">
                        {q.status === "PENDING" && (
                          <>
                            <button
                              onClick={() => handleActivate(q.id)}
                              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-bold transition-colors"
                            >
                              Activate
                            </button>
                            <button
                              onClick={() => handleDeleteQuestion(q.id)}
                              className="px-3 py-1.5 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-xs transition-colors"
                            >
                              ✕
                            </button>
                          </>
                        )}
                        {q.status === "REVEALED" && (
                          <button
                            onClick={() => handleUnreveal(q.id)}
                            className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-xs font-bold transition-colors"
                          >
                            Unreveal
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Options */}
                    {q.id === buzzQuestionId && (
                      <p className="text-orange-400 text-xs mb-1.5 font-semibold">↓ Click the option the contestant answered</p>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      {q.options.map((opt: string, i: number) => {
                        const isClickable = q.id === buzzQuestionId;
                        const isCorrect = i === q.correct_index;
                        return (
                          <div
                            key={i}
                            onClick={isClickable ? () => handleMarkQuestion(q.id, i === q.correct_index) : undefined}
                            className={`flex items-center gap-2 p-2 rounded-lg text-xs transition-all ${
                              isClickable
                                ? "cursor-pointer hover:ring-2 hover:ring-white/30 hover:brightness-125 active:scale-95"
                                : ""
                            } ${
                              isCorrect
                                ? "bg-green-900/30 text-green-400"
                                : "bg-zinc-900/50 text-zinc-500"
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
    </div>
  );
}
