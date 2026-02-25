"use client";

import { useUser } from "@clerk/nextjs";
import { BookOpen, Trophy, Swords, CreditCard, ArrowRight } from "lucide-react";
import Link from "next/link";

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

export default function DashboardHome() {
  const { user } = useUser();
  const firstName = user?.firstName ?? user?.username ?? "there";

  return (
    <div className="flex-1 p-6 md:p-10 max-w-3xl w-full mx-auto">
      {/* Greeting */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-[var(--foreground)] mb-1">
          Hey, {firstName} 👋
        </h1>
        <p className="text-sm text-[var(--muted)]">Welcome to your dashboard. What would you like to do?</p>
      </div>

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
