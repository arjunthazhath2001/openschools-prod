"use client";

import { Play } from "lucide-react";

const LANGS = [
  { label: "Tamil",     native: "தமிழ்"  },
  { label: "Malayalam", native: "മലയാളം" },
  { label: "Hindi",     native: "हिन्दी" },
  { label: "English",   native: "English" },
];

export default function VideoPanel({ questionNumber }: { questionNumber: number }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <p className="text-[10px] uppercase tracking-[0.15em] font-semibold text-[var(--muted)]">
          Watch Explanations for
        </p>
        <span className="text-[10px] text-blue-400 font-medium">#{questionNumber}</span>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {LANGS.map((lang) => (
          <button
            key={lang.label}
            className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-[var(--card-border)] hover:border-blue-500 hover:bg-blue-500 transition-smooth cursor-pointer group text-left"
          >
            <Play
              size={9}
              className="text-[var(--muted)] group-hover:text-white transition-smooth shrink-0 fill-current"
            />
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-[var(--foreground)] group-hover:text-white transition-smooth truncate">
                {lang.native}
              </p>
              <p className="text-[9px] text-[var(--muted)] group-hover:text-white/70 transition-smooth truncate">{lang.label}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
