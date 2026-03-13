"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { io, type Socket } from "socket.io-client";

const API = process.env.NEXT_PUBLIC_API_URL!;
const LOGO = "https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png";
const TIMER_SECONDS = 15;

type Contestant = { id: number; name: string; side: "LEFT" | "RIGHT"; score: number };
type QuizQuestion = {
  id: number; question_text: string; options: string[];
  genre: string; order_index: number; status: string;
  correct_index: number; image_url?: string | null;
  activated_at?: string | null;
};
type BuzzWinner = { buzzId: number; contestantId: number; side: "LEFT" | "RIGHT"; name: string; delta_ms: number };
type ContestantSession = { id: number; name: string; side: "LEFT" | "RIGHT"; show_id: number; session_token: string };

const OPTION_LABELS = ["A", "B", "C", "D"];
const GENRE_LABEL: Record<string, string> = {
  CURRENT_AFFAIRS: "Current Affairs", SCIENCE: "Science", HISTORY: "History",
  SPORTS: "Sports", GEOGRAPHY: "Geography", GENERAL_KNOWLEDGE: "General Knowledge",
  TECHNOLOGY: "Technology", ENTERTAINMENT: "Entertainment", LITERATURE: "Literature",
  MATHEMATICS: "Mathematics",
};

export default function ContestantPage() {
  const { showId } = useParams<{ showId: string }>();
  const socketRef = useRef<Socket | null>(null);

  const [session, setSession] = useState<ContestantSession | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [contestants, setContestants] = useState<Contestant[]>([]);
  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [buzzWinner, setBuzzWinner] = useState<BuzzWinner | null>(null);
  const [revealedIndex, setRevealedIndex] = useState<number | null>(null);
  const [hasBuzzed, setHasBuzzed] = useState(false);
  const [showEnded, setShowEnded] = useState(false);
  const [colorMode, setColorMode] = useState<"none" | "correct" | "wrong" | "buzzed">("none");
  const [coverVisible, setCoverVisible] = useState(true);

  // Timer
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastQKeyRef = useRef<string | null>(null);
  const questionRef = useRef<QuizQuestion | null>(null);
  const buzzWinnerRef = useRef<BuzzWinner | null>(null);
  const wrongTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const coverVisibleRef = useRef(true);
  // Track whether cover was already revealed before this render (skip animation on reconnect)
  const coverSkipTransition = useRef(false);
  // Queue: if question_active arrives before cover_reveal, hold it here
  const pendingQuestionRef = useRef<QuizQuestion | null>(null);

  function startTimer(secondsLeft = TIMER_SECONDS) {
    if (countdownRef.current) clearInterval(countdownRef.current);
    setTimeLeft(secondsLeft);
    countdownRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null || prev <= 1) { clearInterval(countdownRef.current!); return 0; }
        return prev - 1;
      });
    }, 1000);
  }

  function stopTimer() {
    if (countdownRef.current) clearInterval(countdownRef.current);
    setTimeLeft(null);
  }

  // Apply a question from any source (socket event or sync poll)
  function applyQuestion(q: QuizQuestion) {
    const prevQ = questionRef.current;
    const isNewQuestion = prevQ?.id !== q.id;

    questionRef.current = q;
    buzzWinnerRef.current = null;
    setQuestion(q); setBuzzWinner(null); setRevealedIndex(null);
    setHasBuzzed(false);

    if (isNewQuestion) {
      // Fresh question — clear any lingering wrong-flash and reset color
      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
      setColorMode("none");
    }
    // Same question reset (wrong answer second chance): leave colorMode alone —
    // answer_result already fired the RED flash with its own 2-second timeout.

    // Calculate remaining time from activated_at so reconnects stay in sync
    let remaining = TIMER_SECONDS;
    if (q.activated_at) {
      const elapsed = (Date.now() - new Date(q.activated_at).getTime()) / 1000;
      remaining = Math.max(0, Math.round(TIMER_SECONDS - elapsed));
    }

    if (remaining > 0) {
      startTimer(remaining);
    } else {
      setTimeLeft(0);
    }
  }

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

  // WebSocket — only after logged in
  useEffect(() => {
    if (!session) return;

    const socket = io(API, { transports: ["websocket"] });
    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("[ws] connected, emitting join_show");
      socket.emit("join_show", { showId: Number(showId), session_token: session.session_token });

      // Fetch contestants + show status only — question/timer comes via socket events
      fetch(`${API}/quiz/shows/${showId}`)
        .then((r) => r.json())
        .then((show) => {
          console.log("[ws] REST show status:", show.status);
          setContestants(show.contestants ?? []);
          if (show.status === "FINISHED") { setShowEnded(true); }
        });
    });

    // Skip cover animation during initial sync (reconnect after show started)
    let initialSync = true;
    setTimeout(() => { initialSync = false; }, 2000);

    socket.on("cover_reveal", () => {
      console.log("[ws] cover_reveal received, cover was:", coverVisibleRef.current);
      if (initialSync) coverSkipTransition.current = true;
      coverVisibleRef.current = false;
      setCoverVisible(false);
      // If a question_active arrived while cover was still up, apply it now
      const pending = pendingQuestionRef.current;
      if (pending) {
        pendingQuestionRef.current = null;
        applyQuestion(pending);
      }
    });

    socket.on("question_active", ({ question: q }: { question: QuizQuestion }) => {
      const key = `${q.id}_${q.activated_at}`;
      console.log(`[ws] question_active id=${q.id} key=${key} coverUp=${coverVisibleRef.current} dupKey=${key === lastQKeyRef.current}`);
      if (key === lastQKeyRef.current) return;
      lastQKeyRef.current = key;

      // If cover is still up, queue the question — don't show it yet.
      // It will be applied when cover_reveal arrives.
      if (coverVisibleRef.current) {
        console.log("[ws] question_active queued (cover still up)");
        pendingQuestionRef.current = q;
        return;
      }

      applyQuestion(q);
    });

    socket.on("question_revealed", ({ correct_index }: { correct_index: number }) => {
      setRevealedIndex(correct_index); setColorMode("correct"); stopTimer();
    });

    socket.on("question_unreveal", () => {
      setRevealedIndex(null); setColorMode("none"); startTimer();
    });

    socket.on("buzz_winner", (data: BuzzWinner) => {
      buzzWinnerRef.current = data;
      setBuzzWinner(data); stopTimer(); setColorMode("buzzed");
    });

    socket.on("answer_result", ({ result }: { result: "correct" | "wrong" }) => {
      if (result === "correct") {
        setColorMode("correct");
        stopTimer();
      } else {
        setColorMode("wrong");
        if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
        wrongTimerRef.current = setTimeout(() => setColorMode("none"), 2000);
      }
    });

    socket.on("buzz_ack", ({ is_winner }: { is_winner: boolean }) => {
      if (!is_winner) setHasBuzzed(true);
    });

    socket.on("scores_update", ({ contestants: c }: { contestants: Contestant[] }) => setContestants(c));

    socket.on("show_ended", ({ contestants: c }: { contestants: Contestant[] }) => {
      setContestants(c); setShowEnded(true); stopTimer();
    });

    return () => { socket.disconnect(); stopTimer(); };
  }, [session, showId]);

  // Sync poll — catches missed socket events (e.g. brief disconnects)
  useEffect(() => {
    if (!session) return;
    const interval = setInterval(async () => {
      try {
        const r = await fetch(`${API}/quiz/shows/${showId}`);
        if (!r.ok) return;
        const show = await r.json();
        setContestants(show.contestants ?? []);
        if (show.status === "FINISHED") { setShowEnded(true); return; }

        const activeQ = show.questions?.find(
          (q: QuizQuestion) => q.status === "ACTIVE" || q.status === "BUZZED"
        );
        if (!activeQ) return;

        // Don't sync questions while cover is still up
        if (coverVisibleRef.current) return;

        // Only apply if this is a different question than what we're showing
        const key = `${activeQ.id}_${activeQ.activated_at}`;
        if (key === lastQKeyRef.current) return;
        lastQKeyRef.current = key;
        applyQuestion(activeQ);
      } catch {}
    }, 3000);
    return () => clearInterval(interval);
  }, [session, showId]);

  function buzz() {
    if (!question || hasBuzzed || buzzWinner || !socketRef.current) return;
    setHasBuzzed(true);
    socketRef.current.emit("buzz", { questionId: question.id });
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

  const left  = contestants.find((c) => c.side === "LEFT");
  const right = contestants.find((c) => c.side === "RIGHT");
  const canBuzz = !!question && !hasBuzzed && !buzzWinner && question.status !== "REVEALED";
  const isCorrect = colorMode === "correct";
  const isWrong   = colorMode === "wrong";
  const isBuzzed  = colorMode === "buzzed";
  const accent      = isCorrect ? "#22c55e" : isWrong ? "#ef4444" : isBuzzed ? "#f97316" : "#3b82f6";
  const accentLight = isCorrect ? "#86efac" : isWrong ? "#fca5a5" : isBuzzed ? "#fdba74" : "#93c5fd";
  const accentBg = (a: number) =>
    isCorrect ? `rgba(34,197,94,${a})` :
    isWrong   ? `rgba(239,68,68,${a})` :
    isBuzzed  ? `rgba(249,115,22,${a})` :
    `rgba(59,130,246,${a})`;

  // Timer rendering
  const radius = 22;
  const circ   = 2 * Math.PI * radius;
  const progress = timeLeft !== null ? timeLeft / TIMER_SECONDS : 0;
  const timerOffset = circ * (1 - progress);
  const timerColor  = timeLeft === null ? accentBg(0.4) : timeLeft > 5 ? "#22c55e" : timeLeft > 2 ? "#f59e0b" : "#ef4444";

  return (
    <>
      <style>{`
        @keyframes gradientFlow {
          0%   { background-position: 0% 50%; }
          50%  { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .quiz-bg {
          background: linear-gradient(135deg, #030a1a, #071535, #0c2470, #071535, #030a1a);
          background-size: 400% 400%;
          animation: gradientFlow 14s ease infinite;
          transition: background 0.6s ease;
        }
        .quiz-bg[data-mode="correct"] {
          background: linear-gradient(135deg, #021a0a, #052e0d, #0a5c1e, #064e1b, #021a0a);
          background-size: 400% 400%;
          animation: gradientFlow 14s ease infinite;
        }
        .quiz-bg[data-mode="wrong"] {
          background: linear-gradient(135deg, #1a0202, #2e0505, #7f1d1d, #4e0606, #1a0202);
          background-size: 400% 400%;
          animation: gradientFlow 14s ease infinite;
        }
        .quiz-bg[data-mode="buzzed"] {
          background: linear-gradient(135deg, #1a0c02, #2e1505, #7c3300, #4e1e06, #1a0c02);
          background-size: 400% 400%;
          animation: gradientFlow 14s ease infinite;
        }
        .buzz-btn { transition: transform 0.1s ease, box-shadow 0.1s ease; }
        .buzz-btn:active { transform: translateY(3px) scale(0.98) !important; box-shadow: 0 2px 0 #7f1d1d, 0 3px 6px rgba(0,0,0,0.5) !important; }
      `}</style>

      <div className="min-h-screen bg-black flex items-center justify-center">
        <div
          className="quiz-bg"
          data-mode={colorMode}
          style={{ width: 390, height: "min(844px, 100vh)", overflow: "hidden", boxShadow: "0 0 80px rgba(0,0,0,0.9)", position: "relative" }}
        >
          {/* Cover splash — slides up when host presses spacebar */}
          <div
            style={{
              position: "absolute", inset: 0, zIndex: 40,
              transform: coverVisible ? "translateY(0)" : "translateY(-100%)",
              transition: coverSkipTransition.current ? "none" : "transform 0.75s cubic-bezier(0.4, 0, 0.2, 1)",
              pointerEvents: coverVisible ? "auto" : "none",
            }}
          >
            <img
              src="https://res.cloudinary.com/dnque9ctb/image/upload/v1773274675/reel-background_ioofo0.png"
              alt=""
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>

          <div className="flex flex-col" style={{ height: "100%" }}>

            {/* Header */}
            <div className="flex items-center gap-3 pt-4 pb-2 px-5 flex-shrink-0">
              <img src={LOGO} alt="OpenSchools" style={{ width: 36, height: 36, objectFit: "contain", flexShrink: 0 }} />
              <span className="text-white font-bold text-sm tracking-wide">OpenSchools</span>
              {question && (
                <span className="text-xs font-semibold uppercase tracking-widest ml-auto" style={{ color: accentLight }}>
                  {GENRE_LABEL[question.genre] ?? question.genre}
                </span>
              )}
            </div>

            {/* Main content */}
            <div className="flex-1 flex flex-col px-5 min-h-0">

              {/* Waiting */}
              {!question && !showEnded && (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: "rgba(255,255,255,0.07)" }}>
                      <span className="text-2xl">🎯</span>
                    </div>
                    <p className="text-blue-200/60 text-sm">Waiting for question…</p>
                  </div>
                </div>
              )}

              {/* Show ended */}
              {showEnded && (
                <div className="flex-1 flex flex-col items-center justify-center gap-4">
                  <div className="text-5xl">🏆</div>
                  <p className="text-white text-2xl font-black">Show Ended!</p>
                  <p className="text-zinc-400 text-sm">Thanks for playing, {session.name}!</p>
                  <div className="flex gap-6 mt-4">
                    {contestants.map((c) => (
                      <div key={c.id} className="text-center">
                        <p className="text-zinc-400 text-xs mb-1">{c.name}</p>
                        <p className="text-white text-3xl font-black">{c.score}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {question && !showEnded && (
                <div className="flex flex-col flex-1 min-h-0 gap-2.5">

                  {/* Q label + LIVE */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-xs" style={{ color: `${accentLight}99` }}>Q{question.order_index + 1}</span>
                    {(question.status === "ACTIVE" || question.status === "BUZZED") && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full uppercase tracking-widest"
                        style={{ background: accentBg(0.2), color: accentLight, border: `1px solid ${accentBg(0.4)}` }}>
                        LIVE
                      </span>
                    )}
                    {/* Show contestant's own name/side */}
                    <span className="ml-auto text-xs font-semibold" style={{ color: accentLight }}>
                      {session.name} · {session.side}
                    </span>
                  </div>

                  {/* Image */}
                  {question.image_url && (
                    <div className="rounded-2xl overflow-hidden flex-shrink-0"
                      style={{ height: 130, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <img src={question.image_url} alt="" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
                    </div>
                  )}

                  {/* Question text */}
                  <div className="rounded-2xl p-4 flex-shrink-0"
                    style={{
                      background: isCorrect
                        ? "linear-gradient(135deg, rgba(2,26,10,0.9) 0%, rgba(10,92,30,0.5) 100%)"
                        : isBuzzed
                        ? "linear-gradient(135deg, rgba(26,12,2,0.9) 0%, rgba(124,51,0,0.5) 100%)"
                        : "linear-gradient(135deg, rgba(7,21,53,0.9) 0%, rgba(12,36,112,0.5) 100%)",
                      border: `1px solid ${accentBg(0.3)}`,
                    }}>
                    <p className="text-white text-base font-bold leading-snug text-center">
                      {question.question_text}
                    </p>
                  </div>

                  {/* Options — read-only, highlight correct on reveal */}
                  <div className="grid grid-cols-2 gap-2 flex-shrink-0">
                    {question.options.map((opt, i) => {
                      const isRevealed = revealedIndex !== null;
                      const optCorrect = revealedIndex === i;
                      const optDim = isRevealed && !optCorrect;
                      return (
                        <div key={i}
                          className="rounded-xl p-3 flex items-start gap-2"
                          style={{
                            background: optCorrect ? "rgba(34,197,94,0.2)" : optDim ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.08)",
                            border: optCorrect ? "1px solid #22c55e" : optDim ? "1px solid rgba(255,255,255,0.04)" : `1px solid ${accentBg(0.2)}`,
                            boxShadow: optCorrect ? "0 0 24px rgba(34,197,94,0.3)" : undefined,
                          }}>
                          <span className="text-xs font-black w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5"
                            style={{ background: optCorrect ? "#22c55e" : optDim ? "rgba(255,255,255,0.06)" : accent, color: "white" }}>
                            {OPTION_LABELS[i]}
                          </span>
                          <span className={`text-sm leading-snug font-medium ${optDim ? "text-zinc-600" : optCorrect ? "text-green-200" : "text-zinc-200"}`}>
                            {opt}
                          </span>
                        </div>
                      );
                    })}
                  </div>


                  {/* Scores */}
                  <div className="flex items-stretch gap-3 mt-auto pb-1 flex-shrink-0">
                    <div className="flex-1 rounded-2xl p-3 flex flex-col items-center transition-all duration-500"
                      style={{
                        background: buzzWinner?.side === "LEFT" ? "rgba(249,115,22,0.2)" : "rgba(255,255,255,0.07)",
                        border: buzzWinner?.side === "LEFT" ? "1px solid rgba(249,115,22,0.6)" : `1px solid ${accentBg(0.15)}`,
                      }}>
                      {buzzWinner?.side === "LEFT" && <div className="w-2 h-2 rounded-full mb-1 animate-pulse" style={{ background: "#f97316" }} />}
                      <p className="text-zinc-400 text-xs mb-0.5 truncate max-w-full">{left?.name ?? "—"}</p>
                      <p className="text-white text-3xl font-black">{left?.score ?? 0}</p>
                    </div>
                    <div className="flex flex-col items-center justify-center px-1">
                      <span className="font-black text-xl tracking-widest uppercase"
                        style={{ color: "#ffffff", textShadow: `0 0 16px rgba(255,255,255,0.6), 0 0 40px ${accentBg(0.6)}`, letterSpacing: "0.15em" }}>
                        VS
                      </span>
                    </div>
                    <div className="flex-1 rounded-2xl p-3 flex flex-col items-center transition-all duration-500"
                      style={{
                        background: buzzWinner?.side === "RIGHT" ? "rgba(249,115,22,0.2)" : "rgba(255,255,255,0.07)",
                        border: buzzWinner?.side === "RIGHT" ? "1px solid rgba(249,115,22,0.6)" : `1px solid ${accentBg(0.15)}`,
                      }}>
                      {buzzWinner?.side === "RIGHT" && <div className="w-2 h-2 rounded-full mb-1 animate-pulse" style={{ background: "#f97316" }} />}
                      <p className="text-zinc-400 text-xs mb-0.5 truncate max-w-full">{right?.name ?? "—"}</p>
                      <p className="text-white text-3xl font-black">{right?.score ?? 0}</p>
                    </div>
                  </div>

                </div>
              )}
            </div>

            {/* Bottom dock — timer + buzz button */}
            {question && !showEnded && (
              <div className="px-5 pb-5 pt-2 flex-shrink-0">
                <div className="rounded-2xl flex items-center gap-3 px-3 py-3"
                  style={{ background: "rgba(0,0,0,0.4)", border: `1px solid ${accentBg(0.15)}` }}>

                  {/* Timer circle */}
                  <div style={{ position: "relative", width: 56, height: 56, flexShrink: 0 }}>
                    <svg width="56" height="56" style={{ transform: "rotate(-90deg)" }}>
                      <circle cx="28" cy="28" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3.5" />
                      <circle cx="28" cy="28" r={radius} fill="none"
                        stroke={timerColor} strokeWidth="3.5" strokeLinecap="round"
                        strokeDasharray={circ} strokeDashoffset={timerOffset}
                        style={{ transition: timeLeft === TIMER_SECONDS ? "stroke 0.3s ease" : "stroke-dashoffset 0.9s linear, stroke 0.3s ease" }}
                      />
                    </svg>
                    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <span style={{ color: timeLeft !== null ? timerColor : "rgba(255,255,255,0.3)", fontSize: timeLeft !== null ? 18 : 13, fontWeight: 900, lineHeight: 1 }}>
                        {timeLeft !== null ? timeLeft : "—"}
                      </span>
                    </div>
                  </div>

                  {/* BUZZ button */}
                  <button
                    onPointerDown={canBuzz ? buzz : undefined}
                    disabled={!canBuzz}
                    className="buzz-btn flex-1 rounded-xl font-black text-lg tracking-wide select-none"
                    style={{
                      height: 50,
                      background: hasBuzzed
                        ? "linear-gradient(180deg, #dc2626 0%, #b91c1c 100%)"
                        : buzzWinner
                        ? "rgba(255,255,255,0.06)"
                        : canBuzz
                        ? "linear-gradient(180deg, #f87171 0%, #ef4444 45%, #dc2626 100%)"
                        : "rgba(255,255,255,0.06)",
                      color: buzzWinner && buzzWinner.contestantId !== session.id ? "rgba(255,255,255,0.25)" : "white",
                      border: "none",
                      cursor: canBuzz ? "pointer" : "default",
                      boxShadow: canBuzz && !hasBuzzed
                        ? "0 5px 0 #991b1b, 0 8px 16px rgba(0,0,0,0.5)"
                        : hasBuzzed
                        ? "0 2px 0 #7f1d1d, 0 4px 8px rgba(0,0,0,0.4)"
                        : "none",
                      transform: "translateY(0)",
                    }}
                  >
                    {hasBuzzed ? "BUZZED!" : buzzWinner ? "LOCKED" : "BUZZ!"}
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </>
  );
}
