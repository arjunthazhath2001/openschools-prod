"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { io, type Socket } from "socket.io-client";
import { useRef } from "react";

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
type BuzzWinner = { contestantId: number; side: "LEFT" | "RIGHT"; name: string; delta_ms: number; questionId: number };
type SecondChance = { questionId: number; contestantId: number; name: string; side: "LEFT" | "RIGHT" };

const OPTION_LABELS = ["A", "B", "C", "D"];

// Synthesizes short sound effects using the Web Audio API (no audio files needed).
// Each sound type uses oscillator + gain node with an exponential fade-out envelope.
//   buzz    — low sawtooth sweep (dramatic "bzz" sound when someone buzzes in)
//   correct — ascending C-major arpeggio (joyful confirmation)
//   wrong   — two descending sawtooth notes (harsh buzzer)
//   reveal  — short rising sine sweep (attention-grabbing "ding")
// The AudioContext is closed after 2 s to release OS audio handles.
function playSound(type: "buzz" | "correct" | "wrong" | "reveal") {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const t = ctx.currentTime;

    if (type === "buzz") {
      // Sawtooth wave sweeping 220Hz→60Hz over 300ms — harsh descending tone
      const osc = ctx.createOscillator(); const g = ctx.createGain();
      osc.connect(g); g.connect(ctx.destination);
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, t); osc.frequency.exponentialRampToValueAtTime(60, t + 0.3);
      g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.start(t); osc.stop(t + 0.3);
    }

    if (type === "correct") {
      // Four-note rising arpeggio (C5 E5 G5 C6), each note 120ms apart
      [523, 659, 784, 1047].forEach((freq, i) => {
        const osc = ctx.createOscillator(); const g = ctx.createGain();
        osc.connect(g); g.connect(ctx.destination);
        osc.type = "sine"; osc.frequency.value = freq;
        const s = t + i * 0.12;
        g.gain.setValueAtTime(0.35, s); g.gain.exponentialRampToValueAtTime(0.001, s + 0.4);
        osc.start(s); osc.stop(s + 0.4);
      });
    }

    if (type === "wrong") {
      // Two descending sawtooth notes (380Hz then 300Hz), staggered by 220ms
      [380, 300].forEach((freq, i) => {
        const osc = ctx.createOscillator(); const g = ctx.createGain();
        osc.connect(g); g.connect(ctx.destination);
        osc.type = "sawtooth";
        const s = t + i * 0.22;
        osc.frequency.setValueAtTime(freq, s); osc.frequency.exponentialRampToValueAtTime(freq * 0.5, s + 0.2);
        g.gain.setValueAtTime(0.3, s); g.gain.exponentialRampToValueAtTime(0.001, s + 0.22);
        osc.start(s); osc.stop(s + 0.22);
      });
    }

    if (type === "reveal") {
      // Quick rising sine sweep 300Hz→1400Hz in 180ms — bright attention sound
      const osc = ctx.createOscillator(); const g = ctx.createGain();
      osc.connect(g); g.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(300, t); osc.frequency.exponentialRampToValueAtTime(1400, t + 0.18);
      g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.start(t); osc.stop(t + 0.22);
    }

    setTimeout(() => ctx.close(), 2000);
  } catch { /* audio blocked — browser requires a user gesture first */ }
}

const GENRE_LABEL: Record<string, string> = {
  CURRENT_AFFAIRS: "Current Affairs", SCIENCE: "Science", HISTORY: "History",
  SPORTS: "Sports", GEOGRAPHY: "Geography", GENERAL_KNOWLEDGE: "General Knowledge",
  TECHNOLOGY: "Technology", ENTERTAINMENT: "Entertainment", LITERATURE: "Literature",
  MATHEMATICS: "Mathematics",
};

