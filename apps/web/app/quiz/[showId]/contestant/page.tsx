"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { io, type Socket } from "socket.io-client";

const API = process.env.NEXT_PUBLIC_API_URL!;
const LOGO = "https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png";

type ContestantSession = { id: number; name: string; side: "LEFT" | "RIGHT"; show_id: number; session_token: string };
type BuzzWinner = { contestantId: number; side: "LEFT" | "RIGHT"; name: string; delta_ms: number };
type QuizQuestion = {
  id: number;
  question_text: string;
  options: string[];
  genre: string;
  order_index: number;
  status: string;
  correct_index: number;
  image_url?: string | null;
};

const OPTION_LABELS = ["A", "B", "C", "D"];
const GENRE_LABEL: Record<string, string> = {
  CURRENT_AFFAIRS: "Current Affairs", SCIENCE: "Science", HISTORY: "History",
  SPORTS: "Sports", GEOGRAPHY: "Geography", GENERAL_KNOWLEDGE: "General Knowledge",
  TECHNOLOGY: "Technology", ENTERTAINMENT: "Entertainment", LITERATURE: "Literature",
  MATHEMATICS: "Mathematics",
};

// ContestantPage — the mobile buzzer screen for live quiz contestants.
//
// Architecture overview:
//   • Each contestant logs in with their username/password to receive a
//     ContestantSession (id, name, side LEFT/RIGHT, session_token).
//   • The session is persisted to localStorage so a page reload doesn't
//     kick the contestant out mid-show.
//   • After login, a Socket.IO connection is established.  The contestant
//     joins the show room; the server then pushes real-time events:
//       - question_active   → enable the buzzer for the new question
//       - buzz_winner       → show who buzzed first (disable buzzer for losers)
//       - buzz_ack          → server confirms the buzz was received
//       - question_revealed → show the correct answer highlight
//       - answer_result     → flash the screen green (correct) or red (wrong)
//       - show_ended        → display the trophy screen
//   • A REST poll every 4 s acts as a safety net in case a WebSocket event
//     is missed (e.g. during a brief network hiccup on mobile).
//
// Buzz eligibility:  canBuzz = socketReady && !!activeQuestionId && !hasBuzzed && !buzzWinner
//   All four conditions must be true for the big red BUZZ button to be active.
export default function ContestantPage() {
  return null; // DISABLED — Live Quiz Show Module
  // eslint-disable-next-line no-unreachable
  const { showId } = useParams<{ showId: string }>();
  const socketRef = useRef<Socket | null>(null); // held in a ref so event handlers always see the current socket

  const [session, setSession]         = useState<ContestantSession | null>(null);
  const [username, setUsername]       = useState("");
  const [password, setPassword]       = useState("");
  const [loginError, setLoginError]   = useState("");
  const [loggingIn, setLoggingIn]     = useState(false);

  const [buzzWinner, setBuzzWinner]           = useState<BuzzWinner | null>(null);   // first contestant to buzz
  const [hasBuzzed, setHasBuzzed]             = useState(false);  // this contestant already pressed the button
  const [showEnded, setShowEnded]             = useState(false);
  const [activeQuestionId, setActiveQuestionId] = useState<number | null>(null); // null = buzzer disabled
  const [currentQuestion, setCurrentQuestion] = useState<QuizQuestion | null>(null);
  const [revealedIndex, setRevealedIndex]     = useState<number | null>(null); // correct option index after reveal
  const [colorMode, setColorMode]             = useState<"none" | "correct" | "wrong">("none"); // full-screen color flash
  const [socketReady, setSocketReady]         = useState(false); // true once server acks the join_show event

  // Restore an existing session from localStorage so the contestant doesn't
  // have to log in again after a page reload or accidental navigation.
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

  // Polls the REST API to reconcile state that may have been missed over the
  // WebSocket (e.g. a question_active event lost during a brief reconnect).
  // Called once immediately after socket connect, then every 4 seconds.
  // If a question is in BUZZED status, the buzzer is disabled (activeQuestionId=null)
  // because someone already buzzed — this contestant should not be able to buzz again.
  function syncFromRest() {
    fetch(`${API}/quiz/shows/${showId}`)
      .then((r) => r.json())
      .then((show) => {
        if (show.status === "FINISHED") { setShowEnded(true); return; }
        const activeQ = (show.questions ?? []).find(
          (q: { status: string }) => q.status === "ACTIVE" || q.status === "BUZZED"
        );
        if (process.env.NODE_ENV === "development") {
          console.log(`[syncFromRest] found activeQ=${activeQ?.id ?? "none"} status=${activeQ?.status ?? "none"}`);
        }
        if (activeQ) {
          setCurrentQuestion(activeQ as QuizQuestion);
          // Only enable the buzzer if the question is ACTIVE (not yet buzzed).
          // If it's already BUZZED, show the question UI but keep buzzer locked.
          const newId = activeQ.status === "ACTIVE" ? activeQ.id : null;
          if (process.env.NODE_ENV === "development") {
            console.log(`[syncFromRest] → setting activeQuestionId=${newId}${activeQ.status === "BUZZED" ? " (BUZZED → disabling buzzer)" : ""}`);
          }
          setActiveQuestionId(newId);
        } else {
          // No active/buzzed question — clear the buzzer so a stale activeQuestionId
          // from a previous question doesn't leave canBuzz=true between questions.
          if (process.env.NODE_ENV === "development") {
            console.log(`[syncFromRest] → no active/buzzed question found; clearing activeQuestionId`);
          }
          setActiveQuestionId(null);
        }
      })
      .catch(() => {}); // swallow network errors — next poll will retry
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

    socket.on("question_active", ({ question }: { question: QuizQuestion }) => {
      console.log("[ws] question_active received. id=", question.id, "status=", question.status);
      if (question.status === "BUZZED") {
        console.log("[ws] question is BUZZED — showing question, not enabling buzzer");
        setCurrentQuestion(question);
        return;
      }
      setCurrentQuestion(question);
      setActiveQuestionId(question.id);
      setBuzzWinner(null);
      setHasBuzzed(false);
      setRevealedIndex(null);
      setColorMode("none");
    });

    socket.on("buzz_winner", (data: BuzzWinner) => {
      console.log("[ws] buzz_winner received:", data);
      setBuzzWinner(data);
    });

    socket.on("buzz_ack", ({ is_winner }: { is_winner: boolean }) => {
      console.log("[ws] buzz_ack received. is_winner=", is_winner);
      if (!is_winner) setHasBuzzed(true);
    });

    socket.on("question_revealed", ({ correct_index }: { correct_index: number }) => {
      console.log(`[contestant:question_revealed] received at ${new Date().toISOString()} correct_index=${correct_index}`);
      setRevealedIndex(correct_index);
      setBuzzWinner(null);
      setActiveQuestionId(null); // question is done — buzzer disabled until next question_active
    });

    socket.on("question_unreveal", () => {
      setRevealedIndex(null);
    });

    socket.on("answer_result", ({ result }: { result: "correct" | "wrong" }) => {
      console.log(`[contestant:answer_result] received at ${new Date().toISOString()} result=${result} — setting colorMode now`);
      setColorMode(result === "correct" ? "correct" : "wrong");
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

  // Diagnostic: log whenever buzz eligibility changes
  useEffect(() => {
    const canBuzz = socketReady && !!activeQuestionId && !hasBuzzed && !buzzWinner;
    console.log(`[canBuzz] ${canBuzz} — socketReady=${socketReady} activeQuestionId=${activeQuestionId} hasBuzzed=${hasBuzzed} buzzWinner=${buzzWinner?.contestantId ?? null}`);
  }, [socketReady, activeQuestionId, hasBuzzed, buzzWinner]);

  // Called when the contestant taps the big BUZZ button.
  // Optimistically sets hasBuzzed=true so the UI disables the button immediately
  // (reduces accidental double-taps).  The server will respond with buzz_winner
  // to confirm who was first; buzz_ack tells this contestant whether they won.
  // ping_test is emitted first as a diagnostic to verify the WebSocket round-trip
  // is working; the server echoes pong_test which we log in the socket handler.
  function buzz() {
    if (!activeQuestionId || hasBuzzed || buzzWinner || !socketRef.current) return;
    if (process.env.NODE_ENV === "development") {
      console.log("[buzz] button pressed. socketReady=", socketReady, "socketConnected=", socketRef.current.connected, "questionId=", activeQuestionId);
    }
    setHasBuzzed(true); // optimistic — button goes dark immediately
    socketRef.current.emit("ping_test", { showId: Number(showId) }); // diagnostic round-trip check
    socketRef.current.emit("buzz", { questionId: activeQuestionId }); // actual buzz event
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

  const bgColor = colorMode === "correct" ? "#052e16"
    : colorMode === "wrong" ? "#450a0a"
    : iWon ? "#7c2d12" : theyWon ? "#431407" : "black";
  const btnBg = hasBuzzed || theyWon
    ? "rgba(255,255,255,0.08)"
    : canBuzz
    ? "linear-gradient(180deg, #f87171 0%, #ef4444 45%, #dc2626 100%)"
    : "rgba(255,255,255,0.08)";
  const btnLabel = iWon ? "BUZZED!" : theyWon ? "LOCKED" : hasBuzzed ? "BUZZED!" : "BUZZ!";
  const btnColor = theyWon ? "rgba(255,255,255,0.25)" : "white";
  const btnShadow = canBuzz ? "0 8px 0 #991b1b, 0 12px 24px rgba(0,0,0,0.6)" : "none";

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: bgColor, transition: "background 0.4s ease" }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-5 pt-6 pb-3 flex-shrink-0">
        <img src={LOGO} alt="OpenSchools" style={{ width: 28, height: 28, objectFit: "contain" }} />
        <span className="text-zinc-400 text-sm font-semibold">{session.name}</span>
        <span className="text-zinc-600 text-xs ml-1">{session.side}</span>
      </div>

      {/* Question + Options */}
      <div className="flex-1 flex flex-col px-5 gap-3 overflow-y-auto pb-3">
        {currentQuestion ? (
          <>
            {/* Q number + genre */}
            <div className="flex items-center gap-2">
              <span className="text-zinc-500 text-xs">Q{currentQuestion.order_index + 1}</span>
              <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
                {GENRE_LABEL[currentQuestion.genre] ?? currentQuestion.genre}
              </span>
            </div>

            {/* Question image */}
            {currentQuestion.image_url && (
              <div className="rounded-2xl overflow-hidden" style={{ height: 130, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <img src={currentQuestion.image_url} alt="" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
              </div>
            )}

            {/* Question text */}
            <div className="rounded-2xl p-4" style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)" }}>
              <p className="text-white text-base font-bold leading-snug text-center">
                {currentQuestion.question_text}
              </p>
            </div>

            {/* Options — read-only, no onClick */}
            <div className="grid grid-cols-2 gap-2">
              {currentQuestion.options.map((opt, i) => {
                const isRevealed = revealedIndex === i;
                return (
                  <div
                    key={i}
                    className="rounded-xl p-3 flex items-start gap-2"
                    style={{
                      background: isRevealed ? "rgba(34,197,94,0.2)" : "rgba(255,255,255,0.07)",
                      border: isRevealed ? "1px solid #22c55e" : "1px solid rgba(255,255,255,0.1)",
                      boxShadow: isRevealed ? "0 0 20px rgba(34,197,94,0.25)" : undefined,
                    }}
                  >
                    <span
                      className="text-xs font-black w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5"
                      style={{ background: isRevealed ? "#22c55e" : "rgba(255,255,255,0.15)", color: "white" }}
                    >
                      {OPTION_LABELS[i]}
                    </span>
                    <span className={`text-sm leading-snug font-medium ${isRevealed ? "text-green-200" : "text-zinc-300"}`}>
                      {opt}
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-zinc-600 text-base">Waiting for the host…</p>
          </div>
        )}

        {/* Buzz status */}
        {buzzWinner && (
          <div className="text-center py-2">
            <p className="text-orange-400 text-4xl font-black mb-1">🔔</p>
            <p className="text-orange-300 text-xl font-black">{buzzWinner.name} buzzed!</p>
            <p className="text-zinc-500 text-sm mt-1">{(buzzWinner.delta_ms / 1000).toFixed(2)}s reaction</p>
          </div>
        )}
      </div>

      {/* Buzz button — fixed at bottom */}
      <div className="px-6 pb-10 pt-4 flex-shrink-0">
        <button
          onPointerDown={canBuzz ? buzz : undefined}
          disabled={!canBuzz}
          className="buzz-btn w-full rounded-3xl font-black text-3xl tracking-widest select-none"
          style={{
            height: 100,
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
    </div>
  );
}
