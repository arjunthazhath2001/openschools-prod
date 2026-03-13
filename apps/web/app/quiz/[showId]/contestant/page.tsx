"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { io, type Socket } from "socket.io-client";

const API = process.env.NEXT_PUBLIC_API_URL!;
const LOGO = "https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png";

type ContestantSession = { id: number; name: string; side: "LEFT" | "RIGHT"; show_id: number; session_token: string };
type BuzzWinner = { buzzId: number; contestantId: number; side: "LEFT" | "RIGHT"; name: string; delta_ms: number };

export default function ContestantPage() {
  const { showId } = useParams<{ showId: string }>();
  const socketRef = useRef<Socket | null>(null);

  const [session, setSession] = useState<ContestantSession | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [buzzWinner, setBuzzWinner] = useState<BuzzWinner | null>(null);
  const buzzrAudioRef = useRef<HTMLAudioElement | null>(null);
  const [hasBuzzed, setHasBuzzed] = useState(false);
  const [showEnded, setShowEnded] = useState(false);
  // questionId to buzz against — set when question_active arrives
  const [activeQuestionId, setActiveQuestionId] = useState<number | null>(null);
  const [questionNumber, setQuestionNumber] = useState<number | null>(null); // order_index + 1
  // true only after server confirms join_show (contestantId is set on socket)
  const [socketReady, setSocketReady] = useState(false);

  // Restore session from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(`quiz_session_${showId}`);
    if (stored) { try { setSession(JSON.parse(stored)); } catch {} }
  }, [showId]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true); setLoginError("");
    const r = await fetch(`${API}/quiz/shows/${showId}/login`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!r.ok) {
      const err = await r.json();
      setLoginError(err.error ?? "Invalid credentials");
      setLoggingIn(false); return;
    }
    const data: ContestantSession = await r.json();
    localStorage.setItem(`quiz_session_${showId}`, JSON.stringify(data));
    setSession(data); setLoggingIn(false);
  }

  // Fetch current show state and apply active question if any
  function syncFromRest() {
    fetch(`${API}/quiz/shows/${showId}`)
      .then((r) => r.json())
      .then((show) => {
        if (show.status === "FINISHED") { setShowEnded(true); return; }
        // Only enable buzzer for ACTIVE questions — BUZZED questions come via buzz_winner replay
        const activeQ = (show.questions ?? []).find(
          (q: { status: string }) => q.status === "ACTIVE"
        );
        if (activeQ) {
          setActiveQuestionId(activeQ.id);
          setQuestionNumber((activeQ as { order_index: number }).order_index + 1);
        }
      })
      .catch(() => {});
  }

  // WebSocket — only after logged in
  useEffect(() => {
    if (!session) return;

    const socket = io(API, { transports: ["websocket"] });
    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("[ws] connected. socketId=", socket.id);
      setSocketReady(false);
      socket.emit("join_show", { showId: Number(showId), session_token: session.session_token });
      console.log("[ws] join_show emitted");
      syncFromRest();
    });

    socket.on("disconnect", (reason) => {
      console.log("[ws] disconnected. reason=", reason);
      setSocketReady(false);
    });

    socket.on("joined", ({ ok }: { ok: boolean }) => {
      console.log("[ws] joined event received. ok=", ok);
      if (ok) setSocketReady(true);
    });

    socket.on("pong_test", () => {
      console.log("[ws] pong_test received — WebSocket is working!");
    });

    socket.on("question_active", ({ question }: { question: { id: number; status: string; order_index: number } }) => {
      console.log("[ws] question_active received. id=", question.id, "status=", question.status);
      if (question.status === "BUZZED") {
        console.log("[ws] question is BUZZED — waiting for buzz_winner, not enabling buzzer");
        return;
      }
      setActiveQuestionId(question.id);
      setQuestionNumber(question.order_index + 1);
      setBuzzWinner(null);
      setHasBuzzed(false);
    });

    socket.on("buzz_winner", (data: BuzzWinner) => {
      console.log("[ws] buzz_winner received:", data);
      if (!buzzrAudioRef.current) buzzrAudioRef.current = new Audio("/buzzr.mp3");
      buzzrAudioRef.current.currentTime = 0;
      buzzrAudioRef.current.play().catch(() => {});
      setBuzzWinner(data);
    });

    socket.on("buzz_ack", ({ is_winner }: { is_winner: boolean }) => {
      console.log("[ws] buzz_ack received. is_winner=", is_winner);
      if (!is_winner) setHasBuzzed(true);
    });

    socket.on("answer_result", () => {
      // Question may reset (wrong answer) — wait for next question_active to re-enable buzzer
    });

    socket.on("show_ended", () => {
      setShowEnded(true);
    });

    return () => { socket.disconnect(); };
  }, [session, showId]);

  // Sync poll — safety net in case a socket event is missed
  useEffect(() => {
    if (!session) return;
    const interval = setInterval(syncFromRest, 4000);
    return () => clearInterval(interval);
  }, [session, showId]);

  function buzz() {
    if (!activeQuestionId || hasBuzzed || buzzWinner || !socketRef.current) return;
    console.log("[buzz] button pressed. socketReady=", socketReady, "socketConnected=", socketRef.current.connected, "questionId=", activeQuestionId);
    setHasBuzzed(true);
    socketRef.current.emit("ping_test", { showId: Number(showId) });
    socketRef.current.emit("buzz", { questionId: activeQuestionId });
    console.log("[buzz] events emitted");
  }

  // ── LOGIN SCREEN ────────────────────────────────────────────────────────
  if (!session) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-2 mb-8 justify-center">
            <img src={LOGO} alt="OpenSchools" style={{ width: 32, height: 32, objectFit: "contain" }} />
            <span className="text-white font-bold tracking-wide">OpenSchools Quiz</span>
          </div>
          <form onSubmit={handleLogin} className="bg-zinc-900 rounded-2xl p-6 flex flex-col gap-4">
            <h1 className="text-white text-xl font-black text-center">Join Show</h1>
            {loginError && <p className="text-red-400 text-sm text-center">{loginError}</p>}
            <input
              className="bg-zinc-800 rounded-xl px-4 py-3 text-white text-sm border border-zinc-700 focus:outline-none focus:border-blue-600"
              placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)}
              autoCapitalize="none" autoCorrect="off" required
            />
            <input
              type="password"
              className="bg-zinc-800 rounded-xl px-4 py-3 text-white text-sm border border-zinc-700 focus:outline-none focus:border-blue-600"
              placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required
            />
            <button type="submit" disabled={loggingIn}
              className="py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold transition-colors disabled:opacity-50">
              {loggingIn ? "Joining…" : "Join"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ── SHOW ENDED ──────────────────────────────────────────────────────────
  if (showEnded) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-4">
        <div className="text-6xl">🏆</div>
        <p className="text-white text-2xl font-black">Show Ended!</p>
        <p className="text-zinc-400 text-sm">Thanks for playing, {session.name}!</p>
      </div>
    );
  }

  // ── BUZZER SCREEN ───────────────────────────────────────────────────────
  const canBuzz = socketReady && !!activeQuestionId && !hasBuzzed && !buzzWinner;
  const iWon = buzzWinner?.contestantId === session.id;
  const theyWon = buzzWinner && !iWon;

  const bgColor = iWon ? "#7c2d12" : buzzWinner ? "#431407" : "black";
  const btnBg = hasBuzzed || theyWon
    ? "rgba(255,255,255,0.08)"
    : canBuzz
    ? "linear-gradient(180deg, #f87171 0%, #ef4444 45%, #dc2626 100%)"
    : "rgba(255,255,255,0.08)";
  const btnLabel = iWon ? "BUZZED!" : theyWon ? "LOCKED" : hasBuzzed ? "BUZZED!" : "BUZZ!";
  const btnColor = theyWon ? "rgba(255,255,255,0.25)" : "white";
  const btnShadow = canBuzz ? "0 8px 0 #991b1b, 0 12px 24px rgba(0,0,0,0.6)" : "none";

  return (
    <>
      <style>{`
        .buzz-btn:active { transform: translateY(6px) !important; box-shadow: 0 2px 0 #7f1d1d, 0 4px 8px rgba(0,0,0,0.5) !important; }
      `}</style>
      <div
        className="min-h-screen flex flex-col items-center justify-between py-10 px-6"
        style={{ background: bgColor, transition: "background 0.4s ease" }}
      >
        {/* Top: name + side */}
        <div className="flex items-center gap-2">
          <img src={LOGO} alt="OpenSchools" style={{ width: 28, height: 28, objectFit: "contain" }} />
          <span className="text-zinc-400 text-sm font-semibold">{session.name}</span>
          <span className="text-zinc-600 text-xs ml-1">{session.side}</span>
        </div>

        {/* Middle: status text */}
        <div className="text-center">
          {buzzWinner ? (
            <>
              <p className="text-orange-400 text-5xl font-black mb-2">🔔</p>
              <p className="text-orange-300 text-2xl font-black">{buzzWinner.name} buzzed!</p>
              <p className="text-zinc-500 text-sm mt-1">{(buzzWinner.delta_ms / 1000).toFixed(2)}s reaction</p>
            </>
          ) : activeQuestionId ? (
            <>
              {questionNumber !== null && (
                <p className="text-zinc-400 text-sm font-bold mb-1">Q{questionNumber}</p>
              )}
              <p className="text-zinc-500 text-base">Question is live — buzz in!</p>
            </>
          ) : (
            <p className="text-zinc-600 text-base">Waiting for the host…</p>
          )}
        </div>

        {/* Bottom: BUZZ button */}
        <button
          onPointerDown={canBuzz ? buzz : undefined}
          disabled={!canBuzz}
          className="buzz-btn w-full rounded-3xl font-black text-3xl tracking-widest select-none"
          style={{
            maxWidth: 340,
            height: 120,
            background: btnBg,
            color: btnColor,
            border: "none",
            cursor: canBuzz ? "pointer" : "default",
            boxShadow: btnShadow,
            transition: "background 0.15s ease, box-shadow 0.15s ease",
          }}
        >
          {btnLabel}
        </button>
      </div>
    </>
  );
}
