"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, BookOpen, Zap, Check } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

interface Props {
  open:      boolean;
  onClose:   () => void;
  userId:    number | null;
  onSuccess: () => void;
}

type Syllabus = { id: number; title: string };

export default function UpgradeModal({ open, onClose, userId, onSuccess }: Props) {
  const [plan, setPlan]             = useState<"SINGLE" | "ALL">("ALL");
  const [syllabi, setSyllabi]       = useState<Syllabus[]>([]);
  const [syllabusId, setSyllabusId] = useState<number | null>(null);
  const [paying, setPaying]         = useState(false);
  const [success, setSuccess]       = useState(false);

  useEffect(() => {
    if (!open || !userId) return;
    fetch(`${API}/subscriptions/user-syllabi?user_id=${userId}`)
      .then((r) => r.json())
      .then((data: Syllabus[]) => { setSyllabi(data); if (data[0]) setSyllabusId(data[0].id); })
      .catch(() => {});
  }, [open, userId]);

  const handlePay = async () => {
    if (!userId) return;
    if (plan === "SINGLE" && !syllabusId) return;
    setPaying(true);
    try {
      const orderRes = await fetch(`${API}/subscriptions/order`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ user_id: userId, plan_type: plan, syllabus_id: plan === "SINGLE" ? syllabusId : null }),
      });
      const order = await orderRes.json() as { order_id: string; amount: number; currency: string; key_id: string };

      await new Promise<void>((resolve, reject) => {
        const options = {
          key:         order.key_id,
          amount:      order.amount,
          currency:    order.currency,
          name:        "OpenSchools",
          description: plan === "SINGLE" ? "Single Subject — 1 Year" : "All Subjects — 1 Year",
          order_id:    order.order_id,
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
                  plan_type:           plan,
                  syllabus_id:         plan === "SINGLE" ? syllabusId : null,
                }),
              });
              if (!verifyRes.ok) { reject(new Error("Verification failed")); return; }
              resolve();
            } catch (e) { reject(e); }
          },
          modal: { ondismiss: () => reject(new Error("dismissed")) },
        };
        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      });

      setSuccess(true);
      setTimeout(() => { setSuccess(false); onClose(); onSuccess(); }, 1800);
    } catch {
      // dismissed or failed — do nothing
    } finally {
      setPaying(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(8px)" }}
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="glass rounded-3xl p-8 max-w-lg w-full border border-[var(--card-border)]"
            onClick={(e) => e.stopPropagation()}
          >
            {success ? (
              <div className="flex flex-col items-center py-6 text-center">
                <div className="w-16 h-16 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center mb-4">
                  <Check size={28} className="text-green-400" />
                </div>
                <h2 className="text-lg font-semibold text-[var(--foreground)] mb-1">Subscription activated!</h2>
                <p className="text-sm text-[var(--muted)]">Enjoy a full year of unlimited practice.</p>
              </div>
            ) : (
              <>
                {/* Header row */}
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-[var(--foreground)] mb-1">Upgrade your access</h2>
                    <p className="text-sm text-[var(--muted)]">Unlock unlimited practice for 1 full year.</p>
                  </div>
                  <button onClick={onClose} className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] transition-smooth cursor-pointer">
                    <X size={18} />
                  </button>
                </div>

                {/* Plan cards */}
                <div className="grid grid-cols-2 gap-3 mb-5">
                  <button
                    onClick={() => setPlan("SINGLE")}
                    className="rounded-2xl p-4 text-left transition-all cursor-pointer"
                    style={{
                      background: plan === "SINGLE" ? "rgba(59,130,246,0.12)" : "var(--card-bg)",
                      border:     plan === "SINGLE" ? "1.5px solid #3B82F6" : "1px solid var(--card-border)",
                    }}
                  >
                    <BookOpen size={18} className="text-blue-400 mb-2" />
                    <div className="text-base font-bold text-[var(--foreground)]">₹199</div>
                    <div className="text-xs font-semibold text-[var(--foreground)] mt-0.5">Single Subject</div>
                    <div className="text-[11px] text-[var(--muted)] mt-1">1 subject · 1 year</div>
                  </button>

                  <button
                    onClick={() => setPlan("ALL")}
                    className="rounded-2xl p-4 text-left transition-all cursor-pointer relative overflow-hidden"
                    style={{
                      background: plan === "ALL" ? "rgba(59,130,246,0.12)" : "var(--card-bg)",
                      border:     plan === "ALL" ? "1.5px solid #3B82F6" : "1px solid var(--card-border)",
                    }}
                  >
                    <span className="absolute top-2 right-2 text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                      style={{ background: "rgba(59,130,246,0.2)", color: "#60A5FA" }}>
                      Best value
                    </span>
                    <Zap size={18} className="text-blue-400 mb-2" />
                    <div className="text-base font-bold text-[var(--foreground)]">₹499</div>
                    <div className="text-xs font-semibold text-[var(--foreground)] mt-0.5">All Subjects</div>
                    <div className="text-[11px] text-[var(--muted)] mt-1">All subjects · 1 year</div>
                  </button>
                </div>

                {plan === "SINGLE" && syllabi.length > 0 && (
                  <div className="mb-4">
                    <label className="block text-xs text-[var(--muted)] mb-1.5">Choose your subject</label>
                    <select
                      value={syllabusId ?? ""}
                      onChange={(e) => setSyllabusId(Number(e.target.value))}
                      className="w-full rounded-xl px-3 py-2 text-sm text-[var(--foreground)] [color-scheme:dark]"
                      style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
                    >
                      {syllabi.map((s) => (
                        <option key={s.id} value={s.id}>{s.title}</option>
                      ))}
                    </select>
                  </div>
                )}

                <button
                  onClick={handlePay}
                  disabled={paying || (plan === "SINGLE" && !syllabusId)}
                  className="w-full py-3 rounded-2xl text-sm font-semibold text-white transition-smooth disabled:opacity-50 cursor-pointer"
                  style={{
                    background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                    border:     "1px solid rgba(255,255,255,0.18)",
                    boxShadow:  "inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 8px rgba(59,130,246,0.3)",
                  }}
                >
                  {paying ? "Processing…" : `Proceed to Payment · ${plan === "SINGLE" ? "₹199" : "₹499"}`}
                </button>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
