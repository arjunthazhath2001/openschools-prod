"use client";

import { useUser } from "@clerk/nextjs";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DottedGlowBackground } from "@/components/ui/dotted-glow-background";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

// ─── Quick-nav cards ──────────────────────────────────────────────────────────
// Icons: Microsoft Fluent Emoji 3D (open-source, github.com/microsoft/fluentui-emoji)
// These are photorealistic 3D renders — deliberately different from the flat
// icon-in-a-rounded-square pattern that every generic SaaS dashboard uses.

const CDN = "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets";

const CARDS = [
  {
    href:        "/dashboard/leaderboard",
    emoji:       `${CDN}/Trophy/3D/trophy_3d.png`,
    label:       "Leaderboard",
    description: "See how you rank against other students.",
    glow:        "rgba(251,191,36,0.12)",
    border:      "rgba(251,191,36,0.20)",
  },
  {
    href:        "/dashboard/contests",
    emoji:       `${CDN}/Crossed%20swords/3D/crossed_swords_3d.png`,
    label:       "Contests",
    description: "Compete in timed practice contests.",
    glow:        "rgba(167,139,250,0.12)",
    border:      "rgba(167,139,250,0.20)",
  },
  {
    href:        "/dashboard/subscriptions",
    emoji:       `${CDN}/Gem%20stone/3D/gem_stone_3d.png`,
    label:       "Subscriptions",
    description: "Manage your plan and billing.",
    glow:        "rgba(52,211,153,0.12)",
    border:      "rgba(52,211,153,0.20)",
  },
  {
    href:        "/practice",
    emoji:       `${CDN}/Open%20book/3D/open_book_3d.png`,
    label:       "Practice",
    description: "Browse and answer questions by topic.",
    glow:        "rgba(96,165,250,0.12)",
    border:      "rgba(96,165,250,0.20)",
  },
];

// ─── Spirit Animal Data ───────────────────────────────────────────────────────

