"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Home, Trophy, Swords, CreditCard, Heart, Zap, MessageSquare } from "lucide-react";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"] });

const NAV = [
  { href: "/dashboard",                icon: Home,        label: "Home"            },
  { href: "/dashboard/leaderboard",    icon: Trophy,      label: "Leaderboard"     },
  { href: "/dashboard/contests",       icon: Swords,      label: "Contests"        },
  { href: "/dashboard/subscriptions",  icon: CreditCard,  label: "Subscriptions"   },
  { href: "/dashboard/liked",          icon: Heart,         label: "Liked Questions" },
  { href: "/dashboard/comments",       icon: MessageSquare, label: "My Comments"     },
];

export default function DashboardSidebar() {
  const pathname = usePathname();

  useEffect(() => {
    const saved = (localStorage.getItem("theme") as "dark" | "light") || "dark";
    document.documentElement.setAttribute("data-theme", saved);
  }, []);

  return (
    <aside
      className={`w-64 min-h-screen flex flex-col sticky top-0 z-20 shrink-0 ${inter.className}`}
      style={{
        background:     "var(--sidebar-bg)",
        backdropFilter: "blur(20px)",
        borderRight:    "1px solid var(--card-border)",
      }}
    >
      {/* ── Shimmer keyframe (stroke only) ── */}
      <style>{`
        @keyframes stroke-shimmer {
          0%   { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
        .practice-stroke {
          background: linear-gradient(
            90deg,
            rgba(255,255,255,0.25),
            rgba(255,255,255,0.90),
            rgba(255,255,255,0.25)
          );
          background-size: 200% auto;
          animation: stroke-shimmer 2s linear infinite;
          border-radius: 13px;
        }
      `}</style>

      {/* ── Logo ── */}
      <div className="relative flex items-center justify-center px-4 py-2.5 border-b border-[var(--card-border)]">
        <Link href="/" className="flex items-center gap-1">
          <img
            src="https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png"
            alt="OpenSchools"
            className="h-9 w-9 object-contain shrink-0"
          />
          <span className={`text-sm font-bold text-[var(--foreground)] ${inter.className}`}>
            OpenSchools
          </span>
        </Link>
      </div>

      {/* ── Practice CTA ── */}
      <div className="px-3 pt-3 pb-1">
        {/* Animated stroke wrapper — 1px gradient border that shimmers */}
        <div className="practice-stroke p-[1px] rounded-xl">
          <Link
            href="/practice"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-[11px] text-[13px] font-semibold text-white cursor-pointer"
            style={{
              background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
            }}
          >
            <Zap size={14} className="shrink-0" fill="white" />
            Practice
          </Link>
        </div>
      </div>

      {/* ── Nav ── */}
      <nav className="flex flex-col gap-0.5 px-2.5 py-2 flex-1">
        {NAV.map(({ href, icon: Icon, label }) => {
          const isActive =
            href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-smooth cursor-pointer hover:bg-[var(--card-hover)] ${
                isActive ? "font-semibold" : "font-medium"
              }`}
              style={{
                color:      isActive ? "var(--foreground)" : "var(--muted)",
                background: isActive ? "var(--card-hover)" : "transparent",
              }}
            >
              <Icon size={16} className="shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
