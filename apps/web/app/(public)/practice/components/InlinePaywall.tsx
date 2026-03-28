"use client";

import { useEffect, useRef, useState } from "react";
import { useUser, useClerk } from "@clerk/nextjs";
import { GlowingEffect } from "@/components/ui/glowing-effect";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

interface Props {
  syllabusId:     number | null;
  syllabusTitle?: string;
}

export default function InlinePaywall({ syllabusId, syllabusTitle }: Props) {
  const { user, isLoaded, isSignedIn } = useUser();
  const { openSignIn }                 = useClerk();

  const [isDark,       setIsDark]      = useState(true);
  const [hasInterest,  setHasInterest] = useState(false);
  const [loading,      setLoading]     = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const subjectLabel = syllabusTitle ?? "this subject";

  // Track theme
  useEffect(() => {
    const read = () => setIsDark(document.documentElement.getAttribute("data-theme") !== "light");
    read();
    const obs = new MutationObserver(read);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  // Force glow in dark mode
  useEffect(() => {
    if (!isDark) return;
    const raf = requestAnimationFrame(() => {
      if (!cardRef.current) return;
      const glowEl = cardRef.current.querySelector(".glow")?.parentElement as HTMLElement | null;
      if (glowEl) glowEl.style.setProperty("--active", "1");
    });
    return () => cancelAnimationFrame(raf);
  }, [isDark]);

  // Check existing interest
  useEffect(() => {
    if (!isLoaded || !syllabusId) return;
    const clerkId = isSignedIn ? user?.id : undefined;
    const url = clerkId
      ? `${API}/interests/${syllabusId}/status?clerk_user_id=${clerkId}`
      : `${API}/interests/${syllabusId}/status`;
    fetch(url)
      .then((r) => r.json())
      .then((d) => setHasInterest(d.has_interest ?? false))
      .catch(() => {});
  }, [isLoaded, isSignedIn, user?.id, syllabusId]);

  const handleInterest = async () => {
    if (!isSignedIn || !user) { openSignIn(); return; }
    if (!syllabusId) return;
    setLoading(true);
    const endpoint = hasInterest ? "/interests/remove" : "/interests/register";
    try {
      await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clerk_user_id: user.id, syllabus_id: syllabusId }),
      });
      setHasInterest((v) => !v);
    } finally {
      setLoading(false);
    }
  };

  const text   = isDark ? "#fff"           : "#111827";
  const muted  = isDark ? "rgba(156,163,175,0.8)" : "#6B7280";
  const subtle = isDark ? "rgba(147,197,253,0.5)" : "#9CA3AF";

  return (
    <div
      ref={cardRef}
      className="relative rounded-2xl p-2"
      style={{
        minHeight: "520px",
        border:    isDark ? "1px solid rgba(255,255,255,0.08)" : "none",
      }}
    >
      {isDark && (
        <GlowingEffect
          spread={50}
          glow={true}
          disabled={false}
          proximity={9999}
          inactiveZone={0}
          borderWidth={2}
        />
      )}

      <div
        className="relative h-full rounded-xl flex flex-col items-center justify-center text-center gap-6 py-16 px-8"
        style={{ background: isDark ? "#0a0a0a" : "#ffffff", minHeight: "496px" }}
      >
        {/* Icon */}
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center text-2xl"
          style={{ background: "rgba(59,130,246,0.12)", border: "1px solid rgba(59,130,246,0.3)" }}
        >
          📝
        </div>

        {/* Heading */}
        <div className="space-y-2 max-w-xs">
          <h2 className="text-lg font-bold" style={{ color: text }}>
            Questions coming soon
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: muted }}>
            We&apos;re working on questions for <strong style={{ color: text }}>{subjectLabel}</strong>.
            Tell us you need them — it&apos;s 100% free and helps us prioritise.
          </p>
        </div>

        {/* User identity */}
        {isLoaded && isSignedIn && user ? (
          <div className="flex items-center gap-3">
            {user.imageUrl ? (
              <img
                src={user.imageUrl}
                alt={user.fullName ?? "You"}
                className="w-9 h-9 rounded-full border-2"
                style={{ borderColor: "rgba(59,130,246,0.5)" }}
              />
            ) : (
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white"
                style={{ background: "rgba(59,130,246,0.4)" }}
              >
                {(user.fullName ?? user.username ?? "U")[0].toUpperCase()}
              </div>
            )}
            <span className="text-sm" style={{ color: muted }}>
              Signed in as{" "}
              <span style={{ color: text, fontWeight: 600 }}>{user.fullName ?? user.username}</span>
            </span>
          </div>
        ) : (
          <button
            onClick={() => openSignIn()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-colors"
            style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)" }}
          >
            Sign in first
          </button>
        )}

        {/* CTA */}
        <button
          onClick={handleInterest}
          disabled={loading || (isLoaded && !isSignedIn)}
          className="px-7 py-3 rounded-2xl text-sm font-semibold text-white transition-all disabled:opacity-50 cursor-pointer"
          style={
            hasInterest
              ? { background: "rgba(34,197,94,0.2)", border: "1px solid rgba(34,197,94,0.5)", color: "#4ade80" }
              : {
                  background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                  border:     "1px solid rgba(255,255,255,0.18)",
                  boxShadow:  "inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 8px rgba(59,130,246,0.3)",
                }
          }
        >
          {loading ? "Saving…" : hasInterest ? "✓ Requested — click to undo" : "I need free questions"}
        </button>

        {isLoaded && !isSignedIn && (
          <p className="text-xs" style={{ color: subtle }}>
            Sign in above, then click the button to register your interest.
          </p>
        )}
      </div>
    </div>
  );
}