const ANIMALS = [
  { unicode: "1F988", name: "Shark",     emoji: "🦈", cardBg: "#051828", symbol: "Bold and relentless — cuts through any obstacle." },
  { unicode: "1F98A", name: "Fox",       emoji: "🦊", cardBg: "#3d1500", symbol: "Sharp instincts and creative problem-solving." },
  { unicode: "1F989", name: "Owl",       emoji: "🦉", cardBg: "#2a1800", symbol: "Wisdom and deep curiosity — a natural scholar." },
  { unicode: "1F43A", name: "Wolf",      emoji: "🐺", cardBg: "#0f172a", symbol: "Strategic and pack-oriented — thrives in teams." },
  { unicode: "1F985", name: "Eagle",     emoji: "🦅", cardBg: "#2d1800", symbol: "Vision and precision — never misses the big picture." },
  { unicode: "1F42C", name: "Dolphin",   emoji: "🐬", cardBg: "#053045", symbol: "Intelligence meets playfulness — always learning." },
  { unicode: "1F981", name: "Lion",      emoji: "🦁", cardBg: "#3d2200", symbol: "Courage and leadership — born to lead." },
  { unicode: "1F419", name: "Octopus",   emoji: "🐙", cardBg: "#2d073b", symbol: "Multi-minded genius — adapts to any challenge." },
  { unicode: "1F427", name: "Penguin",   emoji: "🐧", cardBg: "#0a1426", symbol: "Resilient under pressure — thrives in cold conditions." },
  { unicode: "1F98B", name: "Butterfly", emoji: "🦋", cardBg: "#1a0840", symbol: "Transformation through perseverance." },
  { unicode: "1F99D", name: "Raccoon",   emoji: "🦝", cardBg: "#141414", symbol: "Resourceful and clever — always finds a way." },
  { unicode: "1F9A6", name: "Otter",     emoji: "🦦", cardBg: "#2d1a08", symbol: "Joyful persistence — makes hard things look easy." },
  { unicode: "1F994", name: "Hedgehog",  emoji: "🦔", cardBg: "#1e1008", symbol: "Quiet strength — small but impossible to ignore." },
  { unicode: "1F998", name: "Kangaroo",  emoji: "🦘", cardBg: "#3d2200", symbol: "Takes great leaps — carries goals forward." },
  { unicode: "1F9A9", name: "Flamingo",  emoji: "🦩", cardBg: "#3b0b28", symbol: "Stands out — confidence shown in full display." },
  { unicode: "1F99A", name: "Peacock",   emoji: "🦚", cardBg: "#073828", symbol: "Excellence presented with grace." },
  { unicode: "1F99C", name: "Parrot",    emoji: "🦜", cardBg: "#0b3808", symbol: "Quick learner — masters any language or skill." },
  { unicode: "1F992", name: "Giraffe",   emoji: "🦒", cardBg: "#382200", symbol: "Sees further than others — a long-range thinker." },
  { unicode: "1F418", name: "Elephant",  emoji: "🐘", cardBg: "#1a1a30", symbol: "Long memory — never forgets a lesson learned." },
  { unicode: "1F422", name: "Turtle",    emoji: "🐢", cardBg: "#0a2e10", symbol: "Slow is smooth, smooth is fast — consistency wins." },
  { unicode: "1F40A", name: "Crocodile", emoji: "🐊", cardBg: "#172e08", symbol: "Patient and explosive — strikes at the right moment." },
  { unicode: "1F9A5", name: "Sloth",     emoji: "🦥", cardBg: "#261808", symbol: "Masters the art of doing more with less." },
  { unicode: "1F993", name: "Zebra",     emoji: "🦓", cardBg: "#101010", symbol: "Uniquely patterned — stands apart from the herd." },
  { unicode: "1F9A2", name: "Swan",      emoji: "🦢", cardBg: "#0a1a30", symbol: "Elegant under pressure — grace through hard work." },
  { unicode: "1F98F", name: "Rhino",     emoji: "🦏", cardBg: "#181818", symbol: "Unstoppable momentum — charges through barriers." },
  { unicode: "1F99B", name: "Hippo",     emoji: "🦛", cardBg: "#281a38", symbol: "Powerful beneath the surface — deceptively capable." },
  { unicode: "1F406", name: "Leopard",   emoji: "🐆", cardBg: "#2d1c00", symbol: "Speed, agility, and precision in every move." },
  { unicode: "1F99E", name: "Lobster",   emoji: "🦞", cardBg: "#380800", symbol: "Never stops growing — sheds the old, embraces the new." },
  { unicode: "1F980", name: "Crab",      emoji: "🦀", cardBg: "#380800", symbol: "Finds unconventional paths to success." },
  { unicode: "1F40B", name: "Whale",     emoji: "🐋", cardBg: "#040e1e", symbol: "Deep thinker — dives into the unknown fearlessly." },
  { unicode: "1F9A8", name: "Skunk",     emoji: "🦨", cardBg: "#0c0c0c", symbol: "Unforgettable — leaves a lasting impression." },
  { unicode: "1F9A1", name: "Badger",    emoji: "🦡", cardBg: "#181810", symbol: "Tenacious digger — gets to the root of every problem." },
  { unicode: "1F999", name: "Llama",     emoji: "🦙", cardBg: "#261800", symbol: "Calm under chaos — carries the load without complaint." },
  { unicode: "1F438", name: "Frog",      emoji: "🐸", cardBg: "#0a2810", symbol: "Adaptable — equally at home anywhere." },
  { unicode: "1F98E", name: "Lizard",    emoji: "🦎", cardBg: "#0a1c08", symbol: "Cold-blooded strategist — thrives in any environment." },
  { unicode: "1F991", name: "Squid",     emoji: "🦑", cardBg: "#1a0838", symbol: "Master of misdirection — clouds the field when needed." },
  { unicode: "1F9AB", name: "Beaver",    emoji: "🦫", cardBg: "#2a1200", symbol: "Builder by nature — turns vision into structure." },
  { unicode: "1F9AD", name: "Seal",      emoji: "🦭", cardBg: "#0a1c2c", symbol: "Fluid and focused — glides through complexity." },
  { unicode: "1F98C", name: "Deer",      emoji: "🦌", cardBg: "#2d1000", symbol: "Graceful and alert — always aware of surroundings." },
  { unicode: "1F9AC", name: "Bison",     emoji: "🦬", cardBg: "#1a0e00", symbol: "Endures the storm — strength through perseverance." },
] as const;

