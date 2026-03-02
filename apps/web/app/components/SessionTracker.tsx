"use client";

import { useEffect, useRef, useState } from "react";

const API            = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const HEARTBEAT_MS   = 30_000;        // tick every 30 seconds
const IDLE_TIMEOUT   = 30 * 60_000;  // end session after 30 min of no input

// ─── Helpers ──────────────────────────────────────────────────────────────────

function readUserId(): number | null {
  try {
    const raw = localStorage.getItem("openschools_user");
    return raw ? (JSON.parse(raw) as { id?: number }).id ?? null : null;
  } catch { return null; }
}

function postBeacon(url: string, body: object) {
  const data = JSON.stringify(body);
  if (typeof navigator !== "undefined" && navigator.sendBeacon) {
    navigator.sendBeacon(url, new Blob([data], { type: "application/json" }));
  } else {
    fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: data }).catch(() => {});
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Drop this component anywhere in the component tree.
 * Pass `userId` as a prop if the parent already has it (practice page);
 * otherwise it will read from localStorage + listen for the `usersync` event.
 *
 * Rules:
 *  - Sends a heartbeat (+30 s to session) every 30 s while the user is active.
 *  - "Active" = at least one mouse/keyboard/scroll/click event in the last 30 min.
 *  - Ends the session when the tab is hidden or when idle > 30 min.
 *  - Starts a new session when the tab becomes visible again.
 *  - Uses navigator.sendBeacon for the final "end" call so it fires reliably
 *    even on page unload.
 */
export default function SessionTracker({ userId: propUserId }: { userId?: number | null }) {
  const [userId, setUserId] = useState<number | null>(propUserId ?? null);

  const sessionIdRef    = useRef<number | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const startingRef     = useRef(false);
  const intervalRef     = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Keep userId in sync ─────────────────────────────────────────────────
  useEffect(() => {
    if (propUserId) { setUserId(propUserId); return; }
    // Try localStorage first (available immediately on mount)
    const id = readUserId();
    if (id) { setUserId(id); return; }
    // Fallback: wait for the auth-sync event
    function onSync(e: Event) {
      const d = (e as CustomEvent<{ id?: number } | null>).detail;
      if (d?.id) setUserId(d.id);
    }
    window.addEventListener("usersync", onSync);
    return () => window.removeEventListener("usersync", onSync);
  }, [propUserId]);

  // ── Session lifecycle ───────────────────────────────────────────────────
  useEffect(() => {
    if (!userId) return;

    async function startSession() {
      if (startingRef.current || sessionIdRef.current) return;
      startingRef.current = true;
      try {
        const res = await fetch(`${API}/practice/sessions/start`, {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify({ user_id: userId }),
        });
        const { session_id } = (await res.json()) as { session_id: number };
        sessionIdRef.current = session_id;
      } catch { /* ignore — non-critical */ }
      finally { startingRef.current = false; }
    }

    function endSession() {
      const id = sessionIdRef.current;
      if (!id) return;
      sessionIdRef.current = null;
      postBeacon(`${API}/practice/sessions/${id}/end`, { user_id: userId, seconds: 0 });
    }

    async function heartbeat() {
      const id = sessionIdRef.current;
      if (!id) return;
      try {
        await fetch(`${API}/practice/sessions/${id}/heartbeat`, {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify({ user_id: userId, seconds: 30 }),
        });
      } catch { /* ignore */ }
    }

    // Track any user input as "activity"
    function onActivity() { lastActivityRef.current = Date.now(); }
    window.addEventListener("mousemove", onActivity, { passive: true });
    window.addEventListener("keydown",   onActivity, { passive: true });
    window.addEventListener("click",     onActivity, { passive: true });
    window.addEventListener("scroll",    onActivity, { passive: true });

    // Start the first session
    void startSession();

    // Tick every 30 seconds
    intervalRef.current = setInterval(async () => {
      // Never count time while the tab is not visible — the visibilitychange
      // handler already ended the session; don't restart it behind the scenes.
      if (document.hidden) return;

      const idleMs = Date.now() - lastActivityRef.current;

      if (idleMs >= IDLE_TIMEOUT) {
        // Idle too long — close the session; it will re-open on next activity
        if (sessionIdRef.current) endSession();
        return;
      }

      if (!sessionIdRef.current) {
        // Session was closed (idle) and user just became active again
        await startSession();
        return;
      }

      // Active session — credit 30 seconds
      await heartbeat();
    }, HEARTBEAT_MS);

    // Pause when the tab is hidden; resume when it's visible again
    function onVisibilityChange() {
      if (document.hidden) {
        endSession();
      } else {
        lastActivityRef.current = Date.now();
        void startSession();
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.removeEventListener("mousemove", onActivity);
      window.removeEventListener("keydown",   onActivity);
      window.removeEventListener("click",     onActivity);
      window.removeEventListener("scroll",    onActivity);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (intervalRef.current) clearInterval(intervalRef.current);
      endSession(); // best-effort on unmount
    };
  }, [userId]);

  return null;
}
