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
    const t = setTimeout(() => setHint(false), 3500);
    return () => clearTimeout(t);
  }, []);

  return (
    <motion.div
      className="relative inline-flex rounded-2xl p-1 glass"
      animate={hint ? { boxShadow: ["0 0 0 0 rgba(59,130,246,0)", "0 0 0 6px rgba(59,130,246,0.4)", "0 0 0 0 rgba(59,130,246,0)"] } : { boxShadow: "0 0 0 0 rgba(59,130,246,0)" }}
      transition={hint ? { duration: 1.0, repeat: Infinity, repeatDelay: 0.4 } : { duration: 0.3 }}
    >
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
    </motion.div>
  );
}
