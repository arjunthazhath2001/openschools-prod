"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { io, type Socket } from "socket.io-client";

const API = process.env.NEXT_PUBLIC_API_URL!;
const LOGO = "https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png";

type Contestant = { id: number; name: string; side: "LEFT" | "RIGHT"; score: number };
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
type BuzzWinner = { buzzId: number; contestantId: number; side: "LEFT" | "RIGHT"; name: string; delta_ms: number };

const OPTION_LABELS = ["A", "B", "C", "D"];
const GENRE_LABEL: Record<string, string> = {
  CURRENT_AFFAIRS: "Current Affairs", SCIENCE: "Science", HISTORY: "History",
  SPORTS: "Sports", GEOGRAPHY: "Geography", GENERAL_KNOWLEDGE: "General Knowledge",
  TECHNOLOGY: "Technology", ENTERTAINMENT: "Entertainment", LITERATURE: "Literature",
  MATHEMATICS: "Mathematics",
};

export default function StreamWidget() {
  const { showId } = useParams<{ showId: string }>();
  const socketRef = useRef<Socket | null>(null);

  const [contestants, setContestants] = useState<Contestant[]>([]);
  const [showTitle, setShowTitle] = useState("");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [displayId, setDisplayId] = useState<number | null>(null); // which question is shown
  const [buzzWinner, setBuzzWinner] = useState<BuzzWinner | null>(null);
  const [revealedIndex, setRevealedIndex] = useState<number | null>(null);
  const [showEnded, setShowEnded] = useState(false);

  // Load initial show data — restore mid-game state if page is opened late
  useEffect(() => {
    fetch(`${API}/quiz/shows/${showId}`)
      .then((r) => r.json())
      .then((show) => {
        setShowTitle(show.title);
        setContestants(show.contestants ?? []);
        const qs: QuizQuestion[] = show.questions ?? [];
        setQuestions(qs);
        if (show.status === "FINISHED") { setShowEnded(true); return; }

        const active = qs.find((q) => q.status === "ACTIVE" || q.status === "BUZZED");
        const revealed = !active && [...qs].reverse().find((q) => q.status === "REVEALED");

        if (active) {
          setDisplayId(active.id);
        } else if (revealed) {
          setDisplayId(revealed.id);
          setRevealedIndex(revealed.correct_index);
        }
      });
  }, [showId]);

  // WebSocket — handles all real-time updates going forward
  useEffect(() => {
    const socket = io(API, { transports: ["websocket"] });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("join_show", { showId: Number(showId) });
    });

    socket.on("question_active", ({ question: q }: { question: QuizQuestion }) => {
      // Merge with local question to preserve image_url and correct_index
      setQuestions((prev) => {
        const existing = prev.find((p) => p.id === q.id);
        const merged = existing ? { ...existing, ...q, status: "ACTIVE" } : { ...q, status: "ACTIVE" };
        return prev.map((p) => p.id === q.id ? merged : { ...p, status: p.status === "ACTIVE" || p.status === "BUZZED" ? "PENDING" : p.status });
      });
      setDisplayId(q.id);
      setBuzzWinner(null);
      setRevealedIndex(null);
    });

    socket.on("buzz_winner", (data: BuzzWinner) => {
      setBuzzWinner(data);
    });

    socket.on("question_revealed", ({ questionId, correct_index }: { questionId: number; correct_index: number }) => {
      setRevealedIndex(correct_index);
      setQuestions((prev) => prev.map((q) => q.id === questionId ? { ...q, status: "REVEALED" } : q));
    });

    socket.on("scores_update", ({ contestants: c }: { contestants: Contestant[] }) => {
      setContestants(c);
    });

    socket.on("show_ended", ({ contestants: c }: { contestants: Contestant[] }) => {
      setContestants(c);
      setShowEnded(true);
    });

    return () => { socket.disconnect(); };
  }, [showId]);

  // Derived question to display
  const question = questions.find((q) => q.id === displayId) ?? null;
  const displayIdx = questions.findIndex((q) => q.id === displayId);
  const prevQ = displayIdx > 0 ? questions[displayIdx - 1] : null;
  const nextQ = displayIdx < questions.length - 1 ? questions[displayIdx + 1] : null;

  async function handlePrev() {
    if (!prevQ) return;
    setDisplayId(prevQ.id);
    setBuzzWinner(null);
    if (prevQ.status === "REVEALED") setRevealedIndex(prevQ.correct_index);
    else setRevealedIndex(null);
  }

  async function handleNext() {
    if (!nextQ) return;
    if (nextQ.status === "PENDING") {
      // Activate the next question
      await fetch(`${API}/quiz/shows/${showId}/questions/${nextQ.id}/activate`, { method: "POST" });
      // Socket event will update state
    } else {
      setDisplayId(nextQ.id);
      setBuzzWinner(null);
      if (nextQ.status === "REVEALED") setRevealedIndex(nextQ.correct_index);
      else setRevealedIndex(null);
    }
  }

  async function handleOptionClick(i: number) {
    if (!question) return;
    const q = questions.find((q) => q.id === question.id);
    if (!q) return;
    if (q.status !== "ACTIVE" && q.status !== "BUZZED") return;
    // Clicking an option reveals the answer (correct_index is in DB)
    await fetch(`${API}/quiz/shows/${showId}/questions/${question.id}/reveal`, { method: "POST" });
  }

  const left = contestants.find((c) => c.side === "LEFT");
  const right = contestants.find((c) => c.side === "RIGHT");
  const winner = showEnded
    ? contestants.reduce((a, b) => (a.score >= b.score ? a : b), contestants[0]!)
    : null;

  const isLive = question && (question.status === "ACTIVE" || question.status === "BUZZED");
  const canReveal = isLive && revealedIndex === null;

  return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      {/* 9:16 mobile frame */}
      <div
        className="relative flex flex-col"
        style={{
          width: 390,
          height: 844,
          borderRadius: 40,
          overflow: "hidden",
          boxShadow: "0 0 80px rgba(0,0,0,0.9)",
          background: "linear-gradient(160deg, #060c1f 0%, #0e2459 30%, #1540a0 52%, #0a1b50 72%, #040810 100%)",
        }}
      >
        {/* Top — logo centered */}
        <div className="flex flex-col items-center pt-8 pb-3 px-6">
          <img
            src={LOGO}
            alt="OpenSchools"
            style={{ width: 48, height: 48, objectFit: "contain" }}
          />
          <span className="text-white font-bold text-sm tracking-wide mt-1">OpenSchools</span>
          {question && (
            <span className="text-blue-400 text-xs font-semibold uppercase tracking-widest mt-0.5">
              {GENRE_LABEL[question.genre] ?? question.genre}
            </span>
          )}
          {showTitle && (
            <p className="text-blue-200/40 text-xs uppercase tracking-widest mt-0.5">{showTitle}</p>
          )}
        </div>

        {/* Main content area */}
        <div className="flex-1 flex flex-col px-6 overflow-hidden">
          {!question && !showEnded && (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
                  style={{ background: "rgba(255,255,255,0.07)" }}
                >
                  <span className="text-3xl">🎯</span>
                </div>
                <p className="text-blue-200/60 text-sm">Waiting for question…</p>
              </div>
            </div>
          )}

          {showEnded && winner && (
            <div className="flex-1 flex flex-col items-center justify-center gap-4">
              <div className="text-5xl">🏆</div>
              <p className="text-white text-2xl font-black">{winner.name} Wins!</p>
              <div className="flex gap-6 mt-4">
                {contestants.map((c) => (
                  <div key={c.id} className="text-center">
                    <p className="text-blue-200/60 text-xs mb-1">{c.name}</p>
                    <p className="text-white text-3xl font-black">{c.score}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {question && !showEnded && (
            <>
              {/* Question number + live badge */}
              <div className="mb-2 flex items-center gap-2">
                <span className="text-blue-300/60 text-xs">Q{question.order_index + 1}</span>
                {isLive && (
                  <span
                    className="text-xs font-bold px-2 py-0.5 rounded-full uppercase tracking-widest"
                    style={{ background: "rgba(59,130,246,0.2)", color: "#60a5fa", border: "1px solid rgba(59,130,246,0.4)" }}
                  >
                    LIVE
                  </span>
                )}
              </div>

              {/* Image (for image-based questions) */}
              {question.image_url && (
                <div className="rounded-2xl overflow-hidden mb-3" style={{ height: 160 }}>
                  <img
                    src={question.image_url}
                    alt="Question image"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              )}

              {/* Question text */}
              <div
                className="rounded-2xl p-4 mb-4"
                style={{
                  background: "linear-gradient(135deg, rgba(14,36,89,0.8) 0%, rgba(21,64,160,0.4) 100%)",
                  border: "1px solid rgba(59,130,246,0.3)",
                }}
              >
                <p className="text-white text-lg font-bold leading-tight text-center">
                  {question.question_text}
                </p>
              </div>

              {/* Options grid */}
              <div className="grid grid-cols-2 gap-2 mb-4">
                {question.options.map((opt, i) => {
                  const isCorrect = revealedIndex === i;
                  const isWrong = revealedIndex !== null && revealedIndex !== i;
                  const clickable = canReveal;
                  return (
                    <div
                      key={i}
                      onClick={() => clickable && handleOptionClick(i)}
                      className="rounded-xl p-3 flex items-start gap-2 transition-all duration-300"
                      style={{
                        background: isCorrect
                          ? "rgba(34, 197, 94, 0.2)"
                          : isWrong
                          ? "rgba(255,255,255,0.03)"
                          : "rgba(255,255,255,0.07)",
                        border: isCorrect
                          ? "1px solid #22c55e"
                          : isWrong
                          ? "1px solid rgba(255,255,255,0.04)"
                          : "1px solid rgba(255,255,255,0.1)",
                        cursor: clickable ? "pointer" : "default",
                        transform: clickable ? "scale(1)" : undefined,
                        boxShadow: isCorrect ? "0 0 20px rgba(34,197,94,0.2)" : undefined,
                      }}
                    >
                      <span
                        className="text-xs font-black w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5"
                        style={{
                          background: isCorrect ? "#22c55e" : isWrong ? "rgba(255,255,255,0.06)" : "#2563eb",
                          color: "white",
                        }}
                      >
                        {OPTION_LABELS[i]}
                      </span>
                      <span className={`text-sm leading-snug font-medium ${isWrong ? "text-zinc-600" : "text-zinc-200"}`}>
                        {opt}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Buzz indicator */}
              {buzzWinner && (
                <div
                  className="rounded-2xl p-3 text-center transition-all duration-300"
                  style={{ background: "rgba(239, 68, 68, 0.15)", border: "1px solid rgba(239, 68, 68, 0.4)" }}
                >
                  <p className="text-red-400 text-xs uppercase tracking-widest mb-0.5">Buzzed in!</p>
                  <p className="text-white text-lg font-black">{buzzWinner.name}</p>
                  <p className="text-zinc-400 text-xs mt-0.5">
                    {buzzWinner.delta_ms < 1000 ? `${buzzWinner.delta_ms.toFixed(0)}ms` : `${(buzzWinner.delta_ms / 1000).toFixed(2)}s`}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Navigation dock */}
        {questions.length > 0 && !showEnded && (
          <div className="px-6 pb-3 pt-2">
            <div
              className="rounded-2xl flex items-center justify-between px-4 py-2"
              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)" }}
            >
              <button
                onClick={handlePrev}
                disabled={!prevQ}
                className="w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-150 disabled:opacity-30"
                style={{ background: prevQ ? "rgba(59,130,246,0.2)" : "transparent", border: prevQ ? "1px solid rgba(59,130,246,0.4)" : "1px solid transparent" }}
              >
                <span className="text-white text-sm font-black">‹</span>
              </button>

              {/* Question dots */}
              <div className="flex items-center gap-1.5">
                {questions.map((q) => (
                  <button
                    key={q.id}
                    onClick={() => {
                      setDisplayId(q.id);
                      setBuzzWinner(null);
                      setRevealedIndex(q.status === "REVEALED" ? q.correct_index : null);
                    }}
                    className="rounded-full transition-all duration-200"
                    style={{
                      width: q.id === displayId ? 20 : 7,
                      height: 7,
                      background:
                        q.status === "ACTIVE" || q.status === "BUZZED"
                          ? "#3b82f6"
                          : q.status === "REVEALED"
                          ? "#22c55e"
                          : q.id === displayId
                          ? "rgba(255,255,255,0.7)"
                          : "rgba(255,255,255,0.2)",
                    }}
                  />
                ))}
              </div>

              <button
                onClick={handleNext}
                disabled={!nextQ}
                className="w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-150 disabled:opacity-30"
                style={{ background: nextQ ? "rgba(59,130,246,0.2)" : "transparent", border: nextQ ? "1px solid rgba(59,130,246,0.4)" : "1px solid transparent" }}
              >
                <span className="text-white text-sm font-black">›</span>
              </button>
            </div>
          </div>
        )}

        {/* Bottom bar — contestant scores */}
        <div
          className="px-4 pb-6 pt-3"
          style={{ borderTop: "1px solid rgba(255,255,255,0.06)", background: "rgba(0,0,0,0.3)" }}
        >
          <div className="flex items-stretch gap-3">
            {/* LEFT contestant */}
            <div
              className="flex-1 rounded-2xl p-3 flex flex-col items-center transition-all duration-500"
              style={{
                background: buzzWinner?.side === "LEFT" ? "rgba(239, 68, 68, 0.2)" : "rgba(255,255,255,0.05)",
                border: buzzWinner?.side === "LEFT" ? "1px solid rgba(239, 68, 68, 0.6)" : "1px solid rgba(255,255,255,0.08)",
              }}
            >
              {buzzWinner?.side === "LEFT" && <div className="w-2 h-2 rounded-full bg-red-500 mb-1 animate-pulse" />}
              <p className="text-zinc-400 text-xs mb-1 truncate max-w-full">{left?.name ?? "—"}</p>
              <p className="text-white text-3xl font-black">{left?.score ?? 0}</p>
            </div>

            {/* VS divider */}
            <div className="flex items-center justify-center px-1">
              <span className="text-zinc-600 text-xs font-bold">VS</span>
            </div>

            {/* RIGHT contestant */}
            <div
              className="flex-1 rounded-2xl p-3 flex flex-col items-center transition-all duration-500"
              style={{
                background: buzzWinner?.side === "RIGHT" ? "rgba(239, 68, 68, 0.2)" : "rgba(255,255,255,0.05)",
                border: buzzWinner?.side === "RIGHT" ? "1px solid rgba(239, 68, 68, 0.6)" : "1px solid rgba(255,255,255,0.08)",
              }}
            >
              {buzzWinner?.side === "RIGHT" && <div className="w-2 h-2 rounded-full bg-red-500 mb-1 animate-pulse" />}
              <p className="text-zinc-400 text-xs mb-1 truncate max-w-full">{right?.name ?? "—"}</p>
              <p className="text-white text-3xl font-black">{right?.score ?? 0}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
