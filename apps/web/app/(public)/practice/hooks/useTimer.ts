"use client";

import { useState, useEffect, useCallback, useRef } from "react";

export function useTimer(durationSeconds: number) {
  const [remaining, setRemaining]   = useState(durationSeconds);
  const [isRunning, setIsRunning]   = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clear = useCallback(() => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
  }, []);

  const reset = useCallback((newDuration?: number) => {
    clear();
    setRemaining(newDuration ?? durationSeconds);
    setIsFinished(false);
    setIsRunning(false);
  }, [durationSeconds, clear]);

  const start  = useCallback(() => { if (!isFinished && remaining > 0) setIsRunning(true); }, [isFinished, remaining]);
  const stop   = useCallback(() => { clear(); setIsRunning(false); }, [clear]);
  const toggle = useCallback(() => { if (isRunning) stop(); else start(); }, [isRunning, start, stop]);

  useEffect(() => { reset(durationSeconds); return clear; }, [durationSeconds, reset, clear]);

  useEffect(() => {
    if (!isRunning || isFinished) return;
    intervalRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) { setIsRunning(false); setIsFinished(true); return 0; }
        return prev - 1;
      });
    }, 1000);
    return clear;
  }, [isRunning, isFinished, clear]);

  const progress = durationSeconds > 0 ? remaining / durationSeconds : 0;
  return { remaining, progress, isRunning, isFinished, start, stop, toggle, reset };
}
