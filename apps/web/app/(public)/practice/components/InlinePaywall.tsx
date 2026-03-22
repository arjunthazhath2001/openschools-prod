"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { GlowingEffect } from "@/components/ui/glowing-effect";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

interface Props {
  userId:         number | null;
  syllabusId:     number | null;
  syllabusTitle?: string;
  onSuccess:      () => void;
}

export default function InlinePaywall({ userId, syllabusId, syllabusTitle, onSuccess }: Props) {
  const [paying, setPaying]   = useState(false);
  const [success, setSuccess] = useState(false);
  const [isDark,  setIsDark]  = useState(true);
  const cardRef = useRef<HTMLDivElement>(null);

  const subjectLabel = syllabusTitle ?? "this subject";

  // Track theme via MutationObserver so the component re-renders on toggle.
  useEffect(() => {
    const read = () => setIsDark(document.documentElement.getAttribute("data-theme") !== "light");
    read();
    const obs = new MutationObserver(read);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  // In dark mode: force GlowingEffect --active:1 from the start (normally requires mouse proximity).
  useEffect(() => {
    if (!isDark) return;
    const raf = requestAnimationFrame(() => {
      if (!cardRef.current) return;
      const glowEl = cardRef.current.querySelector(".glow")?.parentElement as HTMLElement | null;
      if (glowEl) glowEl.style.setProperty("--active", "1");
    });
    return () => cancelAnimationFrame(raf);
  }, [isDark]);

  const handlePay = async () => {
    if (!userId) return;
    setPaying(true);
    try {
      const orderRes = await fetch(`${API}/subscriptions/order`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ user_id: userId, plan_type: "SINGLE", syllabus_id: syllabusId }),
      });
      const order = await orderRes.json() as { order_id: string; amount: number; currency: string; key_id: string };

      await new Promise<void>((resolve, reject) => {
        const rzp = new (window as any).Razorpay({
          key:         order.key_id,
          amount:      order.amount,
          currency:    order.currency,
          order_id:    order.order_id,
          name:        "OpenSchools",
          description: `${subjectLabel} — 1 Year Access`,
          theme:       { color: "#3B82F6" },
          handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
            try {
              const verifyRes = await fetch(`${API}/subscriptions/verify`, {
                method:  "POST",
                headers: { "Content-Type": "application/json" },
                body:    JSON.stringify({
                  user_id:             userId,
                  razorpay_order_id:   response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature:  response.razorpay_signature,
                  plan_type:           "SINGLE",
                  syllabus_id:         syllabusId,
                }),
              });
              if (!verifyRes.ok) { reject(new Error("Verification failed")); return; }
              resolve();
            } catch (e) { reject(e); }
          },
          modal: { ondismiss: () => reject(new Error("dismissed")) },
        });
        rzp.open();
      });

      setSuccess(true);
      setTimeout(() => { setSuccess(false); onSuccess(); }, 1800);
    } catch {
      // dismissed or failed — stay on paywall
    } finally {
      setPaying(false);
    }
  };

  return (
    <div
      ref={cardRef}
      className="relative rounded-2xl p-2"
      style={{
        minHeight: "520px",
        border:    isDark ? "1px solid rgba(255,255,255,0.08)" : "none",
        boxShadow: "none",
      }}
    >
      {/* Animated multicolour border — dark mode only */}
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

      {/* Inner card */}
      <div
        className="relative h-full rounded-xl flex flex-col items-center justify-center text-center gap-5 py-16 px-8"
        style={{ background: isDark ? "#0a0a0a" : "#ffffff", minHeight: "496px" }}
      >
        {success ? (
          <>
            <div className="w-14 h-14 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center">
              <Check size={26} className="text-green-400" />
            </div>
            <div>
              <p className="text-base font-semibold mb-1" style={{ color: isDark ? "#fff" : "#111827" }}>
                Subscription activated!
              </p>
              <p className="text-sm" style={{ color: isDark ? "var(--muted)" : "#6B7280" }}>
                Enjoy a full year of practice.
              </p>
            </div>
          </>
        ) : (
          <>
            <div>
              <h2 className="text-lg font-bold mb-2" style={{ color: isDark ? "#fff" : "#111827" }}>
                Unlock {subjectLabel}
              </h2>
              <p className="text-sm max-w-xs mx-auto" style={{ color: isDark ? "var(--muted)" : "#6B7280" }}>
                Free preview covers Unit 1 · Chapter 1 (up to 10 questions). Subscribe to unlock all units and chapters.
              </p>
            </div>

            {/* Benefits grid — 2 × 2 */}
            <ul className="w-full max-w-sm grid grid-cols-2 gap-x-4 gap-y-3 text-left">
              {[
                { label: "Most liked questions", sub: "top picks every chapter" },
                { label: "Subtopic-wise filters", sub: "zero in on what you need" },
                { label: "Difficulty level filters", sub: "easy · medium · hard" },
                { label: "Theory & Numerical", sub: "conceptual vs numerical" },
              ].map(({ label, sub }) => (
                <li key={label}>
                  <div className="flex items-center gap-2">
                    <span
                      className="flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center"
                      style={{ background: "rgba(59,130,246,0.18)", border: "1px solid rgba(59,130,246,0.35)" }}
                    >
                      <Check size={9} className="text-blue-400" />
                    </span>
                    <span className="text-xs font-medium" style={{ color: isDark ? "#e5e7eb" : "#111827" }}>
                      {label}
                    </span>
                  </div>
                  <span className="block text-xs mt-0.5 pl-[24px]" style={{ color: isDark ? "var(--muted)" : "#9CA3AF" }}>
                    {sub}
                  </span>
                </li>
              ))}
            </ul>

            <div
              className="rounded-2xl px-10 py-4 text-center"
              style={{
                background: isDark ? "rgba(255,255,255,0.05)" : "rgba(59,130,246,0.06)",
                border:     isDark ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(59,130,246,0.2)",
              }}
            >
              <div className="text-3xl font-bold mb-0.5" style={{ color: isDark ? "#fff" : "#111827" }}>₹220</div>
              <div className="text-xs" style={{ color: isDark ? "var(--muted)" : "#6B7280" }}>
                per subject · per year · 1,000+ questions
              </div>
            </div>

            <button
              onClick={handlePay}
              disabled={paying}
              className="px-8 py-3 rounded-2xl text-sm font-semibold text-white transition-all disabled:opacity-50 cursor-pointer"
              style={{
                background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                border:     "1px solid rgba(255,255,255,0.18)",
                boxShadow:  "inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 8px rgba(59,130,246,0.3)",
              }}
            >
              {paying ? "Processing…" : "Proceed to Payment · ₹220"}
            </button>
            <p className="text-xs max-w-xs" style={{ color: isDark ? "var(--muted)" : "#9CA3AF" }}>
              Each subject is purchased separately. Switch to any other subject and get 10 free questions before unlocking.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
