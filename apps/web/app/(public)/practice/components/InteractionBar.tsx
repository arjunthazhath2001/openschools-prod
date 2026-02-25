"use client";

import { useEffect, useState } from "react";
import { Heart, Share2, Flag, X } from "lucide-react";
import { motion, AnimatePresence, useAnimation } from "framer-motion";
import { useUser } from "@clerk/nextjs";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

const REPORT_TYPES = ["Wrong Answer", "Incorrect Question", "Duplicate", "Irrelevant", "Other"];

/* ─── ReportModal ────────────────────────────────────────── */
function ReportModal({ questionId, userId, onClose }: { questionId: number; userId?: number | null; onClose: () => void }) {
  const [type,   setType]   = useState("");
  const [reason, setReason] = useState("");
  const [done,   setDone]   = useState(false);
  const [err,    setErr]    = useState("");

  async function submit() {
    if (!type || !reason.trim()) { setErr("Please select a type and provide a reason."); return; }
    try {
      const res = await fetch(`${API}/practice/questions/${questionId}/report`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ report_type: type, report_reason: reason.trim(), reported_by: userId }),
      });
      if (!res.ok) throw new Error();
      setDone(true);
    } catch { setErr("Could not submit report. Try again."); }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1,    opacity: 1 }}
        exit={{ scale: 0.92,    opacity: 0 }}
        className="rounded-2xl p-6 w-full max-w-sm space-y-4 border border-[var(--card-border)]"
        style={{ background: "var(--dropdown-bg)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
            <Flag size={14} className="text-blue-500" /> Report Question
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg glass transition-smooth cursor-pointer">
            <X size={14} />
          </button>
        </div>

        {done ? (
          <div className="py-4 text-center space-y-2">
            <div className="text-2xl">✓</div>
            <p className="text-sm text-emerald-400 font-medium">Report submitted!</p>
            <p className="text-xs text-[var(--muted)]">Thank you for helping keep the content accurate.</p>
            <button onClick={onClose} className="mt-2 px-4 py-2 rounded-xl glass text-xs transition-smooth cursor-pointer">Close</button>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <label className="text-[11px] text-[var(--muted)] uppercase tracking-wide">Report type</label>
              <div className="flex flex-wrap gap-2">
                {REPORT_TYPES.map((t) => (
                  <button
                    key={t}
                    onClick={() => setType(t)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-medium transition-smooth cursor-pointer ${
                      type === t
                        ? "text-white"
                        : "border border-[var(--card-border)] glass text-[var(--muted)] hover:text-[var(--foreground)]"
                    }`}
                    style={type === t ? {
                      background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                      border: "1px solid rgba(255,255,255,0.22)",
                      boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 6px rgba(0,0,0,0.2)",
                    } : {}}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] text-[var(--muted)] uppercase tracking-wide">Reason</label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Describe the issue briefly…"
                rows={3}
                maxLength={1000}
                className="w-full px-3 py-2 rounded-xl text-xs glass text-[var(--foreground)] placeholder-[var(--muted)] outline-none focus:border-blue-500 border border-[var(--card-border)] transition-smooth resize-none"
              />
            </div>

            {err && <p className="text-red-400 text-[11px]">{err}</p>}

            <button
              onClick={submit}
              className="w-full py-2.5 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-smooth cursor-pointer"
              style={{ border: "1px solid rgba(255,255,255,0.22)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 6px rgba(0,0,0,0.2)" }}
            >
              Submit Report
            </button>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

/* ─── InteractionBar — compact inline icon buttons ──────── */
export default function InteractionBar({ questionId, userId, onAuthRequired }: { questionId: number; userId?: number | null; onAuthRequired?: () => void }) {
  const { isSignedIn } = useUser();
  const [likeCount,  setLikeCount] = useState(0);
  const [liked,      setLiked]     = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [copied,     setCopied]    = useState(false);
  const heartAnim = useAnimation();

  useEffect(() => {
    setLiked(false);
    fetch(`${API}/practice/questions/${questionId}/likes/count`)
      .then((r) => r.json())
      .then((d) => setLikeCount(d.count ?? 0))
      .catch(() => {});
    if (userId) {
      fetch(`${API}/practice/questions/${questionId}/likes/status?user_id=${userId}`)
        .then((r) => r.json())
        .then((d) => setLiked(d.liked ?? false))
        .catch(() => {});
    }
  }, [questionId, userId]);

  async function handleLike() {
    if (!isSignedIn || !userId) { onAuthRequired?.(); return; }
    const next = !liked;
    setLiked(next);
    setLikeCount((c) => next ? c + 1 : c - 1);
    if (next) {
      heartAnim.start({ scale: [1, 1.5, 0.85, 1.15, 1], transition: { duration: 0.4 } });
    } else {
      heartAnim.start({ scale: [1, 0.7, 1], transition: { duration: 0.25 } });
    }
    try {
      const res  = await fetch(`${API}/practice/questions/${questionId}/like`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ user_id: userId }),
      });
      const data = await res.json();
      setLiked(data.liked);
      setLikeCount(data.count);
    } catch { /* keep optimistic state on network error */ }
  }

  function handleShare() {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <>
      <div className="flex items-center gap-0.5">
        {/* Like */}
        <motion.button
          onClick={handleLike}
          whileTap={{ scale: 0.78 }}
          transition={{ type: "spring", stiffness: 600, damping: 20 }}
          className={`relative p-1.5 rounded-lg cursor-pointer transition-smooth ${
            liked
              ? "text-blue-400"
              : "text-[var(--muted)] hover:text-blue-400"
          }`}
          title="Like"
        >
          <motion.div animate={heartAnim}>
            <Heart size={14} className={liked ? "fill-blue-400" : ""} />
          </motion.div>
          {likeCount > 0 && (
            <motion.span
              key={likeCount}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 18 }}
              className="absolute -top-0.5 -right-0.5 text-[8px] bg-blue-500 text-white rounded-full w-3 h-3 flex items-center justify-center font-bold leading-none"
            >
              {likeCount}
            </motion.span>
          )}
        </motion.button>

        {/* Share */}
        <div className="relative">
          <button
            onClick={handleShare}
            className="p-1.5 rounded-lg transition-smooth cursor-pointer text-[var(--muted)] hover:text-blue-400"
            title="Copy link"
          >
            <Share2 size={14} />
          </button>
          <AnimatePresence>
            {copied && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-0.5 rounded-md text-[10px] text-white bg-blue-500 whitespace-nowrap pointer-events-none z-50"
              >
                Copied!
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Flag */}
        <button
          onClick={() => { if (!isSignedIn) { onAuthRequired?.(); return; } setShowReport(true); }}
          className="p-1.5 rounded-lg transition-smooth cursor-pointer text-[var(--muted)] hover:text-red-400"
          title="Report"
        >
          <Flag size={14} />
        </button>
      </div>

      <AnimatePresence>
        {showReport && <ReportModal questionId={questionId} userId={userId} onClose={() => setShowReport(false)} />}
      </AnimatePresence>
    </>
  );
}
