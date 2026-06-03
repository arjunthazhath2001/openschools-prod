"use client";

import { useEffect, useRef, useState } from "react";
import { useClerk } from "@clerk/nextjs";
import { Check } from "lucide-react";
import { GlowingEffect } from "@/components/ui/glowing-effect";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

interface Props {
  syllabusId:     number | null;
  syllabusTitle?: string;
  userId:         number | null;
}

export default function InlinePaywall({ syllabusId, syllabusTitle, userId }: Props) {
  const { openSignIn } = useClerk();

  const [isDark,  setIsDark]  = useState(true);
  const [paying,  setPaying]  = useState(false);
  const [success, setSuccess] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const subjectLabel = (syllabusTitle ?? "this subject")
    .replace(/\s*(Questions?\s*&?\s*(and\s*)?Study\s*Material|Questions?\s*and\s*Study\s*Material)\s*$/i, "")
    .trim();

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

  const handlePay = async () => {
    if (!userId) { openSignIn(); return; }
    if (!syllabusId) return;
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
      setTimeout(() => window.location.reload(), 1800);
    } catch {
      // dismissed or payment failed — stay on widget
    } finally {
      setPaying(false);
    }
  };

  const text  = isDark ? "#fff"                  : "#111827";
  const muted = isDark ? "rgba(156,163,175,0.9)" : "#6B7280";

  return (
    <div
      ref={cardRef}
      className="relative rounded-2xl p-2"
      style={{ border: isDark ? "1px solid rgba(255,255,255,0.08)" : "none" }}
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
        className="relative h-full rounded-xl flex flex-col items-center justify-center text-center gap-8 py-20 px-10"
        style={{ background: isDark ? "#0a0a0a" : "#ffffff" }}
      >
        {success ? (
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center">
              <Check size={28} className="text-green-400" />
            </div>
            <h2 className="text-2xl font-bold" style={{ color: text }}>Subscription activated!</h2>
            <p className="text-base" style={{ color: muted }}>Loading your questions…</p>
          </div>
        ) : (
          <>
            {/* Heading */}
            <div className="space-y-4 max-w-lg">
              <h1 className="text-3xl font-extrabold tracking-tight" style={{ color: text }}>
                Unlock {subjectLabel}
              </h1>
              <p className="text-base leading-relaxed" style={{ color: muted }}>
                Get <strong style={{ color: text }}>1 year access</strong> to all exam questions for {subjectLabel}.{" "}
                One-time payment, no recurring charges.
              </p>
            </div>

            {/* Price pill */}
            <div
              className="rounded-2xl px-12 py-6 text-center"
              style={{
                background: isDark ? "#1a1a1a" : "#f3f4f6",
                border:     `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "#e5e7eb"}`,
              }}
            >
              <div className="text-4xl font-extrabold" style={{ color: text }}>₹100</div>
              <div className="text-sm mt-1" style={{ color: muted }}>1 year · {subjectLabel}</div>
            </div>

            {/* CTA */}
            <button
              onClick={handlePay}
              disabled={paying}
              className="px-10 py-4 rounded-2xl text-base font-bold text-white transition-all disabled:opacity-50 cursor-pointer"
              style={{
                background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                border:     "1px solid rgba(255,255,255,0.18)",
                boxShadow:  "inset 0 1px 0 rgba(255,255,255,0.18), 0 4px 16px rgba(59,130,246,0.4)",
              }}
            >
              {paying ? "Processing…" : userId ? "Pay ₹100 to Unlock" : "Sign in to Unlock"}
            </button>

            {!userId && (
              <p className="text-sm" style={{ color: muted }}>
                Sign in first, then pay to get access.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
