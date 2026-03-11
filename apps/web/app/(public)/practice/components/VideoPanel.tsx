"use client";

import { Play } from "lucide-react";
import { motion } from "framer-motion";

const YT_LOGO = "https://res.cloudinary.com/dnque9ctb/image/upload/v1773171467/YouTube_full-color_icon__2017.svg_daffmc.webp";

const LANGS = [
  { label: "Tamil",     native: "தமிழ்",   color: "#f97316" },
  { label: "Malayalam", native: "മലയാളം",  color: "#a855f7" },
  { label: "Hindi",     native: "हिन्दी",  color: "#3b82f6" },
  { label: "English",   native: "English",  color: "#10b981" },
];

export default function VideoPanel({ questionNumber }: { questionNumber: number }) {
  return (
    <div
      className="rounded-[17px] p-px"
      style={{
        background: "linear-gradient(to bottom left, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.12) 28%, rgba(255,255,255,0.03) 55%, transparent 80%)",
        boxShadow: "0 2px 12px rgba(0,0,0,0.08), 0 0 0 0.5px rgba(0,0,0,0.06)",
      }}
    >
    <div
      className="rounded-2xl overflow-hidden"
      style={{
        background: "linear-gradient(135deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.02) 40%, transparent 65%), var(--card-solid)",
      }}
    >
      {/* Header */}
      <div
        className="px-4 py-3 flex items-center gap-2.5"
        style={{
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          background: "linear-gradient(180deg, rgba(255,255,255,0.05) 0%, transparent 100%)",
        }}
      >
        <img src={YT_LOGO} alt="YouTube" className="w-7 h-7 object-contain shrink-0" />
        <div className="min-w-0">
          <p className="text-[12px] font-semibold text-[var(--foreground)]">Watch Explanations</p>
          <p className="text-[10px] text-blue-400 font-medium">Question #{questionNumber}</p>
        </div>
        <span
          className="ml-auto text-[9px] font-bold px-2 py-0.5 rounded-full shrink-0 animate-pulse"
          style={{ background: "rgba(59,130,246,0.15)", border: "1px solid rgba(59,130,246,0.35)", color: "#3b82f6" }}
        >
          NEW
        </span>
      </div>

      {/* Language buttons */}
      <div className="p-3 grid grid-cols-2 gap-2">
        {LANGS.map((lang) => (
          <motion.button
            key={lang.label}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer text-left"
            style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
            whileHover={{
              scale: 1.04,
              borderColor: lang.color,
              backgroundColor: `${lang.color}18`,
              transition: { duration: 0.25, ease: "easeOut" },
            }}
            whileTap={{ scale: 0.97 }}
          >
            <div
              className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: `${lang.color}22`, border: `1px solid ${lang.color}55` }}
            >
              <Play size={8} style={{ color: lang.color }} className="fill-current" />
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-[var(--foreground)] truncate">{lang.native}</p>
              <p className="text-[9px] text-[var(--muted)] truncate">{lang.label}</p>
            </div>
          </motion.button>
        ))}
      </div>
    </div>
    </div>
  );
}
