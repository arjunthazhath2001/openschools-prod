"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Home, Trophy, Swords, CreditCard, Heart, Zap, MessageSquare, X } from "lucide-react";
import { Inter } from "next/font/google";
import { motion, AnimatePresence } from "framer-motion";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"] });

const NAV = [
  { href: "/dashboard",                icon: Home,          label: "Home"            },
  { href: "/dashboard/leaderboard",    icon: Trophy,        label: "Leaderboard"     },
  { href: "/dashboard/contests",       icon: Swords,        label: "Contests"        },
  { href: "/dashboard/subscriptions",  icon: CreditCard,    label: "Subscriptions"   },
  { href: "/dashboard/liked",          icon: Heart,         label: "Liked Questions" },
  { href: "/dashboard/comments",       icon: MessageSquare, label: "My Comments"     },
];

// ── Sidebar content (module-level to avoid React re-mount on each render) ──
function SidebarContent({ onClose }: { onClose?: () => void }) {
  const pathname = usePathname();

  return (
    <>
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
      <div className="relative flex items-center justify-between px-4 py-2.5 border-b border-[var(--card-border)]">
        <Link href="/" className="flex items-center gap-1" onClick={onClose}>
          <img
            src="https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png"
            alt="OpenSchools"
            className="h-9 w-9 object-contain shrink-0"
          />
          <span className={`text-sm font-bold text-[var(--foreground)] ${inter.className}`}>
            OpenSchools
          </span>
        </Link>
        {/* Close button — mobile only */}
        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg hover:bg-[var(--card-hover)] transition-smooth cursor-pointer"
          >
            <X size={16} className="text-[var(--muted)]" />
          </button>
        )}
      </div>

      {/* ── Practice CTA ── */}
      <div className="px-3 pt-3 pb-1">
        <div className="practice-stroke p-[1px] rounded-xl">
          <Link
            href="/practice"
            onClick={onClose}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-[11px] text-[13px] font-semibold text-white cursor-pointer"
            style={{ background: "linear-gradient(to bottom, #3B82F6, #2563EB)" }}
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
              onClick={onClose}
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
    </>
  );
}

// ── Main export ────────────────────────────────────────────────────────────────
export default function DashboardSidebar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    const saved = (localStorage.getItem("theme") as "dark" | "light") || "dark";
    document.documentElement.setAttribute("data-theme", saved);
  }, []);

  const sidebarStyle = {
    background:     "var(--sidebar-bg)",
    backdropFilter: "blur(20px)",
    borderRight:    "1px solid var(--card-border)",
  };

  return (
    <>
      {/* ── Mobile backdrop ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="lg:hidden fixed inset-0 bg-black/60 z-40"
          />
        )}
      </AnimatePresence>

      {/* ── Mobile drawer (always in DOM, slides in/out) ── */}
      <motion.aside
        className={`lg:hidden fixed top-0 left-0 h-full w-64 z-50 flex flex-col shrink-0 ${inter.className}`}
        animate={{ x: open ? 0 : "-100%" }}
        initial={{ x: "-100%" }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
        style={{ ...sidebarStyle, pointerEvents: open ? "auto" : "none" }}
      >
        <SidebarContent onClose={onClose} />
      </motion.aside>

      {/* ── Desktop static sidebar ── */}
      <aside
        className={`hidden lg:flex w-64 min-h-screen flex-col sticky top-0 z-20 shrink-0 ${inter.className}`}
        style={sidebarStyle}
      >
        <SidebarContent />
      </aside>
    </>
  );
}
