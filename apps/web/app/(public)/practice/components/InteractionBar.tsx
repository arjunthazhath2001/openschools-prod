"use client";

import { useEffect, useState } from "react";
import { Heart, Share2, Flag, X, Mail, Link2, Check } from "lucide-react";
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

/* ─── ShareModal ─────────────────────────────────────────── */
// SVG icons for platforms not in lucide-react
function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
    </svg>
  );
}

function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
    </svg>
  );
}

function ClassroomIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
      <path d="M12 0C5.383 0 0 5.383 0 12s5.383 12 12 12 12-5.383 12-12S18.617 0 12 0zm6 17.04c0 .323-.26.584-.584.584H6.584A.584.584 0 016 17.04V6.96c0-.323.26-.584.584-.584h10.832c.323 0 .584.26.584.584v10.08zM12 7.2a1.8 1.8 0 100 3.6 1.8 1.8 0 000-3.6zm0 5.04c-2.16 0-3.6.9-3.6 1.8v.36h7.2v-.36c0-.9-1.44-1.8-3.6-1.8z"/>
    </svg>
  );
}

const SHARE_PLATFORMS = [
  {
    id: "whatsapp",
    label: "WhatsApp",
    color: "#25D366",
    icon: <WhatsAppIcon />,
    getUrl: (url: string) => `https://wa.me/?text=${encodeURIComponent("Check this question on OpenSchools: " + url)}`,
  },
  {
    id: "facebook",
    label: "Facebook",
    color: "#1877F2",
    icon: <FacebookIcon />,
    getUrl: (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  },
  {
    id: "instagram",
    label: "Instagram",
    color: "#E1306C",
    icon: <InstagramIcon />,
    getUrl: null, // no web share URL — copy link instead
  },
  {
    id: "classroom",
    label: "Classroom",
    color: "#4CAF50",
    icon: <ClassroomIcon />,
    getUrl: (url: string) => `https://classroom.google.com/share?url=${encodeURIComponent(url)}`,
  },
  {
    id: "telegram",
    label: "Telegram",
    color: "#26A5E4",
    icon: <TelegramIcon />,
    getUrl: (url: string) => `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent("Check this question on OpenSchools")}`,
  },
  {
    id: "email",
    label: "Email",
    color: "#6366F1",
    icon: <Mail size={16} />,
    getUrl: (url: string) => `mailto:?subject=${encodeURIComponent("Check this question on OpenSchools")}&body=${encodeURIComponent(url)}`,
  },
] as const;

function ShareModal({ questionId, onClose }: { questionId: number; onClose: () => void }) {
  const [copied,       setCopied]       = useState(false);
  const [instaCopied,  setInstaCopied]  = useState(false);
  const shareUrl = typeof window !== "undefined"
    ? `${window.location.origin}/q/${questionId}`
    : `https://openschools.space/q/${questionId}`;

  function copyLink() {
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function openPlatform(platform: typeof SHARE_PLATFORMS[number]) {
    if (platform.getUrl) {
      window.open(platform.getUrl(shareUrl), "_blank", "noopener,noreferrer");
      onClose();
    } else {
      // Instagram has no web share URL — copy the link and tell the user
      copyLink();
      setInstaCopied(true);
      setTimeout(onClose, 1800);
    }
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
        className="rounded-2xl p-5 w-full max-w-xs space-y-4 border border-[var(--card-border)]"
        style={{ background: "var(--dropdown-bg)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[var(--foreground)] flex items-center gap-2">
            <Share2 size={14} className="text-blue-400" /> Share question
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg glass transition-smooth cursor-pointer">
            <X size={14} />
          </button>
        </div>

        {/* Platform buttons */}
        <div className="grid grid-cols-3 gap-2">
          {SHARE_PLATFORMS.map((p) => (
            <button
              key={p.id}
              onClick={() => openPlatform(p)}
              title={p.id === "instagram" ? "Copy link (paste in Instagram)" : `Share on ${p.label}`}
              className="flex flex-col items-center gap-1.5 p-2 rounded-xl transition-smooth cursor-pointer hover:opacity-80"
              style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
            >
              <span style={{ color: p.color }}>{p.icon}</span>
              <span className="text-[9px] text-[var(--muted)] font-medium leading-none">{p.label}</span>
            </button>
          ))}
        </div>

        {/* Instagram feedback */}
        {instaCopied && (
          <p className="text-[11px] text-center text-emerald-400 font-medium">
            Link copied! Open Instagram and paste it.
          </p>
        )}

        {/* Copy link */}
        <div
          className="flex items-center gap-2 rounded-xl px-3 py-2"
          style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
        >
          <span className="flex-1 text-[11px] text-[var(--muted)] truncate">{shareUrl}</span>
          <button
            onClick={copyLink}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium text-white transition-smooth cursor-pointer shrink-0"
            style={{
              background: copied ? "#10B981" : "linear-gradient(to bottom, #3B82F6, #2563EB)",
              border: "1px solid rgba(255,255,255,0.22)",
            }}
          >
            {copied ? <Check size={11} /> : <Link2 size={11} />}
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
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
  const [showShare,  setShowShare]  = useState(false);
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
        <button
          onClick={() => setShowShare(true)}
          className="p-1.5 rounded-lg transition-smooth cursor-pointer text-[var(--muted)] hover:text-blue-400"
          title="Share"
        >
          <Share2 size={14} />
        </button>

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
        {showShare  && <ShareModal  questionId={questionId} onClose={() => setShowShare(false)} />}
        {showReport && <ReportModal questionId={questionId} userId={userId} onClose={() => setShowReport(false)} />}
      </AnimatePresence>
    </>
  );
}
