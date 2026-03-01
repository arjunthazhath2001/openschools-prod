"use client";

import { useUser } from "@clerk/nextjs";
import { BookOpen, Trophy, Swords, CreditCard, ArrowRight, Share2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CardBody, CardContainer, CardItem } from "@/components/ui/3d-card";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

// ─── Quick-nav cards ──────────────────────────────────────────────────────────

const CARDS = [
  {
    href:        "/dashboard/leaderboard",
    icon:        Trophy,
    label:       "Leaderboard",
    description: "See how you rank against other students.",
    color:       "text-amber-400",
    glow:        "rgba(251,191,36,0.12)",
    border:      "rgba(251,191,36,0.20)",
  },
  {
    href:        "/dashboard/contests",
    icon:        Swords,
    label:       "Contests",
    description: "Compete in timed practice contests.",
    color:       "text-violet-400",
    glow:        "rgba(167,139,250,0.12)",
    border:      "rgba(167,139,250,0.20)",
  },
  {
    href:        "/dashboard/subscriptions",
    icon:        CreditCard,
    label:       "Subscriptions",
    description: "Manage your plan and billing.",
    color:       "text-emerald-400",
    glow:        "rgba(52,211,153,0.12)",
    border:      "rgba(52,211,153,0.20)",
  },
  {
    href:        "/practice",
    icon:        BookOpen,
    label:       "Practice",
    description: "Browse and answer questions by topic.",
    color:       "text-blue-400",
    glow:        "rgba(96,165,250,0.12)",
    border:      "rgba(96,165,250,0.20)",
  },
];

// ─── Spirit Animal Data ───────────────────────────────────────────────────────

