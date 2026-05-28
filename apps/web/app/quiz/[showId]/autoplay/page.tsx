"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";

// API base URL injected at build time via Next.js env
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

type Phase = "question" | "reveal" | "end";

// Plays a four-note ascending chime (C5→E5→G5→C6) using the Web Audio API.
// Fired when the correct answer is revealed after each question.
// Each note is staggered 100ms apart and fades out with an exponential envelope.
// The AudioContext is closed after 2 s to release OS audio resources.
function playChime() {
  try {
    const ctx = new AudioContext();
    const t = ctx.currentTime;
    [523, 659, 784, 1047].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.connect(g); g.connect(ctx.destination);
      osc.type = "sine"; osc.frequency.value = freq;
      const s = t + i * 0.1;            // stagger each note by 100 ms
      g.gain.setValueAtTime(0.4, s);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.35); // fade-out envelope
      osc.start(s); osc.stop(s + 0.35);
    });
    setTimeout(() => ctx.close(), 2000);
  } catch {}
}

// AutoplayPage — headless-browser-friendly quiz player designed for OBS recording.
//
// Two operating modes:
//   1. Manual (no ?autostart=1): click "Start" to begin playback immediately.
//   2. Autostart (?autostart=1): page sets document.title="QUIZ-READY", then polls
//      /recording-go every 100ms.  When the external record-quiz.mjs script detects
//      OBS is rolling and responds 200, the UI appears and audio starts — this
//      eliminates any black-screen gap between OBS starting the recording and the
//      quiz appearing on screen.  At the end, document.title="QUIZ-DONE" signals
//      the script to stop the recording while the correct-answer frame is still
//      visible on screen.
export default function AutoplayPage() {
  return null; // DISABLED — Live Quiz Show Module
  // eslint-disable-next-line no-unreachable
  const { showId } = useParams<{ showId: string }>();
  const searchParams = useSearchParams();
  // ?autostart=1 is appended by record-quiz.mjs before launching the browser
  const autostart = searchParams.get("autostart") === "1";

  const [show, setShow] = useState<ShowData | null>(null);
  const [phase, setPhase] = useState<Phase>("question");
  const [qIndex, setQIndex] = useState(0);          // index into show.questions[]
  const [timeLeft, setTimeLeft] = useState(3);       // countdown seconds shown in the timer ring
  const [timerStarted, setTimerStarted] = useState(false); // triggers CSS animation on timer ring
  const [correctGlow, setCorrectGlow] = useState(false);   // highlights correct option green on reveal
  const [screenGreen, setScreenGreen] = useState(false);   // brief full-screen green flash on reveal
  const [started, setStarted] = useState(false);    // hides the start-screen overlay once playback begins

  // cancelledRef: set to true on unmount so the async runSequence loop exits cleanly
  const cancelledRef = useRef(false);
  // startedRef: prevents the autostart polling effect from firing runSequence twice
  // if the show data arrives while the effect is already running
  const startedRef = useRef(false);

  useEffect(() => {
    fetch(`${API}/quiz/shows/${showId}`)
      .then((r) => r.json())
      .then((data: ShowData) => setShow(data));
  }, [showId]);

  useEffect(() => {
    if (autostart && show && !startedRef.current) {
      startedRef.current = true;
      document.title = "QUIZ-READY"; // OBS script detects this and starts recording

      // Poll API every 100ms until record-quiz.mjs signals OBS is recording.
      // UI stays dark until the exact moment OBS is ready — zero black screen gap.
      const poll = setInterval(async () => {
        try {
          const r = await fetch(`${API}/quiz/shows/${showId}/recording-go`);
          if (r.status === 200) {
            clearInterval(poll);
            setStarted(true);    // UI appears
            runSequence(show);   // audio starts — OBS is already rolling
          }
        } catch { /* ignore network blips */ }
      }, 100);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, autostart]);

  useEffect(() => { return () => { cancelledRef.current = true; }; }, []);


  function sleep(ms: number) { return new Promise<void>((r) => setTimeout(r, ms)); }

  // Plays audio from a URL (ElevenLabs pre-generated) or falls back to the
  // browser's built-in Web Speech API with the provided fallbackText.
  // Always resolves — never rejects — so the runSequence loop is never blocked
  // by a missing audio file or a browser that refuses autoplay.
  // Hard timeouts (12 s / 15 s) guard against stalled audio that never fires onended.
  async function playAudio(url: string | null | undefined, fallbackText?: string): Promise<void> {
    // Prefer ElevenLabs pre-recorded audio (stored on our CDN) for higher quality
    if (url) {
      return new Promise<void>((resolve) => {
        const audio = new Audio(url);
        audio.onended = () => resolve();
        audio.onerror  = () => resolve(); // broken URL → skip, don't stall
        audio.play().catch(() => resolve()); // autoplay blocked → skip
        setTimeout(resolve, 12000); // hard cap: no single clip should exceed 12 s
      });
    }
    // Fallback: Web Speech API — zero cost, works in Chrome/Edge on the recording machine
    if (fallbackText && typeof window !== "undefined" && "speechSynthesis" in window) {
      return new Promise<void>((resolve) => {
        window.speechSynthesis.cancel(); // clear any pending utterance from a previous call
        const utterance = new SpeechSynthesisUtterance(fallbackText);
        utterance.rate  = 0.92; // slightly slower than default for clarity
        utterance.pitch = 1;
        utterance.onend   = () => resolve();
        utterance.onerror = () => resolve();
        window.speechSynthesis.speak(utterance);
        setTimeout(resolve, 15000); // speech can be longer than audio clips
      });
    }
  }

  function handleStart() {
    if (!show) return;
    setStarted(true);
    runSequence(show);
  }

  // Main playback loop — drives every phase of the quiz sequentially.
  // This runs entirely in the browser (no server calls during playback) so
  // the recording is deterministic even if the API goes down mid-show.
  async function runSequence(showData: ShowData) {
    cancelledRef.current = false; // reset in case page was unmounted and remounted

    // Background music loops quietly at 4% volume throughout the entire quiz.
    // Volume is kept very low so it doesn't drown out the question audio.
    const bgMusic = new Audio("/game-song.mp3");
    bgMusic.loop   = true;
    bgMusic.volume = 0.04;
    bgMusic.play().catch(() => {});

    // Play the show's hook (catchy opener) before the first question
    if (showData.hook_audio_url || showData.hook) {
      await playAudio(showData.hook_audio_url, showData.hook ?? undefined);
      await sleep(400); // brief pause before Q1 begins
    }

    for (let i = 0; i < showData.questions.length; i++) {
      if (cancelledRef.current) return; // component unmounted — bail out

      const q = showData.questions[i]!;

      // Reset all visual state for the new question
      setQIndex(i);
      setTimerStarted(false);
      setCorrectGlow(false);
      setScreenGreen(false);
      setTimeLeft(3);
      setPhase("question");

      // Read the question aloud; wait until audio completes before showing the timer
      await playAudio(q.audio_url, `Question ${i + 1}. ${q.question_text}`);
      if (cancelledRef.current) return;

      // Audio finished — start the 3-second visual countdown.
      // setTimerStarted(true) triggers the CSS animation that drains the ring.
      setTimerStarted(true);
      // Play the timer tick SFX, but kill it after exactly 3 s so it doesn't
      // bleed into the reveal phase even if the audio file is longer.
      const sfx = new Audio("/5-sec-timer.mp3"); sfx.volume = 0.3; sfx.play().catch(() => {});
      setTimeout(() => { try { sfx.pause(); sfx.currentTime = 0; } catch {} }, 3000);

      // Decrement the visible countdown number once per second
      for (let t = 2; t >= 0; t--) {
        await sleep(1000);
        if (cancelledRef.current) return;
        setTimeLeft(t);
      }

      if (cancelledRef.current) return;

      // Transition to reveal phase: highlight correct answer + brief green flash
      setCorrectGlow(true);
      setPhase("reveal");
      playChime();
      await sleep(300);
      setScreenGreen(true);   // full-screen green pulse
      await sleep(300);
      setScreenGreen(false);  // back to dark green reveal background

      const isLast = i === showData.questions.length - 1;
      // Hold on the reveal for 1 second so viewers can read the answer
      await sleep(1000);

      // On the last question: signal OBS to stop recording *while the correct-answer
      // frame is still on screen* — otherwise OBS would capture a blank end screen.
      if (isLast) {
        document.title = "QUIZ-DONE"; // record-quiz.mjs polls document.title to detect this
        bgMusic.pause();
        bgMusic.currentTime = 0;
      }
    }

    // In autostart/record mode, stay frozen on the last reveal frame forever —
    // OBS has already stopped at QUIZ-DONE so there's nothing more to capture.
    // In manual mode, show the blue "end" screen to let the presenter know it's over.
    if (!cancelledRef.current && !autostart) setPhase("end");
  }

  const currentQ = show?.questions[qIndex] ?? null;
  const isRevealPhase = phase === "reveal";
  const isQuestionPhase = phase === "question" || phase === "reveal";

  const radius = 36;
  const circ = 2 * Math.PI * radius; // 226.19
  const timerColor = timeLeft === 3 ? "#22c55e" : timeLeft >= 2 ? "#f59e0b" : "#ef4444";

  const bg = screenGreen
    ? "linear-gradient(160deg, #021a0a 0%, #0a4a18 50%, #021a0a 100%)"
    : isRevealPhase
    ? "linear-gradient(160deg, #021a0a 0%, #063510 50%, #021a0a 100%)"
    : "linear-gradient(160deg, #030820 0%, #0a1a5c 45%, #030820 100%)";

  return (
    <div style={{ width: "100vw", height: "100vh", background: "#000", display: "flex", alignItems: "center", justifyContent: "center" }}>
    <div style={{ width: 480, height: "100vh", maxHeight: 920, background: bg, transition: "background 0.4s ease", overflow: "hidden", display: "flex", flexDirection: "column", position: "relative", boxShadow: "0 0 80px rgba(0,0,0,0.8)" }}>

      {/* ── Start screen — hidden in autostart/record mode ────────────────── */}
      {!started && !autostart && (
        <div
          onClick={handleStart}
          style={{ position: "absolute", inset: 0, zIndex: 20, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", cursor: "pointer", gap: 24, padding: "0 120px" }}
        >
          <img src={LOGO} alt="" style={{ width: 72, height: 72, objectFit: "contain" }} />
          <p style={{ color: "rgba(255,255,255,0.45)", fontSize: 14, letterSpacing: "0.2em", textTransform: "uppercase" }}>
            {show?.title ?? "Quiz"}
          </p>
          {show?.hook && (
            <p style={{ color: "#fff", fontSize: 32, fontWeight: 900, textAlign: "center", lineHeight: 1.25, maxWidth: 800 }}>
              {show.hook}
            </p>
          )}
          <div style={{ marginTop: 12, padding: "16px 52px", borderRadius: 50, background: show ? "linear-gradient(135deg, #3b82f6, #6366f1)" : "rgba(255,255,255,0.1)", color: "#fff", fontWeight: 900, fontSize: 18, letterSpacing: "0.06em", boxShadow: show ? "0 4px 32px rgba(99,102,241,0.5)" : "none" }}>
            {show ? "▶  Start" : "Loading…"}
          </div>
        </div>
      )}

      {/* ── Question / Reveal phase ────────────────────────────────────────── */}
      {started && isQuestionPhase && currentQ && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "48px 52px 20px" }}>

          {/* Show title */}
          {show?.title && (
            <div style={{ textAlign: "center", marginBottom: 14, flexShrink: 0 }}>
              <span style={{ fontSize: 13, fontWeight: 800, color: "rgba(255,255,255,0.5)", letterSpacing: "0.18em", textTransform: "uppercase" }}>
                {show.title}
              </span>
            </div>
          )}

          {/* Top bar: logo + Q counter */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, flexShrink: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <img src={LOGO} alt="" style={{ width: 36, height: 36, objectFit: "contain" }} />
              <span style={{ color: "#fff", fontSize: 16, fontWeight: 900, letterSpacing: "0.02em" }}>OpenSchools</span>
            </div>
            <span style={{ fontSize: 13, fontWeight: 800, color: "rgba(255,255,255,0.4)", letterSpacing: "0.12em", textTransform: "uppercase" }}>
              Q{qIndex + 1} / {show?.questions.length ?? 5}
            </span>
          </div>

          {/* Hook banner */}
          {show?.hook && (
            <div style={{ background: "rgba(99,102,241,0.18)", border: "1px solid rgba(99,102,241,0.4)", borderRadius: 14, padding: "10px 20px", marginBottom: 16, flexShrink: 0 }}>
              <p style={{ color: "#fff", fontSize: 15, fontWeight: 800, textAlign: "center", lineHeight: 1.3, margin: 0 }}>
                {show.hook}
              </p>
            </div>
          )}

          {/* Image */}
          {currentQ.image_url && (
            <div style={{ borderRadius: 20, overflow: "hidden", flexShrink: 0, height: 200, background: "rgba(0,0,0,0.3)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20 }}>
              <img src={currentQ.image_url} alt="" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
            </div>
          )}

          {/* Question */}
          <div style={{
            background: isRevealPhase
              ? "linear-gradient(135deg, rgba(2,26,10,0.9), rgba(10,80,28,0.6))"
              : "linear-gradient(135deg, rgba(10,25,80,0.9), rgba(20,52,160,0.6))",
            border: isRevealPhase ? "1px solid rgba(34,197,94,0.45)" : "1px solid rgba(99,130,255,0.45)",
            borderRadius: 20, padding: "20px 24px",
            flexShrink: 0, marginBottom: 24,
            transition: "background 0.4s ease, border-color 0.4s ease",
            boxShadow: isRevealPhase ? "0 0 40px rgba(34,197,94,0.15)" : "0 0 40px rgba(59,130,246,0.15)",
          }}>
            <p style={{ color: "#fff", fontSize: 20, fontWeight: 900, lineHeight: 1.35, textAlign: "center" }}>
              {currentQ.question_text}
            </p>
          </div>

          {/* Options — always visible, pop when timer starts */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, flexShrink: 0 }}>
            {currentQ.options.map((opt, i) => {
              const isCorrect = i === currentQ.correct_index;
              const glow = isRevealPhase && isCorrect && correctGlow;
              return (
                <div
                  key={i}
                  style={{
                    borderRadius: 14, padding: "14px 16px",
                    display: "flex", alignItems: "center", gap: 14,
                    background: glow ? "rgba(34,197,94,0.22)" : "rgba(96,165,250,0.18)",
                    border: glow ? "1.5px solid #22c55e" : "1.5px solid rgba(96,165,250,0.6)",
                    boxShadow: glow ? "0 0 36px rgba(34,197,94,0.4)" : "none",
                    transition: "background 0.3s, border-color 0.3s, box-shadow 0.3s",
                    animation: timerStarted && !isRevealPhase ? `optionPop 0.7s cubic-bezier(0.34,1.56,0.64,1) ${i * 400}ms both` : undefined,
                  }}
                >
                  <span style={{ width: 32, height: 32, borderRadius: 9, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 900, color: "#fff", background: glow ? "#22c55e" : "rgba(96,165,250,0.55)", boxShadow: glow ? "0 0 12px rgba(34,197,94,0.6)" : undefined }}>
                    {OPTION_LABELS[i]}
                  </span>
                  <span style={{ fontSize: 15, fontWeight: 700, color: glow ? "#86efac" : "rgba(255,255,255,0.9)", lineHeight: 1.25 }}>
                    {opt}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Timer */}
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", marginTop: 24, flexShrink: 0 }}>
            {isRevealPhase ? (
              <div style={{ display: "flex", alignItems: "center", gap: 12, background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.4)", borderRadius: 50, padding: "12px 32px" }}>
                <span style={{ color: "#4ade80", fontSize: 20, fontWeight: 900 }}>✓</span>
                <span style={{ color: "#86efac", fontSize: 20, fontWeight: 800 }}>{currentQ.options[currentQ.correct_index]}</span>
              </div>
            ) : (
              <div style={{ position: "relative", width: 90, height: 90 }}>
                <svg width="90" height="90" style={{ transform: "rotate(-90deg)" }}>
                  <circle cx="45" cy="45" r={radius} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="5" />
                  <circle cx="45" cy="45" r={radius} fill="none" stroke={timerColor} strokeWidth="5" strokeLinecap="round"
                    strokeDasharray={circ} strokeDashoffset={0}
                    style={timerStarted
                      ? { animation: "timerDrain 3s linear forwards", transition: "stroke 0.3s ease" }
                      : {}}
                  />
                </svg>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <span style={{ color: timerColor, fontSize: 30, fontWeight: 900, lineHeight: 1 }}>{timeLeft}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}



      <style>{`
        @keyframes optionPop {
          0%   { transform: scale(1); }
          45%  { transform: scale(1.08); }
          100% { transform: scale(1); }
        }
        @keyframes timerDrain {
          from { stroke-dashoffset: 0; }
          to   { stroke-dashoffset: ${circ.toFixed(2)}; }
        }
      `}</style>
    </div>
    </div>
  );
}
