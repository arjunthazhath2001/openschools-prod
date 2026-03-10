"use client";

import { Play, Tv2 } from "lucide-react";

const LANGS = [
  { label: "Tamil",     native: "தமிழ்",   color: "#f97316" },
  { label: "Malayalam", native: "മലയാളം",  color: "#a855f7" },
  { label: "Hindi",     native: "हिन्दी",  color: "#3b82f6" },
  { label: "English",   native: "English",  color: "#10b981" },
];

export default function VideoPanel({ questionNumber }: { questionNumber: number }) {
  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ border: "1px solid rgba(99,102,241,0.35)", background: "rgba(99,102,241,0.06)" }}
    >
      {/* Header */}
      <div
        className="px-4 py-3 flex items-center gap-2.5"
        style={{
          background: "linear-gradient(135deg, rgba(99,102,241,0.18) 0%, rgba(139,92,246,0.12) 100%)",
          borderBottom: "1px solid rgba(99,102,241,0.2)",
        }}
      >
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: "rgba(99,102,241,0.25)", border: "1px solid rgba(99,102,241,0.4)" }}
        >
          <Tv2 size={13} className="text-indigo-400" />
        </div>
        <div className="min-w-0">
          <p className="text-[12px] font-semibold text-[var(--foreground)]">Watch Explanations</p>
          <p className="text-[10px] text-indigo-400 font-medium">Question #{questionNumber}</p>
        </div>
        <span
          className="ml-auto text-[9px] font-bold px-2 py-0.5 rounded-full shrink-0 animate-pulse"
          style={{ background: "rgba(99,102,241,0.25)", border: "1px solid rgba(99,102,241,0.4)", color: "#818cf8" }}
        >
          NEW
        </span>
      </div>

      {/* Language buttons */}
      <div className="p-3 grid grid-cols-2 gap-2">
        {LANGS.map((lang) => (
          <button
            key={lang.label}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer group text-left transition-all duration-200 hover:scale-[1.02]"
            style={{
              background: "var(--card-bg)",
              border: "1px solid var(--card-border)",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = lang.color;
              (e.currentTarget as HTMLButtonElement).style.background = `${lang.color}18`;
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--card-border)";
              (e.currentTarget as HTMLButtonElement).style.background = "var(--card-bg)";
            }}
          >
            <div
              className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-all duration-200"
              style={{ background: `${lang.color}22`, border: `1px solid ${lang.color}55` }}
            >
              <Play size={8} style={{ color: lang.color }} className="fill-current" />
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-[var(--foreground)] truncate">{lang.native}</p>
              <p className="text-[9px] text-[var(--muted)] truncate">{lang.label}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
