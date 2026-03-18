"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL!;
const LOGO = "https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png";
const OPTION_LABELS = ["A", "B", "C", "D"];

type QuizQuestion = {
  id: number;
  question_text: string;
  options: string[];
  correct_index: number;
  image_url?: string | null;
  audio_url?: string | null;
};

type ShowData = {
  id: number;
  title: string;
  hook: string | null;
  hook_audio_url: string | null;
  niche: string | null;
  questions: QuizQuestion[];
};

type Phase = "idle" | "hook" | "question" | "reveal" | "end";

function playChime() {
  try {
    const ctx = new AudioContext();
    const t = ctx.currentTime;
    [523, 659, 784, 1047].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.connect(g);
      g.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.value = freq;
      const s = t + i * 0.1;
      g.gain.setValueAtTime(0.4, s);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.35);
      osc.start(s);
      osc.stop(s + 0.35);
    });
    setTimeout(() => ctx.close(), 2000);
  } catch {}
}

export default function AutoplayPage() {
  const { showId } = useParams<{ showId: string }>();

  const [show, setShow] = useState<ShowData | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [qIndex, setQIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(5);
  const [optionsVisible, setOptionsVisible] = useState([false, false, false, false]);
  const [correctGlow, setCorrectGlow] = useState(false);
  const [screenGreen, setScreenGreen] = useState(false);
  const [started, setStarted] = useState(false);

  const cancelledRef = useRef(false);

  // Fetch show data
  useEffect(() => {
    fetch(`${API}/quiz/shows/${showId}`)
      .then((r) => r.json())
      .then((data: ShowData) => setShow(data));
  }, [showId]);

  function sleep(ms: number) {
    return new Promise<void>((resolve) => setTimeout(resolve, ms));
  }

  async function playAudio(url: string): Promise<void> {
    return new Promise<void>((resolve) => {
      const audio = new Audio(url);
      audio.onended = () => resolve();
      audio.onerror = () => resolve();
      audio.play().catch(() => resolve());
      // Safety: always resolve after 12 seconds
      setTimeout(resolve, 12000);
    });
  }

  async function runSequence(showData: ShowData) {
    cancelledRef.current = false;

    // ── Hook phase ───────────────────────────────────────────────────────────
    setPhase("hook");
    setScreenGreen(false);

    if (showData.hook_audio_url) {
      await playAudio(showData.hook_audio_url);
    } else {
      await sleep(3000);
    }
    await sleep(1200);

    // ── Questions ────────────────────────────────────────────────────────────
    for (let i = 0; i < showData.questions.length; i++) {
      if (cancelledRef.current) return;

      const q = showData.questions[i]!;
      setQIndex(i);
      setOptionsVisible([false, false, false, false]);
      setCorrectGlow(false);
      setScreenGreen(false);
      setTimeLeft(5);
      setPhase("question");

      // Play question audio (fire and forget — runs concurrently with timer)
      if (q.audio_url) {
        new Audio(q.audio_url).play().catch(() => {});
      }

      // Stagger options pop-in: A at 0.6s, B at 1.1s, C at 1.6s, D at 2.1s
      const optionTimers = [0, 1, 2, 3].map((j) =>
        setTimeout(() => {
          if (cancelledRef.current) return;
          setOptionsVisible((prev) => {
            const next = [...prev] as [boolean, boolean, boolean, boolean];
            next[j] = true;
            return next;
          });
        }, 600 + j * 500)
      );

      // 5-second countdown
      for (let t = 5; t >= 1; t--) {
        if (cancelledRef.current) { optionTimers.forEach(clearTimeout); return; }
        setTimeLeft(t);
        await sleep(1000);
      }
      optionTimers.forEach(clearTimeout);
      setTimeLeft(0);

      // ── Reveal ─────────────────────────────────────────────────────────────
      if (cancelledRef.current) return;
      setOptionsVisible([true, true, true, true]);
      setCorrectGlow(true);
      setPhase("reveal");
      playChime();
      await sleep(400);
      setScreenGreen(true);
      await sleep(2200);
      setScreenGreen(false);
    }

    if (!cancelledRef.current) setPhase("end");
  }

  function handleStart() {
    if (!show) return;
    setStarted(true);
    runSequence(show);
  }

  useEffect(() => {
    return () => { cancelledRef.current = true; };
  }, []);

  const currentQ = show?.questions[qIndex] ?? null;
  const isRevealPhase = phase === "reveal";
  const isQuestionPhase = phase === "question" || phase === "reveal";

  // Timer ring
  const TIMER_TOTAL = 5;
  const radius = 22;
  const circ = 2 * Math.PI * radius;
  const progress = timeLeft / TIMER_TOTAL;
  const timerOffset = circ * (1 - progress);
  const timerColor = timeLeft > 3 ? "#22c55e" : timeLeft > 1 ? "#f59e0b" : "#ef4444";

  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{ background: "#000" }}
    >
      {/* Portrait frame — 390px, same as stream widget */}
      <div
        style={{
          width: 390,
          height: "min(844px, 100vh)",
          position: "relative",
          overflow: "hidden",
          background: screenGreen
            ? "linear-gradient(180deg, #021a0a 0%, #0a5c1e 100%)"
            : "linear-gradient(180deg, #060714 0%, #0b0d24 60%, #060714 100%)",
          transition: "background 0.35s ease",
          boxShadow: screenGreen
            ? "0 0 60px rgba(34,197,94,0.4), 0 0 120px rgba(34,197,94,0.2)"
            : "0 0 80px rgba(0,0,0,0.9)",
        }}
      >

        {/* ── Idle / Start screen ─────────────────────────────────────────── */}
        {!started && (
          <div
            style={{
              position: "absolute", inset: 0, display: "flex",
              flexDirection: "column", alignItems: "center", justifyContent: "center",
              gap: 24, padding: 32,
            }}
          >
            <img src={LOGO} alt="" style={{ width: 56, height: 56, objectFit: "contain" }} />
            <div style={{ textAlign: "center" }}>
              <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 12, letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 8 }}>
                {show?.niche ? `${show.niche} Quiz` : "Quiz Reel"}
              </p>
              {show?.hook && (
                <p style={{ color: "#fff", fontSize: 18, fontWeight: 900, lineHeight: 1.3, maxWidth: 280 }}>
                  {show.hook}
                </p>
              )}
            </div>
            <button
              onClick={handleStart}
              disabled={!show}
              style={{
                padding: "14px 40px", borderRadius: 50,
                background: show ? "linear-gradient(135deg, #3b82f6, #6366f1)" : "rgba(255,255,255,0.1)",
                color: "#fff", fontWeight: 900, fontSize: 16,
                border: "none", cursor: show ? "pointer" : "not-allowed",
                boxShadow: show ? "0 4px 24px rgba(99,102,241,0.5)" : "none",
                letterSpacing: "0.05em",
              }}
            >
              {show ? "▶  Start" : "Loading…"}
            </button>
          </div>
        )}

        {/* ── Hook phase ──────────────────────────────────────────────────── */}
        {started && phase === "hook" && (
          <div
            style={{
              position: "absolute", inset: 0, display: "flex",
              flexDirection: "column", alignItems: "center", justifyContent: "center",
              padding: "48px 32px", gap: 20,
            }}
          >
            <img src={LOGO} alt="" style={{ width: 44, height: 44, objectFit: "contain", opacity: 0.85 }} />
            <div
              style={{
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: 20, padding: "28px 24px",
                textAlign: "center",
              }}
            >
              <p
                style={{
                  color: "#fff", fontSize: 26, fontWeight: 900, lineHeight: 1.25,
                  textShadow: "0 0 40px rgba(99,102,241,0.6)",
                  animation: "hookPulse 1.8s ease-in-out infinite",
                }}
              >
                {show?.hook ?? "Get ready!"}
              </p>
            </div>
            <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 13, letterSpacing: "0.1em" }}>
              {show?.questions.length ?? 5} questions • 5 seconds each
            </p>
          </div>
        )}

        {/* ── Question / Reveal phase ─────────────────────────────────────── */}
        {started && isQuestionPhase && currentQ && (
          <div style={{ display: "flex", flexDirection: "column", height: "100%", padding: "16px 20px 20px" }}>

            {/* Logo + hook bar */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10, flexShrink: 0 }}>
              <img src={LOGO} alt="" style={{ width: 30, height: 30, objectFit: "contain" }} />
              <p style={{
                color: "rgba(255,255,255,0.55)", fontSize: 11, fontWeight: 700,
                letterSpacing: "0.05em", flex: 1,
                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              }}>
                {show?.hook ?? ""}
              </p>
              <span style={{
                fontSize: 10, fontWeight: 800, color: "rgba(255,255,255,0.3)",
                letterSpacing: "0.12em", textTransform: "uppercase",
              }}>
                Q{qIndex + 1}/{show?.questions.length ?? 5}
              </span>
            </div>

            {/* Image */}
            {currentQ.image_url && (
              <div style={{
                borderRadius: 16, overflow: "hidden", flexShrink: 0,
                height: 140, background: "rgba(0,0,0,0.4)",
                display: "flex", alignItems: "center", justifyContent: "center",
                marginBottom: 12,
              }}>
                <img src={currentQ.image_url} alt="" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
              </div>
            )}

            {/* Question text */}
            <div
              style={{
                background: isRevealPhase
                  ? "linear-gradient(135deg, rgba(2,26,10,0.92) 0%, rgba(10,92,30,0.55) 100%)"
                  : "linear-gradient(135deg, rgba(7,21,53,0.92) 0%, rgba(12,36,112,0.55) 100%)",
                border: isRevealPhase ? "1px solid rgba(34,197,94,0.4)" : "1px solid rgba(59,130,246,0.3)",
                borderRadius: 18, padding: "18px 16px",
                flexShrink: 0, marginBottom: 14,
                transition: "background 0.4s ease, border-color 0.4s ease",
              }}
            >
              <p style={{
                color: "#fff", fontSize: 17, fontWeight: 900,
                lineHeight: 1.35, textAlign: "center",
              }}>
                {currentQ.question_text}
              </p>
            </div>

            {/* Options */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, flexShrink: 0 }}>
              {currentQ.options.map((opt, i) => {
                const isCorrect = i === currentQ.correct_index;
                const visible = optionsVisible[i];
                const glow = isRevealPhase && isCorrect && correctGlow;

                return (
                  <div
                    key={i}
                    style={{
                      borderRadius: 14, padding: "12px 10px",
                      display: "flex", alignItems: "center", gap: 8,
                      background: glow
                        ? "rgba(34,197,94,0.25)"
                        : "rgba(255,255,255,0.07)",
                      border: glow
                        ? "1px solid #22c55e"
                        : "1px solid rgba(255,255,255,0.1)",
                      boxShadow: glow ? "0 0 28px rgba(34,197,94,0.45)" : undefined,
                      opacity: visible ? 1 : 0,
                      transform: visible ? "scale(1)" : "scale(0.55)",
                      transition: glow
                        ? "background 0.3s, border-color 0.3s, box-shadow 0.3s"
                        : "opacity 0s, transform 0s",
                      animation: visible && !isRevealPhase ? "optionPop 0.45s cubic-bezier(0.34,1.56,0.64,1) both" : undefined,
                    }}
                  >
                    <span style={{
                      width: 22, height: 22, borderRadius: 7, flexShrink: 0,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 10, fontWeight: 900, color: "#fff",
                      background: glow ? "#22c55e" : "rgba(99,102,241,0.7)",
                      boxShadow: glow ? "0 0 10px rgba(34,197,94,0.6)" : undefined,
                    }}>
                      {OPTION_LABELS[i]}
                    </span>
                    <span style={{
                      fontSize: 13, fontWeight: 700,
                      color: glow ? "#86efac" : "rgba(255,255,255,0.88)",
                      lineHeight: 1.2,
                    }}>
                      {opt}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Timer */}
            <div style={{ flex: 1 }} />
            <div style={{ display: "flex", justifyContent: "center", paddingBottom: 4, flexShrink: 0 }}>
              {isRevealPhase ? (
                <div style={{
                  display: "flex", alignItems: "center", gap: 8,
                  background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.4)",
                  borderRadius: 50, padding: "8px 20px",
                }}>
                  <span style={{ color: "#4ade80", fontSize: 15, fontWeight: 900 }}>✓</span>
                  <span style={{ color: "#86efac", fontSize: 13, fontWeight: 800 }}>
                    {currentQ.options[currentQ.correct_index]}
                  </span>
                </div>
              ) : (
                <div style={{ position: "relative", width: 56, height: 56 }}>
                  <svg width="56" height="56" style={{ transform: "rotate(-90deg)" }}>
                    <circle cx="28" cy="28" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3.5" />
                    <circle
                      cx="28" cy="28" r={radius} fill="none"
                      stroke={timerColor} strokeWidth="3.5" strokeLinecap="round"
                      strokeDasharray={circ} strokeDashoffset={timerOffset}
                      style={{ transition: "stroke-dashoffset 0.9s linear, stroke 0.3s ease" }}
                    />
                  </svg>
                  <div style={{
                    position: "absolute", inset: 0, display: "flex",
                    alignItems: "center", justifyContent: "center",
                  }}>
                    <span style={{ color: timerColor, fontSize: 18, fontWeight: 900, lineHeight: 1 }}>
                      {timeLeft}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── End screen ──────────────────────────────────────────────────── */}
        {started && phase === "end" && (
          <div style={{
            position: "absolute", inset: 0, display: "flex",
            flexDirection: "column", alignItems: "center", justifyContent: "center",
            gap: 20, padding: 32,
          }}>
            <span style={{ fontSize: 56 }}>🎉</span>
            <p style={{ color: "#fff", fontSize: 22, fontWeight: 900, textAlign: "center" }}>
              That's a wrap!
            </p>
            <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 13, textAlign: "center" }}>
              Follow for more quizzes
            </p>
          </div>
        )}
      </div>

      {/* CSS animations */}
      <style>{`
        @keyframes optionPop {
          0% { opacity: 0; transform: scale(0.5); }
          65% { transform: scale(1.08); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes hookPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.85; transform: scale(1.02); }
        }
      `}</style>
    </div>
  );
}
