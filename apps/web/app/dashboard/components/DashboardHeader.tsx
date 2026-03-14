"use client";

import { useEffect, useState } from "react";
import { Moon, Sun, Menu } from "lucide-react";
import { motion } from "framer-motion";
import UserMenu from "../../(public)/practice/components/UserMenu";

export default function DashboardHeader({ onMenuOpen }: { onMenuOpen: () => void }) {
  const [theme,   setTheme]   = useState<"dark" | "light">("dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const saved = (localStorage.getItem("theme") as "dark" | "light") || "dark";
    setTheme(saved);
    document.documentElement.setAttribute("data-theme", saved);
    setMounted(true);
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("theme", next);
    document.documentElement.setAttribute("data-theme", next);
  }

  return (
    <header
      className="sticky top-0 z-30 border-b border-[var(--card-border)] px-4 py-2.5 flex items-center justify-between"
      style={{ background: "var(--sidebar-bg)", backdropFilter: "blur(20px)" }}
    >
      {/* Left — burger menu (mobile only) */}
      <button
        onClick={onMenuOpen}
        className="lg:hidden p-2 rounded-xl hover:bg-[var(--card-hover)] transition-smooth cursor-pointer"
      >
        <Menu size={18} className="text-[var(--foreground)]" />
      </button>

      {/* Spacer on desktop (keeps right side flush) */}
      <div className="hidden lg:block" />

      {/* Right — user menu + theme toggle */}
      <div className="flex items-center gap-3">
        <UserMenu />

        {/* Theme toggle pill — identical to practice page */}
        {mounted && (
          <button
            onClick={toggleTheme}
            className="relative flex items-center w-14 h-7 rounded-full cursor-pointer shrink-0"
            style={{
              background: theme === "dark" ? "rgba(29,78,216,0.12)"  : "rgba(245,158,11,0.10)",
              border:     theme === "dark" ? "1px solid rgba(59,130,246,0.2)" : "1px solid rgba(245,158,11,0.2)",
              boxShadow:  "inset 0 1px 3px rgba(0,0,0,0.25)",
            }}
            aria-label="Toggle theme"
          >
            <Moon size={10} className="absolute left-1.5 text-blue-300 opacity-50" />
            <Sun  size={10} className="absolute right-1.5 text-amber-300 opacity-50" />
            <motion.div
              animate={{ x: theme === "dark" ? 2 : 30 }}
              transition={{ type: "spring", stiffness: 500, damping: 35 }}
              className="absolute w-[22px] h-[22px] rounded-full flex items-center justify-center"
              style={{
                background: theme === "dark" ? "#3B82F6" : "#F59E0B",
                border:     "1px solid rgba(255,255,255,0.18)",
                boxShadow:  theme === "dark"
                  ? "inset 0 1px 0 rgba(255,255,255,0.18), 0 1px 4px rgba(59,130,246,0.25)"
                  : "inset 0 1px 0 rgba(255,255,255,0.2), 0 1px 4px rgba(245,158,11,0.25)",
              }}
            >
              {theme === "dark"
                ? <Moon size={11} className="text-white" />
                : <Sun  size={11} className="text-white" />
              }
            </motion.div>
          </button>
        )}
      </div>
    </header>
  );
}