// StreamWidget — the 390px-wide "phone frame" overlay designed to be captured
// by OBS as a browser source during a live quiz show.
//
// Keyboard shortcuts (host controls this window):
//   Space        — dismiss the cover splash and activate the current question
//                  (also emits cover_reveal over WebSocket so other tabs sync)
//   ArrowRight   — advance to the next question (activates if PENDING)
//   ArrowLeft    — go back to the previous question
//   A            — reveal/unreveal the correct answer for the current question
//
// colorMode state machine:
//   "none"    → default blue theme (question is live, no buzz yet)
//   "buzzed"  → orange (someone buzzed, waiting for host to mark correct/wrong)
//   "correct" → green (buzz was correct, or manual reveal)
//   "wrong"   → red (buzz was wrong, briefly flashes then returns to "none" via
//               wrongTimerRef or transitions to second_chance_active)
//
// Audio:
//   • bgMusicRef        — looping timer countdown track (/15sec-timer.mp3)
//   • questionSongRef   — ambient question loop (/question-song.mp3), stops when timer hits 0
//   • buzzrAudioRef     — buzz sound (/buzzr.mp3), plays on buzz_winner event
//   • wrongAudioRef     — wrong answer SFX (/wrong-answer.mp3)
//   • playRightAnswer() — uses AudioContext gainNode (volume=0) to avoid OBS audio bleed
//
// Audio is unlocked on first click (browser policy). The audioUnlockedRef guard
// ensures the unlock play/pause trick runs only once.
export default function StreamWidget() {
  return null; // DISABLED — Live Quiz Show Module
  // eslint-disable-next-line no-unreachable
  const { showId } = useParams<{ showId: string }>();
  const socketRef = useRef<Socket | null>(null); // shared across all socket event handlers

  const [contestants, setContestants]   = useState<Contestant[]>([]);
  const [questions, setQuestions]       = useState<QuizQuestion[]>([]);
  const [displayId, setDisplayId]       = useState<number | null>(null); // which question is shown on screen
  const [buzzWinner, setBuzzWinner]     = useState<BuzzWinner | null>(null);  // first buzzer
  const [secondChance, setSecondChance] = useState<SecondChance | null>(null); // second buzzer gets a second chance after wrong answer
  const [revealedIndex, setRevealedIndex] = useState<number | null>(null); // correct option index (shown green after reveal)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null); // option the host clicked to mark correct/wrong
  const [showEnded, setShowEnded]       = useState(false);
  const [imageExpanded, setImageExpanded] = useState(false); // tap-to-zoom image overlay
  const [coverVisible, setCoverVisible] = useState(true);  // cover splash hides content until host is ready
  // "none" = default blue, "correct" = green, "wrong" = red, "buzzed" = orange
  const [colorMode, setColorMode]       = useState<"none" | "correct" | "wrong" | "buzzed">("none");
  // wrongTimerRef: auto-clears the "wrong" color flash after 1.5 s on second_chance_active
  const wrongTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Countdown timer: 15 seconds per question
  const TIMER_SECONDS = 15;
  const [timeLeft, setTimeLeft]         = useState<number | null>(null); // null = timer not running
  const countdownRef    = useRef<ReturnType<typeof setInterval> | null>(null);

  // Audio refs — all Audio objects are kept in refs (not state) so React
  // re-renders never cause them to be garbage-collected mid-play.
  const bgMusicRef      = useRef<HTMLAudioElement | null>(null); // countdown loop
  const questionSongRef = useRef<HTMLAudioElement | null>(null); // ambient question loop
  const wrongAudioRef   = useRef<HTMLAudioElement | null>(null); // wrong-answer SFX
  const buzzrAudioRef   = useRef<HTMLAudioElement | null>(null); // buzzer SFX

  // audioUnlockedRef: browsers require a user gesture before play() is allowed.
  // Once unlocked via a click, all subsequent play() calls work without a gesture.
  const audioUnlockedRef = useRef(false);

  // dataReadyRef/dataReady: a small green dot appears in the corner once the
  // REST fetch completes, signalling to the host that the cover can be dismissed.
  // The ref is used inside the spacebar handler (avoids a stale closure).
  const dataReadyRef    = useRef(false);
  const [dataReady, setDataReady] = useState(false);

  // Satisfies the browser's "user gesture required to play audio" policy.
  // The trick: start a silent (volume=0) audio element on the first click anywhere
  // on the widget, then immediately pause it.  This primes the AudioContext so all
  // subsequent play() calls succeed without needing another gesture.
  // Called via onClick on the root container div.
  function unlockAudio() {
    if (audioUnlockedRef.current) return; // only needs to run once
    audioUnlockedRef.current = true;
    if (!bgMusicRef.current) {
      bgMusicRef.current = new Audio("/15sec-timer.mp3");
      bgMusicRef.current.volume = 0; // silent — just primes the audio context
    }
    bgMusicRef.current.play().then(() => {
      bgMusicRef.current!.pause();
      bgMusicRef.current!.currentTime = 0;
    }).catch(() => {});
  }

  function startBgMusic(caller?: string) {
    console.log(`[startBgMusic] called from: ${caller ?? "unknown"} — resetting currentTime and playing`);
    if (!bgMusicRef.current) {
      bgMusicRef.current = new Audio("/15sec-timer.mp3");
      bgMusicRef.current.volume = 0;
    }
    bgMusicRef.current.currentTime = 2;
    bgMusicRef.current.play().catch(() => {});

    if (!questionSongRef.current) {
      questionSongRef.current = new Audio("/question-song.mp3");
      questionSongRef.current.volume = 0;
    }
    questionSongRef.current.currentTime = 0;
    questionSongRef.current.play().catch(() => {});
  }

  function stopQuestionSong() {
    if (questionSongRef.current) {
      questionSongRef.current.pause();
      questionSongRef.current.currentTime = 0;
    }
  }

  function stopBgMusic() {
    if (bgMusicRef.current) {
      bgMusicRef.current.pause();
      bgMusicRef.current.currentTime = 0;
    }
    stopQuestionSong();
  }

  // Stops the buzzr.mp3 sound effect and releases the Audio object.
  // Setting .src = "" disconnects the media resource, which forces the browser
  // to abort any pending play() even if the promise hasn't resolved yet.
  // Nulling the ref ensures the next buzz_winner event creates a fresh Audio
  // object rather than trying to reuse a detached one.
  function stopBuzzr(caller?: string) {
    if (process.env.NODE_ENV === "development") {
      console.log(`[stopBuzzr] called from: ${caller ?? "unknown"} — buzzrAudioRef.current is ${buzzrAudioRef.current ? `Audio(paused=${buzzrAudioRef.current.paused}, currentTime=${buzzrAudioRef.current.currentTime.toFixed(2)})` : "null"}`);
    }
    if (buzzrAudioRef.current) {
      buzzrAudioRef.current.pause();
      buzzrAudioRef.current.src = "";  // disconnect media resource — aborts pending play()
      buzzrAudioRef.current = null;    // next buzz_winner creates a fresh Audio object
    } else if (process.env.NODE_ENV === "development") {
      console.warn("[stopBuzzr] buzzrAudioRef.current was already null — buzzer may still be playing from a detached Audio object");
    }
  }

  // Stop question song when countdown hits 0 (timer audio plays to natural end)
  useEffect(() => { if (timeLeft === 0) stopQuestionSong(); }, [timeLeft]);

  function startTimer(caller?: string) {
    console.log(`[startTimer] called from: ${caller ?? "unknown"} — resetting countdown + music`);
    if (countdownRef.current) { clearInterval(countdownRef.current); countdownRef.current = null; }
    setTimeLeft(TIMER_SECONDS);
    startBgMusic(caller);
    countdownRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(countdownRef.current!);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  function stopTimer() {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    stopBgMusic();
    setTimeLeft(null);
  }

  function playWrongAnswer() {
    stopTimer();
    stopBuzzr("playWrongAnswer");
    if (!wrongAudioRef.current) {
      wrongAudioRef.current = new Audio("/wrong-answer.mp3");
      wrongAudioRef.current.volume = 0;
    }
    wrongAudioRef.current.currentTime = 0;
    wrongAudioRef.current.play().catch(() => {});
  }

  function playRightAnswer() {
    stopTimer();
    stopQuestionSong();
    stopBuzzr("playRightAnswer");
    const audio = new Audio("/right-ans.mp3");
    const ctx = new AudioContext();
    const src = ctx.createMediaElementSource(audio);
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(gain);
    gain.connect(ctx.destination);
    audio.play().catch(() => {});
  }

  // ─── Ref mirrors for stale-closure avoidance ───────────────────────────────
  //
  // Socket.IO event handlers are registered once inside a useEffect and capture
  // state values at registration time.  If we relied on the captured state
  // variables directly, handlers would always see the initial (stale) values.
  //
  // Pattern: keep a ref that shadows each piece of state, updated via a tiny
  // useEffect on every change.  Handlers read from the ref, not the state variable,
  // so they always see the current value without needing to re-register.
  const displayIdRef    = useRef<number | null>(null);
  const questionsRef    = useRef<QuizQuestion[]>([]);
  const selectedIndexRef  = useRef<number | null>(null);
  const buzzWinnerRef   = useRef<BuzzWinner | null>(null);
  const secondChanceRef = useRef<SecondChance | null>(null);
  // markInFlightRef: prevents a double-click from firing two concurrent /mark or
  // /second-chance requests while the first fetch hasn't finished yet.
  const markInFlightRef = useRef(false);
  useEffect(() => { displayIdRef.current    = displayId;    }, [displayId]);
  useEffect(() => { questionsRef.current    = questions;    }, [questions]);
  useEffect(() => { selectedIndexRef.current = selectedIndex; }, [selectedIndex]);
  useEffect(() => { buzzWinnerRef.current   = buzzWinner;   }, [buzzWinner]);
  useEffect(() => { secondChanceRef.current = secondChance; }, [secondChance]);

  useEffect(() => {
    fetch(`${API}/quiz/shows/${showId}`)
      .then((r) => r.json())
      .then((show) => {
        setContestants(show.contestants ?? []);
        const qs: QuizQuestion[] = show.questions ?? [];
        setQuestions(qs);
        if (show.status === "FINISHED") { setShowEnded(true); return; }
        const active = qs.find((q) => q.status === "ACTIVE" || q.status === "BUZZED");
        const revealed = !active && [...qs].reverse().find((q) => q.status === "REVEALED");
        if (active) { setDisplayId(active.id); /* do NOT start timer — cover may still be visible; spacebar or question_active event starts it */ }
        else if (revealed) {
          // Only restore revealed visuals if cover is already gone (mid-show refresh).
          // If cover is still visible, show neutral so the first press isn't pre-greened.
          setDisplayId(revealed.id);
        } else if (qs.length > 0) {
          setDisplayId(qs[0].id);
        }
        dataReadyRef.current = true;
        setDataReady(true);
      });
  }, [showId]);

  useEffect(() => {
    const socket = io(API, { transports: ["websocket"] });
    socketRef.current = socket;
    socket.on("connect", () => socket.emit("join_show", { showId: Number(showId) }));

    // Host panel spacebar emits cover_reveal — stream widget must respond too
    // (Fires on OTHER stream widget tabs watching the same show; this tab dismisses via handleSpace)
    socket.on("cover_reveal", () => {
      console.log("[cover_reveal] received from server — dismissing cover");
      audioUnlockedRef.current = true;
      setCoverVisible(false);
    });

    socket.on("question_active", ({ question: q }: { question: QuizQuestion }) => {
      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
      setColorMode("none");
      setQuestions((prev) => {
        const existing = prev.find((p) => p.id === q.id);
        const merged = existing ? { ...existing, ...q, status: "ACTIVE" } : { ...q, status: "ACTIVE" };
        return prev.map((p) =>
          p.id === q.id ? merged :
          (p.status === "ACTIVE" || p.status === "BUZZED") ? { ...p, status: "PENDING" } : p
        );
      });
      setDisplayId(q.id);
      setBuzzWinner(null);
      setSecondChance(null);
      setRevealedIndex(null);
      setSelectedIndex(null);
      setImageExpanded(false);
      // Skip startTimer if this tab's spacebar already started the timer for this same question.
      // displayIdRef still holds the pre-setDisplayId value here (state update is async).
      const alreadyRunning = displayIdRef.current === q.id && countdownRef.current !== null;
      if (alreadyRunning) {
        console.log(`[socket:question_active] qId=${q.id} — timer already running on this tab, skipping restart`);
      } else {
        startTimer("socket:question_active");
      }
    });

    socket.on("buzz_winner", (data: BuzzWinner) => {
      stopTimer();
      stopQuestionSong();
      if (!buzzrAudioRef.current) { buzzrAudioRef.current = new Audio("/buzzr.mp3"); buzzrAudioRef.current.volume = 0; }
      buzzrAudioRef.current.currentTime = 0;
      console.log(`[buzz_winner] starting buzzr.mp3 — contestantId=${data.contestantId}`);
      buzzrAudioRef.current.play().then(() => {
        console.log("[buzz_winner] buzzr.mp3 play() resolved — audio is playing");
      }).catch((err) => {
        console.error("[buzz_winner] buzzr.mp3 play() rejected:", err);
      });
      setBuzzWinner(data);
      setColorMode("buzzed");
      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
    });

    socket.on("second_chance_active", (data: SecondChance) => {
      console.log(`[second_chance_active] received — contestantId=${data.contestantId} name=${data.name} side=${data.side} questionId=${data.questionId}`);
      // First attempt was wrong — transition to second chance state after a brief wrong flash
      setBuzzWinner(null);
      setSecondChance(data);
      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = setTimeout(() => {
        setColorMode("none");
        setSelectedIndex(null);
      }, 1500);
    });

    socket.on("question_revealed", ({ questionId, correct_index, reason }: { questionId: number; correct_index: number; reason?: string }) => {
      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
      setRevealedIndex(correct_index);
      setBuzzWinner(null);
      setSecondChance(null);
      setQuestions((prev) => prev.map((q) => q.id === questionId ? { ...q, status: "REVEALED" } : q));
      if (!reason) {
        // Manual reveal (A key) — set green and play sound
        // For "second_chance" and "auto" (correct mark), handleOptionClick already set color+sound; skip double-play
        setColorMode("correct");
        playRightAnswer();
      }
    });

    socket.on("question_unreveal", ({ questionId }: { questionId: number }) => {
      setQuestions((prev) => prev.map((q) => q.id === questionId ? { ...q, status: "ACTIVE" } : q));
      setRevealedIndex(null);
      setColorMode("none");
      setSelectedIndex(null);
      startTimer("socket:question_unreveal");
    });

    socket.on("buzz_cancelled", ({ questionId }: { questionId: number }) => {
      console.log(`[buzz_cancelled] received — questionId=${questionId}. clearing buzz winner.`);
      setBuzzWinner(null);
      setColorMode("none");
    });

    socket.on("scores_update", ({ contestants: c }: { contestants: Contestant[] }) => {
      console.log(`[scores_update] received at ${new Date().toISOString()} — scores:`, c.map((x) => `${x.name}:${x.score}`).join(", "));
      setContestants(c);
    });

    socket.on("show_ended", ({ contestants: c }: { contestants: Contestant[] }) => {
      setContestants(c);
      setShowEnded(true);
    });

    return () => {
      socket.disconnect();
      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
      stopBgMusic();
    };
  }, [showId]);

  const question = questions.find((q) => q.id === displayId) ?? null;
  const displayIdx = questions.findIndex((q) => q.id === displayId);
  const prevQ = displayIdx > 0 ? questions[displayIdx - 1] : null;
  const nextQ = displayIdx < questions.length - 1 ? questions[displayIdx + 1] : null;

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "ArrowRight" && nextQ) {
        if (nextQ.status === "PENDING") {
          fetch(`${API}/quiz/shows/${showId}/questions/${nextQ.id}/activate`, { method: "POST" });
          // timer started via question_active socket event
        } else {
          setDisplayId(nextQ.id);
          setBuzzWinner(null);
          setRevealedIndex(nextQ.status === "REVEALED" ? nextQ.correct_index : null);
          setColorMode(nextQ.status === "REVEALED" ? "correct" : "none");
          setSelectedIndex(null);
          if (nextQ.status === "ACTIVE" || nextQ.status === "BUZZED") startTimer("key:ArrowRight"); else stopTimer();
        }
      } else if (e.key === "ArrowLeft" && prevQ) {
        setDisplayId(prevQ.id);
        setBuzzWinner(null);
        setRevealedIndex(prevQ.status === "REVEALED" ? prevQ.correct_index : null);
        setColorMode(prevQ.status === "REVEALED" ? "correct" : "none");
        setSelectedIndex(null);
        if (prevQ.status === "ACTIVE" || prevQ.status === "BUZZED") startTimer("key:ArrowLeft"); else stopTimer();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [prevQ, nextQ, showId]);

  // A key → reveal answer
  useEffect(() => {
    function handleAKey(e: KeyboardEvent) {
      if (e.key === "a" || e.key === "A") {
        const q = questionsRef.current.find((q) => q.id === displayIdRef.current);
        if (!q) return;
        if (q.status === "ACTIVE" || q.status === "BUZZED") {
          fetch(`${API}/quiz/shows/${showId}/questions/${q.id}/reveal`, { method: "POST" });
        } else if (q.status === "REVEALED") {
          fetch(`${API}/quiz/shows/${showId}/questions/${q.id}/unreveal`, { method: "POST" });
        }
      }
    }
    window.addEventListener("keydown", handleAKey);
    return () => window.removeEventListener("keydown", handleAKey);
  }, [showId]);

  // Spacebar → dismiss cover + start timer (first user action unlocks audio)
  const coverVisibleRef = useRef(true);
  useEffect(() => { coverVisibleRef.current = coverVisible; }, [coverVisible]);
  useEffect(() => {
    function handleSpace(e: KeyboardEvent) {
      if (e.code === "Space" && coverVisibleRef.current && dataReadyRef.current) {
        e.preventDefault();
        console.log("[handleSpace] spacebar pressed — dismissing cover");
        coverVisibleRef.current = false; // update ref immediately — prevents double-fire if spacebar held/pressed twice
        audioUnlockedRef.current = true;
        setCoverVisible(false);
        setColorMode("none");
        setRevealedIndex(null);
        socketRef.current?.emit("cover_reveal", { showId: Number(showId) });
        // Activate the displayed question so contestants receive question_active + can buzz.
        // For PENDING: normal first-time activation.
        // For ACTIVE: re-activation resets activated_at so contestants get a fresh synced timer.
        // Both cases broadcast question_active to the room — timer starts via that socket event.
        const currentQ = questionsRef.current.find((q) => q.id === displayIdRef.current);
        if (currentQ?.status === "PENDING" || currentQ?.status === "ACTIVE" || currentQ?.status === "BUZZED") {
          startTimer("key:Space(activate)"); // start immediately on host side; contestants sync via question_active event
          fetch(`${API}/quiz/shows/${showId}/questions/${currentQ.id}/activate`, { method: "POST" });
        } else {
          startTimer("key:Space(no-active-q)");
        }
      }
    }
    window.addEventListener("keydown", handleSpace);
    return () => window.removeEventListener("keydown", handleSpace);
  }, []);

  async function handlePrev() {
    if (!prevQ) return;
    setDisplayId(prevQ.id);
    setBuzzWinner(null);
    setRevealedIndex(prevQ.status === "REVEALED" ? prevQ.correct_index : null);
    setColorMode(prevQ.status === "REVEALED" ? "correct" : "none");
    setSelectedIndex(null);
    setImageExpanded(false);
    if (prevQ.status === "ACTIVE" || prevQ.status === "BUZZED") startTimer("handlePrev"); else stopTimer();
  }

  async function handleNext() {
    if (!nextQ) return;
    if (nextQ.status === "PENDING") {
      await fetch(`${API}/quiz/shows/${showId}/questions/${nextQ.id}/activate`, { method: "POST" });
      // timer started via question_active socket event
    } else {
      setDisplayId(nextQ.id);
      setBuzzWinner(null);
      setRevealedIndex(nextQ.status === "REVEALED" ? nextQ.correct_index : null);
      setColorMode(nextQ.status === "REVEALED" ? "correct" : "none");
      setSelectedIndex(null);
      if (nextQ.status === "ACTIVE" || nextQ.status === "BUZZED") startTimer("handleNext"); else stopTimer();
    }
  }

  // Called when the host clicks an option card to mark a buzz as correct or wrong.
  //
  // Flow:
  //   1. Immediately apply visual feedback (green / red) and play the correct SFX.
  //   2. POST to /mark (primary buzz winner) or /second-chance (second attempt).
  //      The server updates the DB, adjusts scores, and emits scores_update + question_revealed
  //      to all connected clients so the stream widget and contestant screens stay in sync.
  //
  // Uses ref values (buzzWinnerRef, secondChanceRef) instead of state to avoid
  // the stale-closure problem inside event handlers.
  function handleOptionClick(i: number) {
    if (!question) return;
    if (question.status !== "ACTIVE" && question.status !== "BUZZED") return; // only clickable during live questions
    if (markInFlightRef.current) return; // prevent double-click while fetch is pending

    // Read from refs so we always have current values regardless of when this handler was bound
    const winner = buzzWinnerRef.current;
    const sc     = secondChanceRef.current;
    if (!winner && !sc) return; // clicking before anyone has buzzed does nothing

    markInFlightRef.current = true;
    const clickT0 = Date.now();
    if (process.env.NODE_ENV === "development") {
      console.log(`[handleOptionClick] option ${i} clicked at t=0`);
    }
    stopBuzzr("handleOptionClick"); // stop the buzz sound immediately when host makes a decision
    const isCorrect = i === question.correct_index;
    setSelectedIndex(i);

    // Apply instant visual + audio feedback before the network request completes
    if (isCorrect) {
      setColorMode("correct");
      playRightAnswer();
    } else {
      setColorMode("wrong");
      playWrongAnswer();
    }

    const done = () => { markInFlightRef.current = false; };

    if (winner) {
      // Primary buzz — mark the winner's answer as correct or wrong
      if (process.env.NODE_ENV === "development") {
        console.log(`[handleOptionClick] fetching /mark — questionId=${winner.questionId} isCorrect=${isCorrect}`);
      }
      fetch(`${API}/quiz/shows/${showId}/questions/${winner.questionId}/mark`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_correct: isCorrect }),
      }).then((r) => {
        if (process.env.NODE_ENV === "development") {
          console.log(`[handleOptionClick] /mark response received +${Date.now() - clickT0}ms status=${r.status}`);
        }
        done();
      }).catch((err) => {
        if (process.env.NODE_ENV === "development") console.error("[handleOptionClick] /mark failed:", err);
        done();
      });
    } else if (sc) {
      // Second chance — a different contestant gets to answer after the first was wrong
      if (process.env.NODE_ENV === "development") {
        console.log(`[handleOptionClick] fetching /second-chance — questionId=${sc.questionId} contestantId=${sc.contestantId} isCorrect=${isCorrect}`);
      }
      fetch(`${API}/quiz/shows/${showId}/questions/${sc.questionId}/second-chance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contestant_id: sc.contestantId, is_correct: isCorrect }),
      }).then(done).catch((err) => {
        if (process.env.NODE_ENV === "development") console.error("[handleOptionClick] /second-chance failed:", err);
        done();
      });
    } else {
      done();
    }
  }

  const left = contestants.find((c) => c.side === "LEFT");
  const right = contestants.find((c) => c.side === "RIGHT");
  const winner = showEnded ? contestants.reduce((a, b) => (a.score >= b.score ? a : b), contestants[0]!) : null;
  const isLive = question && (question.status === "ACTIVE" || question.status === "BUZZED");
  const canSelect = !!isLive;

  // Theme colors based on colorMode
  const isCorrect = colorMode === "correct";
  const isWrong   = colorMode === "wrong";
  const isBuzzed  = colorMode === "buzzed";
  const accent = isCorrect ? "#22c55e" : isWrong ? "#ef4444" : isBuzzed ? "#f97316" : "#3b82f6";
  const accentLight = isCorrect ? "#86efac" : isWrong ? "#fca5a5" : isBuzzed ? "#fdba74" : "#93c5fd";
  const accentBg = (a: number) =>
    isCorrect ? `rgba(34,197,94,${a})` :
    isWrong   ? `rgba(239,68,68,${a})` :
    isBuzzed  ? `rgba(249,115,22,${a})` :
    `rgba(59,130,246,${a})`;

  return (
    <>
      {/* Host-only ready indicator — lives in black area outside mobile frame, invisible to audience */}
      {coverVisible && (
        <div style={{
          position: "fixed", bottom: 24, right: 24, zIndex: 9999,
          width: 10, height: 10, borderRadius: "50%",
          background: dataReady ? "#22c55e" : "rgba(255,255,255,0.15)",
          transition: "background 0.4s ease",
          boxShadow: dataReady ? "0 0 8px #22c55e" : "none",
        }} />
      )}

      <div className="min-h-screen bg-black flex items-center justify-center">
      {/* Mobile portrait frame — 390px wide, height capped to viewport */}
      <div
        className="quiz-bg"
        data-mode={colorMode}
        onClick={unlockAudio}
        style={{ width: 390, height: "min(844px, 100vh)", overflow: "hidden", boxShadow: "0 0 80px rgba(0,0,0,0.9)", position: "relative" }}
      >
        {/* Expanded image overlay — always mounted, fades in/out */}
        {question?.image_url && (
          <div
            onClick={() => setImageExpanded(false)}
            style={{
              position: "absolute", inset: 0, zIndex: 20,
              background: "rgba(0,0,0,0.88)",
              display: "flex", alignItems: "center", justifyContent: "center",
              cursor: "pointer",
              opacity: imageExpanded ? 1 : 0,
              pointerEvents: imageExpanded ? "auto" : "none",
              transition: "opacity 0.3s ease",
            }}
          >
            <img
              src={question.image_url}
              alt=""
              style={{
                width: "90%",
                maxHeight: "65%",
                objectFit: "contain",
                borderRadius: 16,
                transform: imageExpanded ? "scale(1)" : "scale(0.9)",
                transition: "transform 0.3s cubic-bezier(0.34,1.56,0.64,1)",
              }}
            />
          </div>
        )}

        {/* Cover splash — slides up on spacebar */}
        <div
          style={{
            position: "absolute", inset: 0, zIndex: 40,
            transform: coverVisible ? "translateY(0)" : "translateY(-100%)",
            transition: "transform 0.75s cubic-bezier(0.4, 0, 0.2, 1)",
            pointerEvents: coverVisible ? "auto" : "none",
          }}
        >
          <img
            src="https://res.cloudinary.com/dnque9ctb/image/upload/v1773274675/reel-background_ioofo0.png"
            alt=""
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </div>

        {/* All content */}
        <div className="flex flex-col" style={{ height: "100%" }}>

        {/* Logo + genre — horizontal */}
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

          {showEnded && winner && (
            <div className="flex-1 flex flex-col items-center justify-center gap-4">
              <div className="text-5xl">🏆</div>
              <p className="text-white text-2xl font-black">{winner.name} Wins!</p>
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
              {/* Q number + LIVE badge */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="text-xs" style={{ color: `${accentLight}99` }}>Q{question.order_index + 1}</span>
                {isLive && (
                  <span
                    className="text-xs font-bold px-2 py-0.5 rounded-full uppercase tracking-widest"
                    style={{ background: accentBg(0.2), color: accentLight, border: `1px solid ${accentBg(0.4)}` }}
                  >
                    LIVE
                  </span>
                )}
              </div>

              {/* Image — tap to expand */}
              {question.image_url && (
                <div
                  className="rounded-2xl overflow-hidden flex-shrink-0 cursor-pointer"
                  style={{ height: 150, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center" }}
                  onClick={() => setImageExpanded(true)}
                >
                  <img src={question.image_url} alt="" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
                </div>
              )}

              {/* Question text */}
              <div
                className="rounded-2xl p-4 flex-shrink-0"
                style={{
                  background: isCorrect
                    ? "linear-gradient(135deg, rgba(2,26,10,0.9) 0%, rgba(10,92,30,0.5) 100%)"
                    : isWrong
                    ? "linear-gradient(135deg, rgba(26,2,2,0.9) 0%, rgba(127,29,29,0.5) 100%)"
                    : isBuzzed
                    ? "linear-gradient(135deg, rgba(26,12,2,0.9) 0%, rgba(124,51,0,0.5) 100%)"
                    : "linear-gradient(135deg, rgba(7,21,53,0.9) 0%, rgba(12,36,112,0.5) 100%)",
                  border: `1px solid ${accentBg(0.3)}`,
                }}
              >
                <p className="text-white text-base font-bold leading-snug text-center">
                  {question.question_text}
                </p>
              </div>

              {/* Options */}
              <div className="grid grid-cols-2 gap-2 flex-shrink-0">
                {question.options.map((opt, i) => {
                  const optSelected = selectedIndex === i;
                  const isRevealedCorrect = revealedIndex === i;
                  const isChosen = colorMode !== "none" && selectedIndex !== null;
                  const optDim = isChosen && !optSelected && !isRevealedCorrect;
                  return (
                    <div
                      key={i}
                      onClick={() => canSelect && handleOptionClick(i)}
                      className={`option-card${canSelect ? " can-click" : ""} rounded-xl p-3 flex items-start gap-2`}
                      style={{
                        background: isRevealedCorrect
                          ? "rgba(34,197,94,0.2)"
                          : optSelected && colorMode === "correct"
                          ? "rgba(34,197,94,0.2)"
                          : optSelected && colorMode === "wrong"
                          ? "rgba(239,68,68,0.2)"
                          : optDim
                          ? "rgba(255,255,255,0.03)"
                          : "rgba(255,255,255,0.08)",
                        border: isRevealedCorrect
                          ? "1px solid #22c55e"
                          : optSelected && colorMode === "correct"
                          ? "1px solid #22c55e"
                          : optSelected && colorMode === "wrong"
                          ? "1px solid rgba(239,68,68,0.6)"
                          : optDim
                          ? "1px solid rgba(255,255,255,0.04)"
                          : `1px solid ${accentBg(0.2)}`,
                        cursor: canSelect ? "pointer" : "default",
                        boxShadow: isRevealedCorrect
                          ? "0 0 24px rgba(34,197,94,0.3)"
                          : optSelected && colorMode === "correct"
                          ? "0 0 24px rgba(34,197,94,0.3)"
                          : optSelected && colorMode === "wrong"
                          ? "0 0 20px rgba(239,68,68,0.3)"
                          : undefined,
                      }}
                    >
                      <span
                        className="text-xs font-black w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5"
                        style={{
                          background: isRevealedCorrect ? "#22c55e"
                            : optSelected && colorMode === "correct" ? "#22c55e"
                            : optSelected && colorMode === "wrong" ? "#ef4444"
                            : optDim ? "rgba(255,255,255,0.06)"
                            : accent,
                          color: "white",
                        }}
                      >
                        {OPTION_LABELS[i]}
                      </span>
                      <span className={`text-sm leading-snug font-medium ${
                        isRevealedCorrect ? "text-green-200"
                        : optDim ? "text-zinc-600"
                        : optSelected && colorMode === "wrong" ? "text-red-200"
                        : optSelected && colorMode === "correct" ? "text-green-200"
                        : "text-zinc-200"
                      }`}>
                        {opt}
                      </span>
                    </div>
                  );
                })}
              </div>


              {/* Contestant scores */}
              <div className="flex items-stretch gap-3 mt-auto pb-1 flex-shrink-0">
                {(["LEFT", "RIGHT"] as const).map((side, idx) => {
                  const c = side === "LEFT" ? left : right;
                  const isBuzzSide = buzzWinner?.side === side;
                  const isSCside = secondChance?.side === side;
                  return (
                    <React.Fragment key={side}>
                      <div
                        className="flex-1 rounded-2xl p-3 flex flex-col items-center transition-all duration-500"
                        style={{
                          background: isBuzzSide ? "rgba(249,115,22,0.2)" : isSCside ? "rgba(168,85,247,0.2)" : "rgba(255,255,255,0.07)",
                          border: isBuzzSide ? "1px solid rgba(249,115,22,0.6)" : isSCside ? "1px solid rgba(168,85,247,0.6)" : `1px solid ${accentBg(0.15)}`,
                        }}
                      >
                        {isBuzzSide && <div className="w-2 h-2 rounded-full mb-1 animate-pulse" style={{ background: "#f97316" }} />}
                        {isSCside && <div className="font-bold mb-1 animate-pulse" style={{ color: "#a855f7", fontSize: 8, letterSpacing: "0.1em" }}>2ND CHANCE</div>}
                        <p className="text-zinc-400 text-xs mb-0.5 truncate max-w-full">{c?.name ?? "—"}</p>
                        <p className="text-white text-3xl font-black">{c?.score ?? 0}</p>
                      </div>
                      {idx === 0 && (
                        <div className="flex flex-col items-center justify-center px-1">
                          <span
                            className="font-black text-xl tracking-widest uppercase"
                            style={{
                              color: "#ffffff",
                              textShadow: `0 0 16px rgba(255,255,255,0.6), 0 0 40px ${accentBg(0.6)}`,
                              letterSpacing: "0.15em",
                            }}
                          >
                            VS
                          </span>
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          )}
        </div>


        {/* Navigation dock */}
        {questions.length > 0 && !showEnded && (
          <div className="px-5 pb-5 pt-2 flex-shrink-0">
            <div
              className="rounded-2xl flex items-center justify-between px-3 py-3"
              style={{ background: "rgba(0,0,0,0.4)", border: `1px solid ${accentBg(0.15)}` }}
            >
              <button
                onClick={handlePrev}
                disabled={!prevQ}
                className="nav-btn rounded-xl flex items-center justify-center disabled:opacity-30"
                style={{
                  width: 56, height: 46,
                  background: prevQ ? accentBg(0.25) : "rgba(255,255,255,0.04)",
                  border: prevQ ? `1px solid ${accentBg(0.5)}` : "1px solid rgba(255,255,255,0.06)",
                }}
              >
                <span className="text-white font-black text-2xl leading-none">‹</span>
              </button>

              {/* Circular countdown timer */}
              {(() => {
                const radius = 22;
                const circ = 2 * Math.PI * radius;
                const progress = timeLeft !== null ? timeLeft / TIMER_SECONDS : 0;
                const offset = circ * (1 - progress);
                const timerColor = timeLeft === null ? accentBg(0.4)
                  : timeLeft > 5 ? "#22c55e"
                  : timeLeft > 2 ? "#f59e0b"
                  : "#ef4444";
                return (
                  <div style={{ position: "relative", width: 56, height: 56, flexShrink: 0 }}>
                    <svg width="56" height="56" style={{ transform: "rotate(-90deg)" }}>
                      {/* Track */}
                      <circle cx="28" cy="28" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3.5" />
                      {/* Progress arc */}
                      <circle
                        cx="28" cy="28" r={radius} fill="none"
                        stroke={timerColor}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeDasharray={circ}
                        strokeDashoffset={offset}
                        style={{ transition: timeLeft === TIMER_SECONDS ? "stroke 0.3s ease" : "stroke-dashoffset 0.9s linear, stroke 0.3s ease" }}
                      />
                    </svg>
                    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <span style={{
                        color: timeLeft !== null ? timerColor : "rgba(255,255,255,0.3)",
                        fontSize: timeLeft !== null ? 18 : 13,
                        fontWeight: 900,
                        lineHeight: 1,
                        transition: "color 0.3s ease",
                      }}>
                        {timeLeft !== null ? timeLeft : "—"}
                      </span>
                    </div>
                  </div>
                );
              })()}

              <button
                onClick={handleNext}
                disabled={!nextQ}
                className="nav-btn rounded-xl flex items-center justify-center disabled:opacity-30"
                style={{
                  width: 56, height: 46,
                  background: nextQ ? accentBg(0.25) : "rgba(255,255,255,0.04)",
                  border: nextQ ? `1px solid ${accentBg(0.5)}` : "1px solid rgba(255,255,255,0.06)",
                }}
              >
                <span className="text-white font-black text-2xl leading-none">›</span>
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
