"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

type Props = {
  active:   "question" | "answer";
  onChange: (tab: "question" | "answer") => void;
};

export default function TogglePill({ active, onChange }: Props) {
  const [hint, setHint] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setHint(false), 4000);
    return () => clearTimeout(t);
  }, []);

  return (
    <div
      className="relative inline-block rounded-2xl"
      style={hint ? { padding: "1.5px", overflow: "hidden" } : {}}
    >
      {hint && (
        <motion.div
          className="absolute"
          style={{
            width: "200%",
            height: "200%",
            top: "-50%",
            left: "-50%",
            background: "conic-gradient(from 0deg, transparent 0%, rgba(255,255,255,0.55) 20%, transparent 40%)",
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
        />
      )}
      <div className="relative inline-flex rounded-2xl p-1 glass">
        <motion.div
          className="absolute top-1 bottom-1 rounded-xl"
          style={{
            background: "#3B82F6",
            width: "calc(50% - 4px)",
            border: "1px solid rgba(255,255,255,0.25)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.3), 0 2px 8px rgba(59,130,246,0.4)",
          }}
          animate={{ x: active === "question" ? 0 : "calc(100% + 4px)" }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
        />
        <button
          onClick={() => onChange("question")}
          className={`relative z-10 px-6 py-2 rounded-xl text-sm font-medium transition-smooth cursor-pointer ${active === "question" ? "text-white" : "text-[var(--muted)]"}`}
        >
          Question
        </button>
        <button
          onClick={() => onChange("answer")}
          className={`relative z-10 px-6 py-2 rounded-xl text-sm font-medium transition-smooth cursor-pointer ${active === "answer" ? "text-white" : "text-[var(--muted)]"}`}
        >
          Answer
        </button>
      </div>
    </div>
  );
}
