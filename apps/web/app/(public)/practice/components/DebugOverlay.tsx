"use client";

import { useEffect, useRef, useState } from "react";

// On-screen debug panel — only mounts when ?debug=1 is in the URL.
// Exposes window.__debugLog(msg) so any component can write to it.
// Remove this file and its usage once the issue is diagnosed.

declare global {
  interface Window { __debugLog?: (msg: string) => void; }
}

export default function DebugOverlay() {
  const [active, setActive] = useState(false);
  const [lines, setLines] = useState<string[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.location.search.includes("debug=1")) return;
    setActive(true);

    window.__debugLog = (msg: string) => {
      const ts = performance.now().toFixed(0);
      setLines((prev) => [...prev.slice(-60), `[${ts}ms] ${msg}`]);
    };

    return () => { delete window.__debugLog; };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [lines]);

  if (!active) return null;

  return (
    <div
      style={{
        position: "fixed", bottom: 80, left: 8, right: 8, zIndex: 9999,
        background: "rgba(0,0,0,0.85)", border: "1px solid #444",
        borderRadius: 8, maxHeight: 220, overflow: "hidden",
        display: "flex", flexDirection: "column",
      }}
    >
      <div style={{ padding: "4px 8px", borderBottom: "1px solid #444", display: "flex", justifyContent: "space-between" }}>
        <span style={{ color: "#0f0", fontSize: 11, fontFamily: "monospace" }}>DEBUG</span>
        <button onClick={() => setLines([])} style={{ color: "#888", fontSize: 11, background: "none", border: "none", cursor: "pointer" }}>clear</button>
      </div>
      <div style={{ overflowY: "auto", flex: 1, padding: "4px 8px" }}>
        {lines.length === 0 && (
          <p style={{ color: "#666", fontSize: 11, fontFamily: "monospace", margin: 0 }}>No logs yet. Try scrolling a table.</p>
        )}
        {lines.map((l, i) => (
          <p key={i} style={{ color: "#cfc", fontSize: 10, fontFamily: "monospace", margin: "1px 0", whiteSpace: "pre-wrap", wordBreak: "break-all" }}>{l}</p>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