const ANIMALS = [
  { unicode: "1F988", name: "Shark",     emoji: "🦈", symbol: "Bold and relentless — cuts through any obstacle." },
  { unicode: "1F98A", name: "Fox",       emoji: "🦊", symbol: "Sharp instincts and creative problem-solving." },
  { unicode: "1F989", name: "Owl",       emoji: "🦉", symbol: "Wisdom and deep curiosity — a natural scholar." },
  { unicode: "1F43A", name: "Wolf",      emoji: "🐺", symbol: "Strategic and pack-oriented — thrives in teams." },
  { unicode: "1F985", name: "Eagle",     emoji: "🦅", symbol: "Vision and precision — never misses the big picture." },
  { unicode: "1F42C", name: "Dolphin",   emoji: "🐬", symbol: "Intelligence meets playfulness — always learning." },
  { unicode: "1F981", name: "Lion",      emoji: "🦁", symbol: "Courage and leadership — born to lead." },
  { unicode: "1F419", name: "Octopus",   emoji: "🐙", symbol: "Multi-minded genius — adapts to any challenge." },
  { unicode: "1F427", name: "Penguin",   emoji: "🐧", symbol: "Resilient under pressure — thrives in cold conditions." },
  { unicode: "1F98B", name: "Butterfly", emoji: "🦋", symbol: "Transformation through perseverance." },
  { unicode: "1F99D", name: "Raccoon",   emoji: "🦝", symbol: "Resourceful and clever — always finds a way." },
  { unicode: "1F9A6", name: "Otter",     emoji: "🦦", symbol: "Joyful persistence — makes hard things look easy." },
  { unicode: "1F994", name: "Hedgehog",  emoji: "🦔", symbol: "Quiet strength — small but impossible to ignore." },
  { unicode: "1F998", name: "Kangaroo",  emoji: "🦘", symbol: "Takes great leaps — carries goals forward." },
  { unicode: "1F9A9", name: "Flamingo",  emoji: "🦩", symbol: "Stands out — confidence shown in full display." },
  { unicode: "1F99A", name: "Peacock",   emoji: "🦚", symbol: "Excellence presented with grace." },
  { unicode: "1F99C", name: "Parrot",    emoji: "🦜", symbol: "Quick learner — masters any language or skill." },
  { unicode: "1F992", name: "Giraffe",   emoji: "🦒", symbol: "Sees further than others — a long-range thinker." },
  { unicode: "1F418", name: "Elephant",  emoji: "🐘", symbol: "Long memory — never forgets a lesson learned." },
  { unicode: "1F422", name: "Turtle",    emoji: "🐢", symbol: "Slow is smooth, smooth is fast — consistency wins." },
  { unicode: "1F40A", name: "Crocodile", emoji: "🐊", symbol: "Patient and explosive — strikes at the right moment." },
  { unicode: "1F9A5", name: "Sloth",     emoji: "🦥", symbol: "Masters the art of doing more with less." },
  { unicode: "1F993", name: "Zebra",     emoji: "🦓", symbol: "Uniquely patterned — stands apart from the herd." },
  { unicode: "1F9A2", name: "Swan",      emoji: "🦢", symbol: "Elegant under pressure — grace through hard work." },
  { unicode: "1F98F", name: "Rhino",     emoji: "🦏", symbol: "Unstoppable momentum — charges through barriers." },
  { unicode: "1F99B", name: "Hippo",     emoji: "🦛", symbol: "Powerful beneath the surface — deceptively capable." },
  { unicode: "1F406", name: "Leopard",   emoji: "🐆", symbol: "Speed, agility, and precision in every move." },
  { unicode: "1F99E", name: "Lobster",   emoji: "🦞", symbol: "Never stops growing — sheds the old, embraces the new." },
  { unicode: "1F980", name: "Crab",      emoji: "🦀", symbol: "Finds unconventional paths to success." },
  { unicode: "1F40B", name: "Whale",     emoji: "🐋", symbol: "Deep thinker — dives into the unknown fearlessly." },
  { unicode: "1F9A8", name: "Skunk",     emoji: "🦨", symbol: "Unforgettable — leaves a lasting impression." },
  { unicode: "1F9A1", name: "Badger",    emoji: "🦡", symbol: "Tenacious digger — gets to the root of every problem." },
  { unicode: "1F999", name: "Llama",     emoji: "🦙", symbol: "Calm under chaos — carries the load without complaint." },
  { unicode: "1F438", name: "Frog",      emoji: "🐸", symbol: "Adaptable — equally at home anywhere." },
  { unicode: "1F98E", name: "Lizard",    emoji: "🦎", symbol: "Cold-blooded strategist — thrives in any environment." },
  { unicode: "1F991", name: "Squid",     emoji: "🦑", symbol: "Master of misdirection — clouds the field when needed." },
  { unicode: "1F9AB", name: "Beaver",    emoji: "🦫", symbol: "Builder by nature — turns vision into structure." },
  { unicode: "1F9AD", name: "Seal",      emoji: "🦭", symbol: "Fluid and focused — glides through complexity." },
  { unicode: "1F98C", name: "Deer",      emoji: "🦌", symbol: "Graceful and alert — always aware of surroundings." },
  { unicode: "1F9AC", name: "Bison",     emoji: "🦬", symbol: "Endures the storm — strength through perseverance." },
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
}: {
  name:             string;
  dbUserId:         number | null;
  storedAnimal:     string | null;
  storedAdjective:  string | null;
  stats:            UserStats | null;
  statsLoading:     boolean;
}) {
  const [sharing, setSharing] = useState(false);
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
  const hp     = stats ? Math.min(999, Math.floor(stats.total_seconds / 3600)) : 0;

  async function handleShare() {
    if (!stats || !spirit) return;
    setSharing(true);
    try {
      const blob = await generateShareCard(name, spirit.title, spirit.animal.emoji, stats);
      const file = new File([blob], "openschools-card.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "My OpenSchools profile" });
      } else {
        const url = URL.createObjectURL(blob);
        const a   = document.createElement("a");
        a.href     = url;
        a.download = "openschools-card.png";
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch { /* user cancelled */ }
    finally { setSharing(false); }
  }

  return (
    <CardContainer containerClassName="w-[240px]" className="w-full">
      {/* Card shell — canvas as absolute background */}
      <div
        className="relative w-full rounded-2xl overflow-hidden"
        style={{
          border:    "1px solid rgba(96,165,250,0.35)",
          boxShadow: "0 0 50px rgba(59,130,246,0.12), 0 0 2px rgba(139,92,246,0.2)",
        }}
      >
        {/* Dark base */}
        <div className="absolute inset-0 pointer-events-none" style={{ background: "#060d1f" }} />
        {/* Dot grid */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(rgba(99,102,241,0.3) 1px, transparent 1px)",
            backgroundSize:  "14px 14px",
          }}
        />
        {/* Holographic shimmer */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:         "linear-gradient(135deg, transparent 0%, rgba(59,130,246,0.10) 20%, rgba(139,92,246,0.18) 40%, rgba(99,102,241,0.14) 60%, rgba(59,130,246,0.10) 80%, transparent 100%)",
            backgroundSize:     "300% 300%",
            animation:          "holo-shift 8s ease infinite",
          }}
        />

        {/* Dark overlay for readability */}
        <div className="absolute inset-0 bg-black/55 pointer-events-none" />

        {/* 3D content */}
        <CardBody className="relative px-4 pt-4 pb-5">

          {/* HP + type row */}
          <div className="flex items-center justify-between mb-4">
            <CardItem translateZ={25}>
              <span
                className="text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-widest"
                style={{ background: "rgba(96,165,250,0.15)", border: "1px solid rgba(96,165,250,0.4)", color: "#60a5fa" }}
              >
                Student
              </span>
            </CardItem>
            <CardItem translateZ={25}>
              <p className="text-[10px] font-semibold" style={{ color: "rgba(148,163,184,0.8)" }}>
                HP&nbsp;<span className="text-base font-bold text-white tabular-nums">{statsLoading ? "…" : hp}</span>
              </p>
            </CardItem>
          </div>

          {/* Spirit animal — pops out the most */}
          <CardItem translateZ={90} className="flex justify-center mb-1 w-full">
            {spirit ? (
              <img
                src={openmoji(spirit.animal.unicode)}
                alt={spirit.animal.name}
                width={96}
                height={96}
                className="drop-shadow-[0_0_20px_rgba(59,130,246,0.5)]"
              />
            ) : (
              <div className="w-24 h-24 flex items-center justify-center text-5xl">🌟</div>
            )}
          </CardItem>

          {/* Spirit title */}
          <CardItem translateZ={55} className="w-full text-center">
            <p className="text-[15px] font-extrabold text-white tracking-tight leading-tight">
              {spirit ? spirit.title : name}
            </p>
          </CardItem>

          {/* Real name */}
          <CardItem translateZ={45} className="w-full text-center mb-3">
            <p className="text-[11px] mt-0.5" style={{ color: "rgba(96,165,250,0.75)" }}>{name}</p>
          </CardItem>

          {/* Divider */}
          <CardItem translateZ={10} className="w-full mb-2">
            <div className="h-px w-full" style={{ background: "linear-gradient(to right, transparent, rgba(96,165,250,0.4), transparent)" }} />
          </CardItem>

          {/* Symbolism */}
          {spirit && (
            <CardItem translateZ={20} className="w-full mb-3">
              <p className="text-[10px] text-center leading-relaxed italic" style={{ color: "rgba(148,163,184,0.6)" }}>
                {spirit.animal.symbol}
              </p>
            </CardItem>
          )}

          {/* Stats as ability rows */}
          <CardItem translateZ={35} className="w-full mb-3">
            <div className="space-y-2">
              {[
                { label: "Study Time", value: stats ? formatTime(stats.total_seconds)                        : "—", color: "#60a5fa" },
                { label: "Questions",  value: stats ? String(stats.total_questions_attempted)                : "—", color: "#a78bfa" },
                { label: "Contests",   value: stats ? `${stats.contests_won}/${stats.contests_attended}`     : "—", color: "#34d399" },
              ].map(({ label, value, color }) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "rgba(148,163,184,0.65)" }}>{label}</span>
                  {statsLoading ? (
                    <div className="w-8 h-3 rounded animate-pulse" style={{ background: "rgba(255,255,255,0.1)" }} />
                  ) : (
                    <span className="text-[12px] font-bold tabular-nums" style={{ color }}>{value}</span>
                  )}
                </div>
              ))}
            </div>
          </CardItem>

          {/* Nationwide rank badge */}
          {stats?.nationwide_rank && (
            <>
              <CardItem translateZ={10} className="w-full mb-2">
                <div className="h-px w-full" style={{ background: "linear-gradient(to right, transparent, rgba(251,191,36,0.3), transparent)" }} />
              </CardItem>
              <CardItem translateZ={40} className="w-full mb-3">
                <div
                  className="w-full text-center py-1.5 rounded-lg"
                  style={{ background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.2)" }}
                >
                  <span className="text-[11px] font-bold text-yellow-400">★ Rank #{stats.nationwide_rank} Nationwide</span>
                </div>
              </CardItem>
            </>
          )}

          {/* Share button */}
          <CardItem translateZ={50} className="w-full">
            <button
              onClick={handleShare}
              disabled={sharing || !stats}
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-[12px] font-semibold transition-all disabled:opacity-40 cursor-pointer"
              style={{
                background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                border:     "1px solid rgba(255,255,255,0.18)",
                boxShadow:  "inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 8px rgba(59,130,246,0.2)",
                color:      "#ffffff",
              }}
            >
              {sharing ? (
                <><div className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin" /> Generating…</>
              ) : (
                <><Share2 size={13} /> Share my card</>
              )}
            </button>
          </CardItem>
        </CardBody>
      </div>
    </CardContainer>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DashboardHome() {
  const { user } = useUser();
  const firstName = user?.firstName ?? user?.username ?? "there";
  const fullName  = user?.fullName  ?? user?.firstName ?? user?.username ?? "Student";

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
          />
        </div>

        {/* Quick-nav cards */}
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
          {CARDS.map(({ href, icon: Icon, label, description, color, glow, border }) => (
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
              <div
                className="p-2.5 rounded-xl shrink-0"
                style={{ background: glow, border: `1px solid ${border}` }}
              >
                <Icon size={18} className={color} />
              </div>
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
