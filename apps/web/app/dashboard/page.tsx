"use client";

import { useUser } from "@clerk/nextjs";
import { BookOpen, Trophy, Swords, CreditCard, ArrowRight, Share2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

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

// ─── Types ────────────────────────────────────────────────────────────────────

type UserStats = {
  total_seconds:             number;
  total_questions_attempted: number;
  contests_won:              number;
  contests_attended:         number;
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

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

// ─── Canvas card generator ────────────────────────────────────────────────────

async function generateShareCard(
  name: string,
  username: string,
  imageUrl: string | null,
  stats: UserStats,
): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width  = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // ── Background ──
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0,    "#080d1c");
  bg.addColorStop(0.45, "#0c1836");
  bg.addColorStop(1,    "#080d1c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle dot grid
  ctx.fillStyle = "rgba(255,255,255,0.03)";
  for (let x = 40; x < W; x += 60) {
    for (let y = 40; y < H; y += 60) {
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Blue accent line at top
  const topGrad = ctx.createLinearGradient(0, 0, W, 0);
  topGrad.addColorStop(0,   "transparent");
  topGrad.addColorStop(0.5, "#3B82F6");
  topGrad.addColorStop(1,   "transparent");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, W, 3);

  // ── Logo ──
  ctx.fillStyle = "#3B82F6";
  ctx.font      = "bold 38px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("⚡ OpenSchools", W / 2, 90);

  // ── Avatar circle ──
  const AX = W / 2;
  const AY = 310;
  const AR = 130;

  // Glowing ring
  ctx.shadowColor = "#3B82F6";
  ctx.shadowBlur  = 40;
  ctx.strokeStyle = "#3B82F6";
  ctx.lineWidth   = 4;
  ctx.beginPath();
  ctx.arc(AX, AY, AR + 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Try to load the Clerk avatar (may fail due to CORS)
  let drewImage = false;
  if (imageUrl) {
    try {
      const img = await new Promise<HTMLImageElement>((res, rej) => {
        const el = new Image();
        el.crossOrigin = "anonymous";
        el.onload  = () => res(el);
        el.onerror = rej;
        el.src = imageUrl;
      });
      ctx.save();
      ctx.beginPath();
      ctx.arc(AX, AY, AR, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, AX - AR, AY - AR, AR * 2, AR * 2);
      ctx.restore();
      drewImage = true;
    } catch { /* fall through to initials */ }
  }

  if (!drewImage) {
    // Initials circle
    const avatarBg = ctx.createLinearGradient(AX - AR, AY - AR, AX + AR, AY + AR);
    avatarBg.addColorStop(0, "#1d4ed8");
    avatarBg.addColorStop(1, "#4f46e5");
    ctx.fillStyle = avatarBg;
    ctx.beginPath();
    ctx.arc(AX, AY, AR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle   = "rgba(255,255,255,0.9)";
    ctx.font        = `bold ${AR * 0.7}px system-ui, sans-serif`;
    ctx.textAlign   = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(getInitials(name), AX, AY);
    ctx.textBaseline = "alphabetic";
  }

  // ── Name + Username ──
  ctx.fillStyle   = "#ffffff";
  ctx.font        = "bold 64px system-ui, sans-serif";
  ctx.textAlign   = "center";
  ctx.fillText(name, W / 2, 520);

  ctx.fillStyle = "#60a5fa";
  ctx.font      = "36px system-ui, sans-serif";
  ctx.fillText(`@${username}`, W / 2, 590);

  // ── Divider ──
  const div = ctx.createLinearGradient(160, 0, W - 160, 0);
  div.addColorStop(0,   "transparent");
  div.addColorStop(0.5, "rgba(255,255,255,0.15)");
  div.addColorStop(1,   "transparent");
  ctx.fillStyle = div;
  ctx.fillRect(160, 640, W - 320, 1);

  // ── Stats ──
  function drawStat(cx: number, cy: number, value: string, label: string) {
    ctx.fillStyle   = "#ffffff";
    ctx.font        = "bold 76px system-ui, sans-serif";
    ctx.textAlign   = "center";
    ctx.fillText(value, cx, cy);
    ctx.fillStyle = "#64748b";
    ctx.font      = "bold 26px system-ui, sans-serif";
    ctx.fillText(label, cx, cy + 50);
  }

  const statY = 800;
  const col1 = W * 0.2;
  const col2 = W * 0.5;
  const col3 = W * 0.8;

  drawStat(col1, statY, formatTime(stats.total_seconds),             "HOURS");
  drawStat(col2, statY, String(stats.total_questions_attempted),     "QUESTIONS");
  drawStat(col3, statY, `${stats.contests_won}/${stats.contests_attended}`, "CONTESTS");

  // Vertical dividers between stats
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(W * 0.35 - 0.5, 720, 1, 160);
  ctx.fillRect(W * 0.65 - 0.5, 720, 1, 160);

  // ── Badge strip ──
  const badgeY = 1000;
  const badgeH = 80;
  const badgeW = 420;
  const badgeBg = ctx.createLinearGradient(W / 2 - badgeW / 2, 0, W / 2 + badgeW / 2, 0);
  badgeBg.addColorStop(0, "rgba(59,130,246,0.15)");
  badgeBg.addColorStop(1, "rgba(99,102,241,0.15)");
  ctx.fillStyle = badgeBg;
  // Rounded rect (manual, no ctx.roundRect on older browsers)
  const bx = W / 2 - badgeW / 2;
  const by = badgeY;
  const br = 40;
  ctx.beginPath();
  ctx.moveTo(bx + br, by);
  ctx.lineTo(bx + badgeW - br, by);
  ctx.quadraticCurveTo(bx + badgeW, by, bx + badgeW, by + br);
  ctx.lineTo(bx + badgeW, by + badgeH - br);
  ctx.quadraticCurveTo(bx + badgeW, by + badgeH, bx + badgeW - br, by + badgeH);
  ctx.lineTo(bx + br, by + badgeH);
  ctx.quadraticCurveTo(bx, by + badgeH, bx, by + badgeH - br);
  ctx.lineTo(bx, by + br);
  ctx.quadraticCurveTo(bx, by, bx + br, by);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(99,102,241,0.35)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = "#a5b4fc";
  ctx.font      = "bold 30px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("🎓 Student · OpenSchools", W / 2, badgeY + 50);

  // ── Footer ──
  // Bottom accent line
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

// ─── Profile card (DOM) ───────────────────────────────────────────────────────

function ProfileCard({
  name,
  username,
  imageUrl,
  stats,
  statsLoading,
}: {
  name:         string;
  username:     string;
  imageUrl:     string | null;
  stats:        UserStats | null;
  statsLoading: boolean;
}) {
  const [sharing, setSharing] = useState(false);

  async function handleShare() {
    if (!stats) return;
    setSharing(true);
    try {
      const blob = await generateShareCard(name, username, imageUrl, stats);
      const file = new File([blob], "openschools-card.png", { type: "image/png" });

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "My OpenSchools profile" });
      } else {
        // Fallback: download
        const url = URL.createObjectURL(blob);
        const a   = document.createElement("a");
        a.href     = url;
        a.download = "openschools-card.png";
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch { /* user cancelled or unsupported */ }
    finally { setSharing(false); }
  }

  const statItems = [
    { label: "Hours",     value: stats ? formatTime(stats.total_seconds)             : "—" },
    { label: "Questions", value: stats ? String(stats.total_questions_attempted)     : "—" },
    { label: "Contests",  value: stats ? `${stats.contests_won}/${stats.contests_attended}` : "—" },
  ];

  return (
    <div
      className="rounded-2xl p-5 mb-6"
      style={{
        background: "var(--card-bg)",
        border:     "1px solid var(--card-border)",
      }}
    >
      {/* Top row: avatar + name */}
      <div className="flex items-center gap-4 mb-5">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className="w-14 h-14 rounded-full object-cover shrink-0"
            style={{ border: "2px solid rgba(96,165,250,0.4)" }}
          />
        ) : (
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-lg shrink-0"
            style={{ background: "linear-gradient(135deg, #1d4ed8, #4f46e5)" }}
          >
            {getInitials(name)}
          </div>
        )}
        <div>
          <p className="text-[15px] font-bold text-[var(--foreground)] leading-tight">{name}</p>
          <p className="text-[12px] text-[var(--muted)] mt-0.5">@{username}</p>
        </div>
        <div className="ml-auto">
          <span
            className="text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider"
            style={{ background: "rgba(96,165,250,0.12)", border: "1px solid rgba(96,165,250,0.25)", color: "#60a5fa" }}
          >
            Student
          </span>
        </div>
      </div>

      {/* Stats row */}
      <div
        className="grid grid-cols-3 rounded-xl overflow-hidden mb-4"
        style={{ border: "1px solid var(--card-border)" }}
      >
        {statItems.map((s, i) => (
          <div
            key={s.label}
            className="flex flex-col items-center py-3"
            style={{
              borderRight: i < 2 ? "1px solid var(--card-border)" : "none",
              background:  "var(--background)",
            }}
          >
            {statsLoading ? (
              <div className="w-10 h-5 rounded animate-pulse" style={{ background: "var(--card-border)" }} />
            ) : (
              <p className="text-[17px] font-bold text-[var(--foreground)] tabular-nums">{s.value}</p>
            )}
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)] mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Share button */}
      <button
        onClick={handleShare}
        disabled={sharing || !stats}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13px] font-semibold transition-all disabled:opacity-40 cursor-pointer"
        style={{
          background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
          border:     "1px solid rgba(255,255,255,0.18)",
          boxShadow:  "inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 8px rgba(59,130,246,0.2)",
          color:      "#ffffff",
        }}
      >
        {sharing ? (
          <><div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" /> Generating…</>
        ) : (
          <><Share2 size={14} /> Share my card</>
        )}
      </button>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DashboardHome() {
  const { user } = useUser();
  const firstName = user?.firstName ?? user?.username ?? "there";
  const fullName  = user?.fullName  ?? user?.firstName ?? user?.username ?? "Student";
  const username  = user?.username  ?? "student";
  const imageUrl  = user?.imageUrl  ?? null;

  const [stats,        setStats]        = useState<UserStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    function fetchStats(userId: number) {
      fetch(`${API}/practice/stats?user_id=${userId}`)
        .then((r) => r.json())
        .then((data: UserStats) => setStats(data))
        .catch(() => {})
        .finally(() => setStatsLoading(false));
    }

    try {
      const raw = localStorage.getItem("openschools_user");
      if (raw) {
        const { id } = JSON.parse(raw) as { id?: number };
        if (id) { fetchStats(id); return; }
      }
    } catch { /* ignore */ }

    function onSync(e: Event) {
      const d = (e as CustomEvent<{ id?: number } | null>).detail;
      if (d?.id) fetchStats(d.id);
    }
    window.addEventListener("usersync", onSync);
    return () => window.removeEventListener("usersync", onSync);
  }, []);

  return (
    <div className="flex-1 p-6 md:p-10 max-w-3xl w-full mx-auto">
      {/* Greeting */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-[var(--foreground)] mb-1">
          Hey, {firstName} 👋
        </h1>
        <p className="text-sm text-[var(--muted)]">Welcome to your dashboard. What would you like to do?</p>
      </div>

      {/* Profile card */}
      <ProfileCard
        name={fullName}
        username={username}
        imageUrl={imageUrl}
        stats={stats}
        statsLoading={statsLoading}
      />

      {/* Quick-nav cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {CARDS.map(({ href, icon: Icon, label, description, color, glow, border }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-start gap-4 p-4 rounded-2xl transition-smooth cursor-pointer"
            style={{
              background:  `var(--card-bg)`,
              border:      `1px solid var(--card-border)`,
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
  );
}
