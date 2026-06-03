"use client";

import { useEffect, useRef, useState } from "react";
import { useClerk } from "@clerk/nextjs";
import { Check, X, Search } from "lucide-react";
import { GlowingEffect } from "@/components/ui/glowing-effect";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

interface Syllabus { id: number; title: string }

interface Props {
  userId: number | null;
}

const TITLE_CLEANUP = /\s*(Questions?\s*&?\s*(and\s*)?Study\s*Material|Questions?\s*and\s*Study\s*Material)\s*$/i;

function cleanTitle(t: string) {
  return t.replace(TITLE_CLEANUP, "").trim();
}

export default function ComboPaywall({ userId }: Props) {
  const { openSignIn } = useClerk();

  const [isDark,   setIsDark]   = useState(true);
  const [paying,   setPaying]   = useState(false);
  const [success,  setSuccess]  = useState(false);
  const [syllabi,  setSyllabi]  = useState<Syllabus[]>([]);
  const [selected, setSelected] = useState<Syllabus[]>([]);
  const [query,    setQuery]    = useState("");
  const [open,     setOpen]     = useState(false);
  const cardRef   = useRef<HTMLDivElement>(null);
  const inputRef  = useRef<HTMLInputElement>(null);
  const dropRef   = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const read = () => setIsDark(document.documentElement.getAttribute("data-theme") !== "light");
    read();
    const obs = new MutationObserver(read);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!isDark) return;
    const raf = requestAnimationFrame(() => {
      if (!cardRef.current) return;
      const glowEl = cardRef.current.querySelector(".glow")?.parentElement as HTMLElement | null;
      if (glowEl) glowEl.style.setProperty("--active", "1");
    });
    return () => cancelAnimationFrame(raf);
  }, [isDark]);

  useEffect(() => {
    fetch(`${API}/academic/syllabi?is_active=true`)
      .then((r) => r.ok ? r.json() : [])
      .then((data: { id: number; title: string }[]) =>
        setSyllabi(data.map((s) => ({ id: s.id, title: cleanTitle(s.title) })))
      )
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!open) return;
    function onOutside(e: MouseEvent) {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  const filtered = syllabi.filter(
    (s) =>
      !selected.some((sel) => sel.id === s.id) &&
      s.title.toLowerCase().includes(query.toLowerCase())
  );

  const addSubject = (s: Syllabus) => {
    setSelected((prev) => [...prev, s]);
    setQuery("");
    setOpen(false);
    inputRef.current?.focus();
  };

  const removeSubject = (id: number) => setSelected((prev) => prev.filter((s) => s.id !== id));

  const total = selected.length * 100;

  const handlePay = async () => {
    if (!userId) { openSignIn(); return; }
    if (selected.length === 0) return;
    setPaying(true);
    try {
      const syllabus_ids = selected.map((s) => s.id);
      const orderRes = await fetch(`${API}/subscriptions/order`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ user_id: userId, plan_type: "BUNDLE", syllabus_ids }),
      });
      const order = await orderRes.json() as { order_id: string; amount: number; currency: string; key_id: string };

      await new Promise<void>((resolve, reject) => {
        const desc = selected.length === 1
          ? `${selected[0]!.title} — 1 Year Access`
          : `${selected.length} Subjects Bundle — 1 Year Access`;
        const rzp = new (window as any).Razorpay({
          key:         order.key_id,
          amount:      order.amount,
          currency:    order.currency,
          order_id:    order.order_id,
          name:        "OpenSchools",
          description: desc,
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
                  plan_type:           "BUNDLE",
                  syllabus_ids,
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
        className="relative h-full rounded-xl flex flex-col items-center justify-center text-center gap-6 py-14 px-8"
        style={{ background: isDark ? "#0a0a0a" : "#ffffff" }}
      >
        {success ? (
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center">
              <Check size={28} className="text-green-400" />
            </div>
            <h2 className="text-2xl font-bold" style={{ color: text }}>Subscriptions activated!</h2>
            <p className="text-base" style={{ color: muted }}>Loading your questions…</p>
          </div>
        ) : (
          <>
            <div className="space-y-3 max-w-sm w-full">
              <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: text }}>
                Buy Multiple Subjects
              </h1>
              <p className="text-sm leading-relaxed" style={{ color: muted }}>
                Search and add subjects. Pay <strong style={{ color: text }}>₹100 per subject</strong> in one transaction.
              </p>
            </div>

            {/* Search dropdown */}
            <div className="w-full max-w-sm" ref={dropRef}>
              <div
                className="relative flex items-center rounded-xl px-3 py-2.5 gap-2"
                style={{
                  background: isDark ? "#1a1a1a" : "#f3f4f6",
                  border: `1px solid ${isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb"}`,
                }}
              >
                <Search size={14} style={{ color: muted, flexShrink: 0 }} />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
                  onFocus={() => setOpen(true)}
                  placeholder="Search subjects…"
                  className="flex-1 bg-transparent outline-none text-sm"
                  style={{ color: text }}
                />
              </div>

              {open && filtered.length > 0 && (
                <div
                  className="absolute z-20 mt-1 w-full max-w-sm rounded-xl overflow-auto shadow-xl"
                  style={{
                    background: isDark ? "#1a1a1a" : "#fff",
                    border:     `1px solid ${isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb"}`,
                    maxHeight:  "220px",
                  }}
                >
                  {filtered.slice(0, 20).map((s) => (
                    <button
                      key={s.id}
                      onMouseDown={() => addSubject(s)}
                      className="w-full text-left px-4 py-2.5 text-sm cursor-pointer transition-colors"
                      style={{ color: text }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = isDark ? "#2a2a2a" : "#f3f4f6")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                    >
                      {s.title}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Selected chips — 2 per row */}
            {selected.length > 0 && (
              <div className="w-full max-w-sm flex flex-wrap gap-1.5">
                {selected.map((s) => (
                  <span
                    key={s.id}
                    className="flex items-center gap-1 min-w-0 rounded-full"
                    style={{
                      width:      "calc(50% - 0.1875rem)",
                      padding:    "3px 8px",
                      background: isDark ? "#1e3a5f" : "#dbeafe",
                      color:      isDark ? "#93c5fd"  : "#1d4ed8",
                      border:     `1px solid ${isDark ? "rgba(147,197,253,0.2)" : "rgba(29,78,216,0.2)"}`,
                      fontSize:   "11px",
                    }}
                  >
                    <span className="truncate flex-1 min-w-0">{s.title}</span>
                    <button
                      onClick={() => removeSubject(s.id)}
                      className="cursor-pointer opacity-60 hover:opacity-100 shrink-0"
                    >
                      <X size={10} />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Price summary */}
            {selected.length > 0 && (
              <div
                className="rounded-2xl px-10 py-5 text-center w-full max-w-sm"
                style={{
                  background: isDark ? "#1a1a1a" : "#f3f4f6",
                  border:     `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "#e5e7eb"}`,
                }}
              >
                <div className="text-3xl font-extrabold" style={{ color: text }}>
                  ₹{total}
                </div>
                <div className="text-xs mt-1" style={{ color: muted }}>
                  {selected.length} {selected.length === 1 ? "subject" : "subjects"} · 1 year each
                </div>
              </div>
            )}

            {/* CTA */}
            <button
              onClick={handlePay}
              disabled={paying || selected.length === 0}
              className="px-10 py-4 rounded-2xl text-base font-bold text-white transition-all disabled:opacity-50 cursor-pointer"
              style={{
                background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                border:     "1px solid rgba(255,255,255,0.18)",
                boxShadow:  "inset 0 1px 0 rgba(255,255,255,0.18), 0 4px 16px rgba(59,130,246,0.4)",
              }}
            >
              {paying
                ? "Processing…"
                : selected.length === 0
                ? "Add subjects to pay"
                : userId
                ? `Pay ₹${total} for ${selected.length} Subject${selected.length > 1 ? "s" : ""}`
                : "Sign in to Unlock"
              }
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
