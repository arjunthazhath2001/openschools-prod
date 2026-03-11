"use client";

import { Play } from "lucide-react";
import {
  GlowingStarsBackgroundCard,
  GlowingStarsDescription,
  GlowingStarsTitle,
} from "@/components/ui/glowing-stars";

const YT_LOGO = "https://res.cloudinary.com/dnque9ctb/image/upload/v1773171467/YouTube_full-color_icon__2017.svg_daffmc.webp";

const LANGS = [
  { label: "Tamil",     native: "தமிழ்",   color: "#f97316" },
  { label: "Malayalam", native: "മലയാളം",  color: "#a855f7" },
  { label: "Hindi",     native: "हिन्दी",  color: "#3b82f6" },
  { label: "English",   native: "English",  color: "#10b981" },
];

export default function VideoPanel({ questionNumber }: { questionNumber: number }) {
  return (
    <GlowingStarsBackgroundCard className="rounded-2xl max-h-none h-auto w-full max-w-none p-0 overflow-hidden">
      {/* Header inside the card */}
      <div className="px-4 pt-4 pb-3 flex items-center gap-2.5" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
        <img src={YT_LOGO} alt="YouTube" className="w-7 h-7 object-contain shrink-0" />
        <div className="min-w-0">
          <GlowingStarsTitle className="text-[12px] font-semibold">Watch Explanations</GlowingStarsTitle>
          <GlowingStarsDescription className="text-[10px] text-blue-400 font-medium max-w-none">
            Question #{questionNumber}
          </GlowingStarsDescription>
        </div>
        <span
          className="ml-auto text-[9px] font-bold px-2 py-0.5 rounded-full shrink-0 animate-pulse"
          style={{ background: "rgba(59,130,246,0.25)", border: "1px solid rgba(59,130,246,0.4)", color: "#60a5fa" }}
        >
          NEW
        </span>
      </div>

      {/* Language buttons */}
      <div className="p-3 grid grid-cols-2 gap-2">
        {LANGS.map((lang) => (
          <button
            key={lang.label}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer text-left transition-all duration-200 hover:scale-[1.02]"
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = lang.color;
              (e.currentTarget as HTMLButtonElement).style.background = `${lang.color}22`;
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.1)";
              (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.06)";
            }}
          >
            <div
              className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: `${lang.color}22`, border: `1px solid ${lang.color}55` }}
            >
              <Play size={8} style={{ color: lang.color }} className="fill-current" />
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-white truncate">{lang.native}</p>
              <p className="text-[9px] text-white/50 truncate">{lang.label}</p>
            </div>
          </button>
        ))}
      </div>
    </GlowingStarsBackgroundCard>
  );
}
