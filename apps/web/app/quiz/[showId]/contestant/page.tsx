"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { io, type Socket } from "socket.io-client";

const API = process.env.NEXT_PUBLIC_API_URL!;

type QuizQuestion = {
  id: number;
  question_text: string;
  options: string[];
  genre: string;
  order_index: number;
  image_url?: string | null;
};
type BuzzWinner = { buzzId: number; contestantId: number; side: "LEFT" | "RIGHT"; name: string; delta_ms: number };
type ContestantSession = { id: number; name: string; side: "LEFT" | "RIGHT"; show_id: number; session_token: string };

const OPTION_LABELS = ["A", "B", "C", "D"];

export default function ContestantPage() {
  const { showId } = useParams<{ showId: string }>();
  const socketRef = useRef<Socket | null>(null);

  const [session, setSession] = useState<ContestantSession | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [buzzWinner, setBuzzWinner] = useState<BuzzWinner | null>(null);
  const [revealedIndex, setRevealedIndex] = useState<number | null>(null);
  const [hasBuzzed, setHasBuzzed] = useState(false);
  const [showEnded, setShowEnded] = useState(false);
  const [activatedAt, setActivatedAt] = useState<number | null>(null);

  // Restore session from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(`quiz_session_${showId}`);
    if (stored) {
      try { setSession(JSON.parse(stored)); } catch {}
    }
  }, [showId]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError("");
    const r = await fetch(`${API}/quiz/shows/${showId}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!r.ok) {
      const err = await r.json();
      setLoginError(err.error ?? "Invalid credentials");
      setLoggingIn(false);
      return;
    }
    const data: ContestantSession = await r.json();
    localStorage.setItem(`quiz_session_${showId}`, JSON.stringify(data));
    setSession(data);
    setLoggingIn(false);
  }

  // WebSocket — only after logged in
  useEffect(() => {
    if (!session) return;

    const socket = io(API, { transports: ["websocket"] });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("join_show", {
        showId: Number(showId),
        session_token: session.session_token,
      });
    });

    socket.on("question_active", ({ question: q, activated_at }: { question: QuizQuestion; activated_at: string }) => {
      setQuestion(q);
      setBuzzWinner(null);
      setRevealedIndex(null);
      setHasBuzzed(false);
      setActivatedAt(new Date(activated_at).getTime());
    });

    socket.on("buzz_winner", (data: BuzzWinner) => {
      setBuzzWinner(data);
    });

    socket.on("buzz_ack", ({ is_winner }: { is_winner: boolean; delta_ms: number }) => {
      if (!is_winner) setHasBuzzed(true); // still show feedback even if not winner
    });

    socket.on("question_revealed", ({ correct_index }: { correct_index: number }) => {
      setRevealedIndex(correct_index);
    });

    socket.on("show_ended", () => {
      setShowEnded(true);
    });

    return () => { socket.disconnect(); };
  }, [session, showId]);

  // Spacebar listener
  useEffect(() => {
    if (!session || !question) return;
    const canBuzz = !hasBuzzed && !buzzWinner && question;

    function handleKey(e: KeyboardEvent) {
      if (e.code === "Space" && canBuzz) {
        e.preventDefault();
        buzz();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  });

  function buzz() {
    if (!question || hasBuzzed || buzzWinner || !socketRef.current) return;
    setHasBuzzed(true);
    socketRef.current.emit("buzz", { questionId: question.id });
  }

  // ── LOGIN SCREEN ──────────────────────────────────────────────────────────
  if (!session) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-2 mb-8 justify-center">
            <div className="w-8 h-8 rounded-lg bg-[#6c47ff] flex items-center justify-center">
              <span className="text-white text-xs font-black">OS</span>
            </div>
            <span className="text-white font-bold tracking-wide">OpenSchools Quiz</span>
          </div>

          <form onSubmit={handleLogin} className="bg-zinc-900 rounded-2xl p-6 flex flex-col gap-4">
            <h1 className="text-white text-xl font-black text-center">Join Show</h1>
            {loginError && (
              <p className="text-red-400 text-sm text-center">{loginError}</p>
            )}
            <input
              className="bg-zinc-800 rounded-xl px-4 py-3 text-white text-sm border border-zinc-700 focus:outline-none focus:border-[#6c47ff]"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoCapitalize="none"
              autoCorrect="off"
              required
            />
            <input
              type="password"
              className="bg-zinc-800 rounded-xl px-4 py-3 text-white text-sm border border-zinc-700 focus:outline-none focus:border-[#6c47ff]"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="submit"
              disabled={loggingIn}
              className="py-3 rounded-xl bg-[#6c47ff] hover:bg-[#5a38e0] text-white font-bold transition-colors disabled:opacity-50"
            >
              {loggingIn ? "Joining…" : "Join"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ── SHOW ENDED ────────────────────────────────────────────────────────────
  if (showEnded) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-6 px-4">
        <div className="text-6xl">🏆</div>
        <h1 className="text-white text-2xl font-black">Show Ended!</h1>
        <p className="text-zinc-400 text-sm">Thanks for participating, {session.name}!</p>
      </div>
    );
  }

  const canBuzz = !!question && !hasBuzzed && !buzzWinner;

  // ── GAME SCREEN ───────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-black flex flex-col" style={{ maxWidth: 480, margin: "0 auto" }}>
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-8 pb-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#6c47ff] flex items-center justify-center">
            <span className="text-white text-xs font-black">OS</span>
          </div>
          <span className="text-white font-bold text-sm">OpenSchools</span>
        </div>
        <div className="text-right">
          <p className="text-white font-black text-sm">{session.name}</p>
          <p className="text-zinc-500 text-xs">{session.side} side</p>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col px-5">
        {!question && (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-zinc-900 flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">⏳</span>
              </div>
              <p className="text-zinc-400 text-sm">Waiting for the host to start…</p>
            </div>
          </div>
        )}

        {question && (
          <>
            {/* Question */}
            {question.image_url && (
              <div className="rounded-2xl overflow-hidden mb-3 mt-4" style={{ height: 200 }}>
                <img
                  src={question.image_url}
                  alt="Question image"
                  className="w-full h-full object-cover object-top"
                />
              </div>
            )}

            <div
              className={`rounded-2xl p-5 mb-5 ${!question.image_url ? "mt-4" : ""}`}
              style={{ background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)", border: "1px solid #2a2a4a" }}
            >
              <p className="text-zinc-400 text-xs mb-2">Q{question.order_index + 1}</p>
              <p className="text-white text-xl font-bold leading-tight">
                {question.question_text}
              </p>
            </div>

            {/* Options */}
            <div className="flex flex-col gap-3 mb-6">
              {question.options.map((opt, i) => {
                const isCorrect = revealedIndex === i;
                const isWrong = revealedIndex !== null && revealedIndex !== i;
                return (
                  <div
                    key={i}
                    className="rounded-xl p-4 flex items-center gap-3 transition-all duration-300"
                    style={{
                      background: isCorrect
                        ? "rgba(34, 197, 94, 0.15)"
                        : isWrong
                        ? "rgba(255,255,255,0.02)"
                        : "rgba(255,255,255,0.06)",
                      border: isCorrect
                        ? "1px solid #22c55e"
                        : "1px solid rgba(255,255,255,0.07)",
                    }}
                  >
                    <span
                      className="text-xs font-black w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0"
                      style={{
                        background: isCorrect ? "#22c55e" : "#6c47ff",
                        color: "white",
                      }}
                    >
                      {OPTION_LABELS[i]}
                    </span>
                    <span className={`text-sm font-medium ${isWrong ? "text-zinc-600" : "text-zinc-200"}`}>
                      {opt}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Buzz state */}
            {buzzWinner && (
              <div
                className={`rounded-2xl p-4 mb-4 text-center ${
                  buzzWinner.contestantId === session.id
                    ? "bg-green-900/20 border border-green-700/40"
                    : "bg-red-900/20 border border-red-700/40"
                }`}
              >
                <p className="text-xs uppercase tracking-widest mb-1 text-zinc-400">
                  {buzzWinner.contestantId === session.id ? "You buzzed first!" : `${buzzWinner.name} buzzed first`}
                </p>
                <p className="text-white font-black">
                  {buzzWinner.delta_ms < 1000
                    ? `${buzzWinner.delta_ms.toFixed(0)}ms`
                    : `${(buzzWinner.delta_ms / 1000).toFixed(2)}s`}
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Buzzer */}
      {question && (
        <div className="p-6">
          <button
            onPointerDown={canBuzz ? buzz : undefined}
            disabled={!canBuzz}
            className="w-full rounded-2xl font-black text-xl tracking-wide transition-all duration-150 select-none"
            style={{
              height: 100,
              background: hasBuzzed
                ? "rgba(239, 68, 68, 0.3)"
                : buzzWinner
                ? "rgba(255,255,255,0.05)"
                : canBuzz
                ? "rgb(239, 68, 68)"
                : "rgb(239, 68, 68)",
              color: "white",
              border: hasBuzzed ? "2px solid rgba(239,68,68,0.5)" : buzzWinner ? "2px solid rgba(255,255,255,0.1)" : "none",
              opacity: buzzWinner && buzzWinner.contestantId !== session.id ? 0.3 : 1,
              cursor: canBuzz ? "pointer" : "default",
              transform: canBuzz ? "scale(1)" : "scale(0.97)",
              boxShadow: canBuzz ? "0 8px 32px rgba(239,68,68,0.4)" : "none",
            }}
          >
            {hasBuzzed ? "BUZZED!" : buzzWinner ? "LOCKED" : "BUZZ!"}
          </button>
          {canBuzz && (
            <p className="text-center text-zinc-600 text-xs mt-3">Press SPACE or tap the button</p>
          )}
        </div>
      )}
    </div>
  );
}
