"use client";

import { Play, Pause, RotateCcw } from "lucide-react";
import { useState, useRef, useEffect } from "react";

type Props = {
  remaining:     number;
  progress:      number;
  isRunning:     boolean;
  isFinished:    boolean;
  totalSeconds:  number;
  onToggle:      () => void;
  onReset:       () => void;
};

export default function Timer({ remaining, progress, isRunning, isFinished, totalSeconds, onToggle, onReset }: Props) {
  const [countdown, setCountdown] = useState<number | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastBeepRef  = useRef<number | null>(null);

  const playTone = (freq: number, duration = 120, type: OscillatorType = "sine") => {
    try {
      const actx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const o = actx.createOscillator(); const g = actx.createGain();
      o.type = type; o.frequency.value = freq;
      o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(0.0001, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.12, actx.currentTime + 0.01);
      o.start();
      setTimeout(() => { g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.02); o.stop(actx.currentTime + 0.03); actx.close(); }, duration);
    } catch { /* ignore */ }
  };

  const playStart = () => playTone(880, 120, "sawtooth");
  const playPause = () => playTone(220, 120, "sine");
  const playBeep  = () => playTone(1200, 80, "square");

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const display = `${minutes}:${seconds.toString().padStart(2, "0")}`;
  const totalMinutes = Math.ceil(totalSeconds / 60);

  const notStarted = !isRunning && progress === 1 && !isFinished;

  useEffect(() => {
    if (!isRunning) return;
    if (remaining > 5 || remaining <= 0) { lastBeepRef.current = null; return; }
    if (lastBeepRef.current !== remaining) { playBeep(); lastBeepRef.current = remaining; }
  }, [remaining, isRunning]);

  useEffect(() => () => { if (countdownRef.current) clearInterval(countdownRef.current); }, []);

  function startWithCountdown() {
    if (countdownRef.current) return;
    setCountdown(3); playBeep();
    countdownRef.current = setInterval(() => {
      setCountdown((c) => {
        if (!c) return null;
        if (c <= 1) {
          if (countdownRef.current) { clearInterval(countdownRef.current); countdownRef.current = null; }
          setCountdown(null); playStart(); onToggle(); return null;
        }
        playBeep(); return c - 1;
      });
    }, 1000);
  }

  const size = 36; const strokeWidth = 3;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);

  if (notStarted) {
    return (
      <button
        onClick={() => remaining === totalSeconds ? startWithCountdown() : (playStart(), onToggle())}
        className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 text-white text-sm font-semibold transition-smooth cursor-pointer hover:from-indigo-600 hover:to-cyan-600 hover:shadow-lg hover:shadow-indigo-500/25"
      >
        {countdown ? (
          <span className="text-lg font-bold tabular-nums">{countdown}</span>
        ) : (
          <><Play size={13} className="ml-0.5" /><span>Solve in {totalMinutes} min</span></>
        )}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => {
          if (!isRunning && remaining === totalSeconds) startWithCountdown();
          else { if (isRunning) playPause(); else playStart(); onToggle(); }
        }}
        className="flex items-center justify-center w-8 h-8 rounded-lg glass transition-smooth cursor-pointer hover:bg-[var(--card-hover)]"
        title={isRunning ? "Pause" : "Resume"}
      >
        {isRunning ? <Pause size={14} className="text-indigo-400" /> : <Play size={14} className="text-indigo-400 ml-0.5" />}
      </button>

      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size/2} cy={size/2} r={radius} stroke="var(--card-border)" strokeWidth={strokeWidth} fill="none" />
          <circle
            cx={size/2} cy={size/2} r={radius}
            stroke={isFinished ? "#EF4444" : "url(#timerGrad)"}
            strokeWidth={strokeWidth} fill="none" strokeLinecap="round"
            strokeDasharray={circumference} strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 1s linear" }}
          />
          <defs>
            <linearGradient id="timerGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%"   stopColor="#6366F1" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          {countdown ? (
            <span className="text-sm font-bold tabular-nums text-[var(--foreground)]">{countdown}</span>
          ) : (
            <span className={`text-[10px] font-semibold tabular-nums ${isFinished ? "text-red-400" : "text-[var(--foreground)]"}`}>{display}</span>
          )}
        </div>
      </div>

      {(isFinished || (!isRunning && progress < 1)) && (
        <button onClick={onReset} className="flex items-center justify-center w-7 h-7 rounded-lg hover:bg-[var(--card-hover)] transition-smooth cursor-pointer" title="Reset">
          <RotateCcw size={13} className="text-[var(--muted)]" />
        </button>
      )}
    </div>
  );
}
