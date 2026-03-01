"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Check } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

interface Props {
  open:      boolean;
  onClose:   () => void;
  userId:    number | null;
  onSuccess: () => void;
}

export default function UpgradeModal({ open, onClose, userId, onSuccess }: Props) {
  const [paying, setPaying]   = useState(false);
  const [success, setSuccess] = useState(false);

  const handlePay = async () => {
    if (!userId) return;
    setPaying(true);
    try {
      const orderRes = await fetch(`${API}/subscriptions/order`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ user_id: userId, plan_type: "ALL", syllabus_id: null }),
      });
      const order = await orderRes.json() as { order_id: string; amount: number; currency: string; key_id: string };

      await new Promise<void>((resolve, reject) => {
        const options = {
          key:         order.key_id,
          amount:      order.amount,
          currency:    order.currency,
          name:        "OpenSchools",
          description: "All Subjects — 1 Year",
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
                  plan_type:           "ALL",
                  syllabus_id:         null,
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
          style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(8px)" }}
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="rounded-3xl p-8 max-w-sm w-full"
            style={{
              background: "#0d0d0d",
              border:     "1px solid rgba(255,255,255,0.10)",
              boxShadow:  "0 32px 80px rgba(0,0,0,0.6)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {success ? (
              <div className="flex flex-col items-center py-6 text-center">
                <div className="w-16 h-16 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center mb-4">
                  <Check size={28} className="text-green-400" />
                </div>
                <h2 className="text-lg font-semibold text-white mb-1">Subscription activated!</h2>
                <p className="text-sm text-gray-400">Enjoy a full year of unlimited practice.</p>
              </div>
            ) : (
              <>
                {/* Header row */}
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-bold text-white mb-1">Upgrade your access</h2>
                    <p className="text-sm text-gray-400">Unlock unlimited practice for 1 full year.</p>
                  </div>
                  <button onClick={onClose} className="p-1.5 rounded-lg text-gray-500 hover:text-white transition-colors cursor-pointer">
                    <X size={18} />
                  </button>
                </div>

                {/* Plan */}
                <div
                  className="rounded-2xl p-5 mb-5 text-center"
                  style={{ background: "#1a1a1a", border: "1px solid rgba(255,255,255,0.1)" }}
                >
                  <div className="text-3xl font-bold text-white mb-1">₹499</div>
                  <div className="text-sm font-semibold text-white">All Subjects</div>
                  <div className="text-xs text-gray-500 mt-1.5">Unlimited practice · All subjects · 1 year</div>
                </div>

                <button
                  onClick={handlePay}
                  disabled={paying}
                  className="w-full py-3 rounded-2xl text-sm font-semibold text-white transition-all disabled:opacity-50 cursor-pointer"
                  style={{
                    background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                    border:     "1px solid rgba(255,255,255,0.18)",
                    boxShadow:  "inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 8px rgba(59,130,246,0.3)",
                  }}
                >
                  {paying ? "Processing…" : "Proceed to Payment · ₹499"}
                </button>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
