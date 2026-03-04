"use client";

import { useEffect, useRef, useState } from "react";
import { Heart, Share2, Flag, X, Link2, Check } from "lucide-react";
import { motion, AnimatePresence, useAnimation } from "framer-motion";
import { useUser } from "@clerk/nextjs";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

const REPORT_TYPES = ["Wrong Answer", "Incorrect Question", "Duplicate", "Irrelevant", "Other"];

/* ─── ReportModal ────────────────────────────────────────── */
export function ReportModal({ questionId, userId, onClose }: { questionId: number; userId?: number | null; onClose: () => void }) {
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
function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
    </svg>
  );
}

function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
    </svg>
  );
}

function ClassroomIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
      <path d="M12 0C5.383 0 0 5.383 0 12s5.383 12 12 12 12-5.383 12-12S18.617 0 12 0zm6 17.04c0 .323-.26.584-.584.584H6.584A.584.584 0 016 17.04V6.96c0-.323.26-.584.584-.584h10.832c.323 0 .584.26.584.584v10.08zM12 7.2a1.8 1.8 0 100 3.6 1.8 1.8 0 000-3.6zm0 5.04c-2.16 0-3.6.9-3.6 1.8v.36h7.2v-.36c0-.9-1.44-1.8-3.6-1.8z"/>
    </svg>
  );
}

function DiscordIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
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
    id: "telegram",
    label: "Telegram",
    color: "#26A5E4",
    icon: <TelegramIcon />,
    getUrl: (url: string) => `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent("Check this question on OpenSchools")}`,
  },
  {
    id: "classroom",
    label: "Classroom",
    color: "#4CAF50",
    icon: <ClassroomIcon />,
    getUrl: (url: string) => `https://classroom.google.com/share?url=${encodeURIComponent(url)}`,
  },
  {
    id: "discord",
    label: "Discord",
    color: "#5865F2",
    icon: <DiscordIcon />,
    getUrl: null, // no web share URL — copy link instead
  },
] as const;

export function ShareModal({ questionId, onClose }: { questionId: number; onClose: () => void }) {
  const [copied,    setCopied]    = useState(false);
  const [appCopied, setAppCopied] = useState<string | null>(null);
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
      copyLink();
      setAppCopied(platform.label);
      setTimeout(onClose, 1800);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.88)", backdropFilter: "blur(10px)" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 16 }}
        animate={{ scale: 1,   opacity: 1, y: 0 }}
        exit={{ scale: 0.9,    opacity: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className="rounded-3xl p-6 max-w-sm w-full"
        style={{
          background: "#0d0d0d",
          border:     "1px solid rgba(255,255,255,0.10)",
          boxShadow:  "0 32px 80px rgba(0,0,0,0.6)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Share2 size={15} className="text-blue-400" /> Share question
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-500 hover:text-white transition-colors cursor-pointer">
            <X size={16} />
          </button>
        </div>

        {/* Platform buttons */}
        <div className="grid grid-cols-5 gap-2 mb-4">
          {SHARE_PLATFORMS.map((p) => (
            <button
              key={p.id}
              onClick={() => openPlatform(p)}
              title={!p.getUrl ? `Copy link (paste in ${p.label})` : `Share on ${p.label}`}
              className="flex flex-col items-center gap-2 py-3 px-1 rounded-2xl transition-all cursor-pointer hover:opacity-75"
              style={{ background: "#111", border: "1px solid rgba(255,255,255,0.08)" }}
            >
              <span style={{ color: p.color }}>{p.icon}</span>
              <span className="text-[9px] text-gray-500 font-medium leading-none">{p.label}</span>
            </button>
          ))}
        </div>

        {/* App copy feedback */}
        {appCopied && (
          <p className="text-[11px] text-center text-emerald-400 font-medium mb-3">
            Link copied! Open {appCopied} and paste it.
          </p>
        )}

        {/* Copy link bar */}
        <div
          className="flex items-center gap-2 rounded-2xl px-3 py-2"
          style={{ background: "#111", border: "1px solid rgba(255,255,255,0.08)" }}
        >
          <span className="flex-1 text-[11px] text-gray-500 truncate">{shareUrl}</span>
          <button
            onClick={copyLink}
            className="flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-medium text-white shrink-0 cursor-pointer"
            style={{
              background: copied ? "#10B981" : "linear-gradient(to bottom, #3B82F6, #2563EB)",
              border:    "1px solid rgba(255,255,255,0.18)",
              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18)",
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
  const likeInFlight = useRef(false);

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
    if (likeInFlight.current) return;
    likeInFlight.current = true;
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
    finally { likeInFlight.current = false; }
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
