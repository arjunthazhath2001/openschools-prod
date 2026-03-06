"use client";

import { useRef, useState, useEffect } from "react";
import { useUser, useClerk } from "@clerk/nextjs";
import { LayoutDashboard, LogOut } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function UserMenu() {
  const { isSignedIn, user } = useUser();
  const { signOut } = useClerk();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  if (!isSignedIn) {
    return (
      <button
        onClick={() => router.push("/sign-in")}
        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
        style={{ background: "linear-gradient(to bottom, #3B82F6, #2563EB)", border: "1px solid rgba(255,255,255,0.15)" }}
      >
        Sign in
      </button>
    );
  }

  const initials =
    ((user.firstName?.[0] ?? "") + (user.lastName?.[0] ?? "")).toUpperCase() ||
    user.username?.[0]?.toUpperCase() ||
    "U";

  return (
    <div className="relative" ref={ref}>
      {/* ── Avatar button ── */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-8 h-8 rounded-full overflow-hidden cursor-pointer transition-all"
        style={{
          border: open
            ? "2px solid #3b82f6"
            : "2px solid rgba(59,130,246,0.35)",
          boxShadow: open ? "0 0 0 3px rgba(59,130,246,0.15)" : "none",
        }}
        aria-label="User menu"
      >
        {user.imageUrl ? (
          <img
            src={user.imageUrl}
            alt={user.fullName ?? "User"}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-blue-600 text-white text-[11px] font-bold">
            {initials}
          </div>
        )}
      </button>

      {/* ── Dropdown ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
            className="absolute right-0 top-10 w-48 rounded-2xl overflow-hidden z-50"
            style={{
              background:  "var(--dropdown-bg)",
              border:      "1px solid var(--card-border)",
              boxShadow:   "0 16px 48px rgba(0,0,0,0.45)",
            }}
          >
            {/* User info */}
            <div
              className="px-3.5 py-2.5"
              style={{ borderBottom: "1px solid var(--card-border)" }}
            >
              <p className="text-[13px] font-medium text-[var(--foreground)] truncate leading-tight">
                {user.fullName ?? user.username}
              </p>
              <p className="text-[11px] text-[var(--muted)] truncate mt-0.5">
                {user.primaryEmailAddress?.emailAddress}
              </p>
            </div>

            {/* Actions */}
            <div className="py-1">
              <Link
                href="/dashboard"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[var(--foreground)] hover:bg-[var(--card-hover)] transition-colors cursor-pointer"
              >
                <LayoutDashboard size={14} className="text-[var(--muted)]" />
                Dashboard
              </Link>
              <button
                onClick={() => signOut({ redirectUrl: "/sign-in" })}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-red-400 hover:bg-[var(--card-hover)] transition-colors cursor-pointer"
              >
                <LogOut size={14} />
                Sign out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