const ADJECTIVES = [
  "Cosmic",   "Silent",   "Ancient",  "Fierce",   "Noble",
  "Swift",    "Mystic",   "Bold",     "Clever",   "Dark",
  "Bright",   "Stormy",   "Arctic",   "Golden",   "Iron",
  "Shadow",   "Thunder",  "Crystal",  "Lunar",    "Solar",
  "Neon",     "Electric", "Phantom",  "Wandering","Vigilant",
  "Radiant",  "Frozen",   "Burning",  "Midnight", "Sapphire",
  "Emerald",  "Crimson",  "Obsidian", "Stellar",  "Atomic",
  "Quantum",  "Digital",  "Primal",   "Sacred",   "Vivid",
] as const;

function getSpiritAnimal(userId: number) {
  // Modulo always produces a valid index — non-null assertion is safe
  const animal    = ANIMALS[userId % ANIMALS.length]!;
  const adjective = ADJECTIVES[Math.floor(userId / ANIMALS.length) % ADJECTIVES.length]!;
  return { animal, adjective, title: `${adjective} ${animal.name}` };
}

function openmoji(unicode: string) {
  return `https://openmoji.org/data/color/svg/${unicode}.svg`;
}

// ─── Types ────────────────────────────────────────────────────────────────────

type UserStats = {
  total_seconds:             number;
  total_questions_attempted: number;
  contests_won:              number;
  contests_attended:         number;
  nationwide_rank:           number | null;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTime(seconds: number): string {
  if (seconds < 60) return "0m";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

// ─── Canvas share card ────────────────────────────────────────────────────────

async function generateShareCard(
  name:        string,
  spiritTitle: string,
  animalEmoji: string,
  stats:       UserStats,
): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width  = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // Background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0,    "#040810");
  bg.addColorStop(0.45, "#07112b");
  bg.addColorStop(1,    "#040810");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Dot grid
  ctx.fillStyle = "rgba(255,255,255,0.025)";
  for (let x = 40; x < W; x += 60) {
    for (let y = 40; y < H; y += 60) {
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Top accent line
  const topGrad = ctx.createLinearGradient(0, 0, W, 0);
  topGrad.addColorStop(0,   "transparent");
  topGrad.addColorStop(0.5, "#3B82F6");
  topGrad.addColorStop(1,   "transparent");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, W, 3);

  // Logo
  ctx.fillStyle = "#3B82F6";
  ctx.font      = "bold 38px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("⚡ OpenSchools", W / 2, 90);

  // Glow ring
  ctx.shadowColor = "#3B82F6";
  ctx.shadowBlur  = 60;
  ctx.strokeStyle = "rgba(59,130,246,0.4)";
  ctx.lineWidth   = 3;
  ctx.beginPath();
  ctx.arc(W / 2, 320, 150, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Animal emoji
  ctx.font         = "160px 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif";
  ctx.textAlign    = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(animalEmoji, W / 2, 320);
  ctx.textBaseline = "alphabetic";

  // Name
  ctx.fillStyle = "#ffffff";
  ctx.font      = "bold 64px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(name, W / 2, 560);

  // Spirit title
  ctx.fillStyle = "#60a5fa";
  ctx.font      = "bold 40px system-ui, sans-serif";
  ctx.fillText(spiritTitle, W / 2, 630);

  // Divider
  const div = ctx.createLinearGradient(160, 0, W - 160, 0);
  div.addColorStop(0,   "transparent");
  div.addColorStop(0.5, "rgba(255,255,255,0.15)");
  div.addColorStop(1,   "transparent");
  ctx.fillStyle = div;
  ctx.fillRect(160, 690, W - 320, 1);

  // Stats
  function drawStat(cx: number, cy: number, value: string, label: string) {
    ctx.fillStyle    = "#ffffff";
    ctx.font         = "bold 76px system-ui, sans-serif";
    ctx.textAlign    = "center";
    ctx.fillText(value, cx, cy);
    ctx.fillStyle = "#64748b";
    ctx.font      = "bold 26px system-ui, sans-serif";
    ctx.fillText(label, cx, cy + 50);
  }

  const statY = 850;
  drawStat(W * 0.2, statY, formatTime(stats.total_seconds),                    "HOURS");
  drawStat(W * 0.5, statY, String(stats.total_questions_attempted),            "QUESTIONS");
  drawStat(W * 0.8, statY, `${stats.contests_won}/${stats.contests_attended}`, "CONTESTS");

  ctx.fillStyle = "rgba(255,255,255,0.06)";
  ctx.fillRect(W * 0.35, 780, 1, 160);
  ctx.fillRect(W * 0.65, 780, 1, 160);

  // Rank
  if (stats.nationwide_rank) {
    ctx.fillStyle = "#fbbf24";
    ctx.font      = "bold 38px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`★  Rank #${stats.nationwide_rank} Nationwide`, W / 2, 1060);
  }

  // Footer
  const botGrad = ctx.createLinearGradient(0, 0, W, 0);
  botGrad.addColorStop(0,   "transparent");
  botGrad.addColorStop(0.5, "#3B82F6");
  botGrad.addColorStop(1,   "transparent");
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, H - 3, W, 3);

  ctx.fillStyle = "#3B82F6";
  ctx.font      = "bold 36px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("openschools.space", W / 2, H - 60);

  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.font      = "28px system-ui, sans-serif";
  ctx.fillText("Practice smarter. Rise higher.", W / 2, H - 110);

  return new Promise<Blob>((resolve) => {
    canvas.toBlob((blob) => resolve(blob!), "image/png");
  });
}

// ─── Profile Card (portrait Pokemon card) ────────────────────────────────────

function ProfileCard({
  name,
  dbUserId,
  storedAnimal,
  storedAdjective,
  stats,
  statsLoading,
  clerkImageUrl,
}: {
  name:             string;
  dbUserId:         number | null;
  storedAnimal:     string | null;
  storedAdjective:  string | null;
  stats:            UserStats | null;
  statsLoading:     boolean;
  clerkImageUrl:    string | null;
}) {
  const [sharingWA, setSharingWA] = useState(false);
  const [sharingIG, setSharingIG] = useState(false);
  // Prefer backend-assigned spirit; fall back to computing from userId for existing sessions
  const spirit = (() => {
    const animalName = storedAnimal ?? null;
    const adjective  = storedAdjective ?? null;
    if (animalName && adjective) {
      const animal = ANIMALS.find((a) => a.name === animalName);
      if (animal) return { animal, adjective, title: `${adjective} ${animal.name}` };
    }
    return dbUserId ? getSpiritAnimal(dbUserId) : null;
  })();
  const hp = stats ? Math.min(999, Math.floor(stats.total_seconds / 3600)) : 0;

  async function handleShareTo(setSharingFn: (b: boolean) => void, platform: "whatsapp" | "instagram") {
    if (!stats || !spirit) return;
    setSharingFn(true);
    try {
      const blob = await generateShareCard(name, spirit.title, spirit.animal.emoji, stats);
      const file = new File([blob], "openschools-card.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        // Mobile: native share sheet — user picks WhatsApp / Instagram
        await navigator.share({ files: [file], title: "My OpenSchools profile" });
      } else {
        // Desktop: download image then open the platform
        const url = URL.createObjectURL(blob);
        const a   = document.createElement("a");
        a.href     = url;
        a.download = "openschools-card.png";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        window.open(
          platform === "whatsapp" ? "https://web.whatsapp.com" : "https://www.instagram.com",
          "_blank",
        );
      }
    } catch { /* user cancelled */ }
    finally { setSharingFn(false); }
  }

  return (
    <div
      className="relative overflow-hidden w-[320px] rounded-[24px]"
      style={{ aspectRatio: "17/21", background: "#2563EB" }}
    >
      <DottedGlowBackground
        color="rgba(255,255,255,0.75)"
        glowColor="rgba(255,255,255,0.95)"
        gap={14}
        radius={1.5}
        opacity={0.6}
        speedScale={0.7}
      />
      <div className="relative z-10 flex flex-col h-full px-4 pt-4 pb-4">
      {/* HP + type row */}
      <div className="flex items-center justify-between mb-3">
        <span
          className="text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-widest"
          style={{ background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.35)", color: "white" }}
        >
          Student
        </span>
        <p className="text-[10px] font-semibold" style={{ color: "rgba(255,255,255,0.9)" }}>
          HP&nbsp;<span className="text-sm font-bold text-white tabular-nums">{statsLoading ? "…" : hp}</span>
        </p>
      </div>

      {/* Profile photo (Clerk/Google) with spirit animal badge */}
      <div className="flex justify-center mb-2">
        <div className="relative">
          {clerkImageUrl ? (
            <img
              src={clerkImageUrl}
              alt={name}
              width={88}
              height={88}
              referrerPolicy="no-referrer"
              className="rounded-full object-cover"
              style={{ width: 88, height: 88 }}
            />
          ) : spirit ? (
            <img
              src={openmoji(spirit.animal.unicode)}
              alt={spirit.animal.name}
              width={88}
              height={88}
            />
          ) : (
            <div className="w-[88px] h-[88px] flex items-center justify-center text-5xl">🌟</div>
          )}
          {/* Spirit animal emoji badge — shown only when a real photo is displayed */}
          {clerkImageUrl && spirit && (
            <span
              className="absolute -bottom-1 -right-1 text-xl leading-none select-none"
              title={spirit.animal.name}
            >
              {spirit.animal.emoji}
            </span>
          )}
        </div>
      </div>

      {/* Spirit title */}
      <p className="text-[15px] font-extrabold text-white tracking-tight leading-tight text-center">
        {spirit ? spirit.title : name}
      </p>

      {/* Real name */}
      <p className="text-[11px] mt-0.5 mb-3 text-center" style={{ color: "rgba(255,255,255,0.8)" }}>{name}</p>

      {/* Divider */}
      <div className="h-px w-full mb-2" style={{ background: "linear-gradient(to right, transparent, rgba(255,255,255,0.35), transparent)" }} />

      {/* Symbolism */}
      {spirit && (
        <p className="text-[10px] text-center leading-relaxed italic mb-3" style={{ color: "rgba(255,255,255,0.8)" }}>
          {spirit.animal.symbol}
        </p>
      )}

      {/* Stats — 3 centered columns */}
      <div className="grid grid-cols-3 mb-3">
        {[
          { label: "Study Time", value: stats ? formatTime(stats.total_seconds)                    : "—" },
          { label: "Questions",  value: stats ? String(stats.total_questions_attempted)            : "—" },
          { label: "Contests",   value: stats ? `${stats.contests_won}/${stats.contests_attended}` : "—" },
        ].map(({ label, value }, i) => (
          <div key={label} className={`flex flex-col items-center text-center${i > 0 ? " border-l border-white/25" : ""}`}>
            {statsLoading ? (
              <div className="w-10 h-5 rounded animate-pulse mb-1" style={{ background: "rgba(255,255,255,0.2)" }} />
            ) : (
              <span className="text-[18px] font-bold text-white tabular-nums leading-tight">{value}</span>
            )}
            <span className="text-[8px] font-semibold uppercase tracking-widest mt-1" style={{ color: "rgba(255,255,255,0.75)" }}>{label}</span>
          </div>
        ))}
      </div>

      {/* Nationwide rank badge */}
      {stats?.nationwide_rank && (
        <>
          <div className="h-px w-full mb-2" style={{ background: "linear-gradient(to right, transparent, rgba(251,191,36,0.3), transparent)" }} />
          <div
            className="w-full text-center py-1.5 rounded-lg mb-3"
            style={{ background: "rgba(251,191,36,0.1)", border: "1px solid rgba(251,191,36,0.25)" }}
          >
            <span className="text-[11px] font-bold text-yellow-400">★ Rank #{stats.nationwide_rank} Nationwide</span>
          </div>
        </>
      )}

      {/* Share buttons */}
      <div className="flex gap-2 mt-auto">
        {/* WhatsApp */}
        <button
          onClick={() => handleShareTo(setSharingWA, "whatsapp")}
          disabled={sharingWA || sharingIG || !stats}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-[11px] font-semibold transition-all disabled:opacity-40 cursor-pointer"
          style={{
            background: sharingWA ? "#128C7E" : "#25D366",
            border:     "1px solid rgba(255,255,255,0.15)",
            boxShadow:  "inset 0 1px 0 rgba(255,255,255,0.2), 0 2px 8px rgba(37,211,102,0.25)",
            color:      "#ffffff",
          }}
        >
          {sharingWA ? (
            <div className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
          ) : (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
          )}
          Status
        </button>

        {/* Instagram */}
        <button
          onClick={() => handleShareTo(setSharingIG, "instagram")}
          disabled={sharingWA || sharingIG || !stats}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-[11px] font-semibold transition-all disabled:opacity-40 cursor-pointer"
          style={{
            background: sharingIG ? "#c13584" : "linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)",
            border:     "1px solid rgba(255,255,255,0.15)",
            boxShadow:  "inset 0 1px 0 rgba(255,255,255,0.2), 0 2px 8px rgba(220,39,67,0.25)",
            color:      "#ffffff",
          }}
        >
          {sharingIG ? (
            <div className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
          ) : (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
            </svg>
          )}
          Story
        </button>
      </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DashboardHome() {
  const { user } = useUser();
  const firstName    = user?.firstName ?? user?.username ?? "there";
  const fullName     = user?.fullName  ?? user?.firstName ?? user?.username ?? "Student";
  const clerkImageUrl = user?.imageUrl ?? null;

  const [dbUserId,        setDbUserId]        = useState<number | null>(null);
  const [storedAnimal,    setStoredAnimal]    = useState<string | null>(null);
  const [storedAdjective, setStoredAdjective] = useState<string | null>(null);
  const [stats,           setStats]           = useState<UserStats | null>(null);
  const [statsLoading,    setStatsLoading]    = useState(true);

  // ── Resolve DB user id + spirit animal ──
  useEffect(() => {
    type StoredUser = { id?: number; spirit_animal?: string; spirit_adjective?: string };
    function applyUser(d: StoredUser) {
      if (d.id)               setDbUserId(d.id);
      if (d.spirit_animal)    setStoredAnimal(d.spirit_animal);
      if (d.spirit_adjective) setStoredAdjective(d.spirit_adjective);
    }
    try {
      const raw = localStorage.getItem("openschools_user");
      if (raw) {
        const parsed = JSON.parse(raw) as StoredUser;
        if (parsed.id) { applyUser(parsed); return; }
      }
    } catch { /* ignore */ }
    function onSync(e: Event) {
      const d = (e as CustomEvent<StoredUser | null>).detail;
      if (d?.id) applyUser(d);
    }
    window.addEventListener("usersync", onSync);
    return () => window.removeEventListener("usersync", onSync);
  }, []);

  // ── Fetch stats once user id is known ──
  useEffect(() => {
    if (!dbUserId) return;
    fetch(`${API}/practice/stats?user_id=${dbUserId}`)
      .then((r) => r.json())
      .then((data: UserStats) => setStats(data))
      .catch(() => {})
      .finally(() => setStatsLoading(false));
  }, [dbUserId]);

  return (
    <div className="flex-1 p-6 md:p-8 max-w-5xl w-full mx-auto">
      {/* Greeting */}
      <div className="mb-7">
        <h1 className="text-2xl font-semibold text-[var(--foreground)] mb-1">
          Hey, {firstName} 👋
        </h1>
        <p className="text-sm text-[var(--muted)]">Welcome to your dashboard. What would you like to do?</p>
      </div>

      {/* Two-column layout: portrait card + quick-nav */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">

        {/* Portrait Pokemon card */}
        <div className="w-full lg:w-auto flex justify-center shrink-0">
          <ProfileCard
            name={fullName}
            dbUserId={dbUserId}
            storedAnimal={storedAnimal}
            storedAdjective={storedAdjective}
            stats={stats}
            statsLoading={statsLoading}
            clerkImageUrl={clerkImageUrl}
          />
        </div>

        {/* Quick-nav cards */}
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
          {CARDS.map(({ href, emoji, label, description, glow, border }) => (
            <Link
              key={href}
              href={href}
              className="group flex items-start gap-4 p-4 rounded-2xl transition-smooth cursor-pointer"
              style={{
                background: "var(--card-bg)",
                border:     "1px solid var(--card-border)",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.background = glow;
                (e.currentTarget as HTMLAnchorElement).style.border     = `1px solid ${border}`;
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.background = "var(--card-bg)";
                (e.currentTarget as HTMLAnchorElement).style.border     = "1px solid var(--card-border)";
              }}
            >
              <img
                src={emoji}
                alt={label}
                width={36}
                height={36}
                className="shrink-0 mt-0.5"
                draggable={false}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[var(--foreground)] mb-0.5">{label}</p>
                <p className="text-[12px] text-[var(--muted)] leading-relaxed">{description}</p>
              </div>
              <ArrowRight
                size={15}
                className="shrink-0 text-[var(--muted)] group-hover:text-[var(--foreground)] transition-smooth mt-0.5"
              />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
