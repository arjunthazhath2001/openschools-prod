"use client";

import { useState } from "react";
import { Check, Lock } from "lucide-react";
import { SparklesCore } from "@/components/ui/sparkles";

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

  const subjectLabel = syllabusTitle ?? "this subject";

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
      className="relative rounded-xl overflow-hidden flex flex-col items-center justify-center text-center gap-5 py-16 px-8 min-h-[320px]"
      style={{ background: "#0a0a0a", border: "1px solid rgba(255,255,255,0.08)" }}
    >
      {/* Sparkle background */}
      <SparklesCore
        background="transparent"
        minSize={0.4}
        maxSize={1.2}
        particleDensity={90}
        particleColor="#c0c0c0"
        speed={1.2}
        className="absolute inset-0 w-full h-full"
      />

      {/* Content sits above sparkles */}
      <div className="relative z-10 flex flex-col items-center gap-5">
        {success ? (
          <>
            <div className="w-14 h-14 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center">
              <Check size={26} className="text-green-400" />
            </div>
            <div>
              <p className="text-base font-semibold text-white mb-1">Subscription activated!</p>
              <p className="text-sm text-[var(--muted)]">Enjoy a full year of practice.</p>
            </div>
          </>
        ) : (
          <>
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center"
              style={{ background: "rgba(59,130,246,0.12)", border: "1px solid rgba(59,130,246,0.25)" }}
            >
              <Lock size={24} className="text-blue-400" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-2">Unlock {subjectLabel}</h2>
              <p className="text-sm text-[var(--muted)] max-w-xs">
                ₹100 to unlock this entire subject with 1,000+ important exam questions for 1 year.
              </p>
            </div>

            <div
              className="rounded-2xl px-10 py-4 text-center"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}
            >
              <div className="text-3xl font-bold text-white mb-0.5">₹100</div>
              <div className="text-xs text-[var(--muted)]">1 year access · 1,000+ questions</div>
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
              {paying ? "Processing…" : "Proceed to Payment · ₹100"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
