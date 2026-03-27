"use client";

import { useState, useEffect } from "react";
import { useUser, useClerk } from "@clerk/nextjs";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

type Status = { count: number; has_interest: boolean };

export default function InterestWidget({
  syllabusId,
  subjectName,
}: {
  syllabusId: number;
  subjectName: string;
}) {
  const { user, isLoaded, isSignedIn } = useUser();
  const { openSignIn } = useClerk();

  const [status, setStatus] = useState<Status | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;
    const clerkId = isSignedIn ? user?.id : undefined;
    const url = clerkId
      ? `${API}/interests/${syllabusId}/status?clerk_user_id=${clerkId}`
      : `${API}/interests/${syllabusId}/status`;
    fetch(url)
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => {});
  }, [isLoaded, isSignedIn, user?.id, syllabusId]);

  async function handleToggle() {
    if (!isSignedIn || !user) {
      openSignIn();
      return;
    }
    if (!status) return;
    setLoading(true);
    const endpoint = status.has_interest ? "/interests/remove" : "/interests/register";
    try {
      await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clerk_user_id: user.id, syllabus_id: syllabusId }),
      });
      setStatus((prev) =>
        prev
          ? {
              count: prev.has_interest ? prev.count - 1 : prev.count + 1,
              has_interest: !prev.has_interest,
            }
          : prev
      );
    } finally {
      setLoading(false);
    }
  }

  const count = status?.count ?? 0;
  const hasInterest = status?.has_interest ?? false;

  return (
    <div
      className="rounded-2xl border p-6 space-y-4"
      style={{
        background: "rgba(6,13,46,0.7)",
        border: "1px solid rgba(59,130,246,0.25)",
        backdropFilter: "blur(8px)",
      }}
    >
      {/* Badge */}
      <div className="flex items-center gap-2">
        <span
          className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider"
          style={{ background: "rgba(34,197,94,0.15)", color: "#4ade80", border: "1px solid rgba(34,197,94,0.3)" }}
        >
          100% Free
        </span>
        {count > 0 && (
          <span className="text-xs" style={{ color: "rgba(147,197,253,0.7)" }}>
            {count} {count === 1 ? "student has" : "students have"} requested this
          </span>
        )}
      </div>

      {/* Heading */}
      <div>
        <h3 className="text-lg font-bold text-white leading-snug">
          Need free questions for{" "}
          <span style={{ color: "#60a5fa" }}>{subjectName}</span>?
        </h3>
        <p className="text-sm mt-1.5" style={{ color: "rgba(147,197,253,0.65)" }}>
          We create question banks for free when enough students and teachers request them.
          Sign up and tell us — your request counts.
        </p>
      </div>

      {/* Auth state + CTA */}
      <div className="flex flex-col items-start gap-3 pt-1">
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
            <span className="text-sm" style={{ color: "rgba(147,197,253,0.7)" }}>
              Signed in as{" "}
              <span className="text-white font-medium">{user.fullName ?? user.username}</span>
            </span>
          </div>
        ) : (
          <button
            onClick={() => openSignIn()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-colors"
            style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)" }}
          >
            Sign up first
          </button>
        )}

        <button
          onClick={handleToggle}
          disabled={loading || (!isSignedIn && isLoaded)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white transition-all disabled:opacity-50"
          style={
            hasInterest
              ? { background: "rgba(34,197,94,0.2)", border: "1px solid rgba(34,197,94,0.5)", color: "#4ade80" }
              : { background: "linear-gradient(to bottom, #3B82F6, #2563EB)", boxShadow: "0 0 18px rgba(37,99,235,0.4)" }
          }
        >
          {hasInterest ? (
            <>✓ Requested — click to undo</>
          ) : (
            <>I need questions (It&apos;s free)</>
          )}
        </button>

        {!isLoaded || (!isSignedIn && isLoaded) ? (
          <p className="text-xs" style={{ color: "rgba(147,197,253,0.5)" }}>
            Sign up above, then click the button to register your interest.
          </p>
        ) : null}
      </div>
    </div>
  );
}
