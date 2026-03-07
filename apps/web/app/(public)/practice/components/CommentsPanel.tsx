"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { MessageCircle, CornerDownRight, ChevronDown, ChevronUp, Send, ImagePlus, X, Search, Trash2, ThumbsUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useUser } from "@clerk/nextjs";

const API       = process.env.NEXT_PUBLIC_API_URL       ?? "http://localhost:5000";
const GIPHY_KEY = process.env.NEXT_PUBLIC_GIPHY_API_KEY ?? "";

/* ─── Types ─────────────────────────────────────────────── */
interface Comment {
  id:           number;
  comment_text: string;
  guest_name:   string | null;
  parent_id:    number | null;
  created_at:   string;
  image_url?:   string | null;
  like_count:   number;
  replies?:     Comment[];
}

interface GifResult {
  id:     string;
  title:  string;
  images: {
    fixed_width_downsampled: { url: string };
    fixed_height:            { url: string };
  };
}

/* ─── Helpers ────────────────────────────────────────────── */
function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function Avatar({ name }: { name: string }) {
  const initials = name.trim().slice(0, 2).toUpperCase();
  const colors   = ["from-blue-700 to-sky-300", "from-blue-600 to-blue-300", "from-blue-800 to-sky-400", "from-blue-500 to-sky-200"];
  const color    = colors[name.charCodeAt(0) % colors.length];
  return (
    <div className={`w-6 h-6 rounded-full bg-gradient-to-br ${color} flex items-center justify-center text-[9px] font-bold text-white shrink-0`}>
      {initials}
    </div>
  );
}

/* ─── GifPicker (inline) ─────────────────────────────────── */
function GifPicker({ onSelect }: { onSelect: (url: string) => void }) {
  const [query,   setQuery]   = useState("");
  const [gifs,    setGifs]    = useState<GifResult[]>([]);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  const fetchGifs = useCallback((q: string) => {
    if (!GIPHY_KEY) return;
    setLoading(true);
    const endpoint = q
      ? `https://api.giphy.com/v1/gifs/search?api_key=${GIPHY_KEY}&q=${encodeURIComponent(q)}&limit=24&rating=g`
      : `https://api.giphy.com/v1/gifs/trending?api_key=${GIPHY_KEY}&limit=24&rating=g`;
    fetch(endpoint)
      .then((r) => r.json())
      .then((d) => setGifs(d.data ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchGifs(""); }, [fetchGifs]);

  function onSearch(e: React.ChangeEvent<HTMLInputElement>) {
    const q = e.target.value;
    setQuery(q);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => fetchGifs(q), 400);
  }

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className="overflow-hidden"
    >
      <div className="pt-2 space-y-2">
        {/* Search */}
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--card-border)] glass">
          <Search size={11} className="text-[var(--muted)] shrink-0" />
          <input
            value={query}
            onChange={onSearch}
            placeholder="Search GIFs…"
            autoFocus
            className="flex-1 bg-transparent text-xs text-[var(--foreground)] placeholder-[var(--muted)] outline-none"
          />
        </div>

        {/* Grid */}
        {!GIPHY_KEY ? (
          <p className="text-[10px] text-amber-400 text-center py-2">
            Add <code className="text-blue-300">NEXT_PUBLIC_GIPHY_API_KEY</code> to enable GIFs
          </p>
        ) : loading ? (
          <div className="py-4 flex justify-center">
            <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1 max-h-44 overflow-y-auto">
            {gifs.map((gif) => (
              <button
                key={gif.id}
                onClick={() => onSelect(`https://media.giphy.com/media/${gif.id}/giphy.gif`)}
                className="rounded-lg overflow-hidden cursor-pointer hover:opacity-75 transition-smooth bg-[var(--card-bg)]"
                style={{ aspectRatio: "4/3" }}
              >
                <img
                  src={gif.images.fixed_width_downsampled.url}
                  alt={gif.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </button>
            ))}
            {gifs.length === 0 && (
              <p className="col-span-3 text-[10px] text-[var(--muted)] text-center py-3">No GIFs found</p>
            )}
          </div>
        )}

        <p className="text-[9px] text-[var(--muted)] text-right opacity-50">Powered by GIPHY</p>
      </div>
    </motion.div>
  );
}

/* ─── CommentForm ────────────────────────────────────────── */
function CommentForm({
  questionId, parentId = null, onSubmitted, onCancel, onAuthRequired, placeholder = "Write a comment…", username,
}: {
  questionId: number; parentId?: number | null;
  onSubmitted: () => void; onCancel?: () => void; onAuthRequired?: () => void; placeholder?: string; username?: string;
}) {
  const { isSignedIn } = useUser();
  const [text,      setText]     = useState("");
  const [imageUrl,  setImageUrl] = useState<string | null>(null);
  const [showGifs,  setShowGifs] = useState(false);
  const [submitting, setSub]     = useState(false);
  const [error,      setError]   = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { setImageUrl(reader.result as string); setShowGifs(false); };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  async function submit() {
    if (!isSignedIn) { onAuthRequired?.(); return; }
    if (!text.trim() && !imageUrl) { setError("Comment cannot be empty."); return; }
    setSub(true); setError("");
    try {
      const body: Record<string, unknown> = { comment_text: text.trim() || " " };
      if (username)  body.guest_name = username;
      if (parentId)  body.parent_id  = parentId;
      if (imageUrl)  body.image_url  = imageUrl;
      const res = await fetch(`${API}/practice/questions/${questionId}/comments`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error();
      setText(""); setImageUrl(null); setShowGifs(false); onSubmitted();
    } catch { setError("Could not post. Try again."); }
    finally  { setSub(false); }
  }

  return (
    <div className="space-y-1.5">
      {/* Unified comment box: textarea + action bar inside one border */}
      <div className="rounded-xl glass border border-[var(--card-border)] focus-within:border-blue-500 transition-smooth overflow-hidden">
        {/* Attachment preview */}
        {imageUrl && (
          <div className="relative inline-block px-3 pt-2.5">
            <img src={imageUrl} alt="preview" className="max-h-24 rounded-lg border border-[var(--card-border)] object-contain" />
            <button
              onClick={() => setImageUrl(null)}
              className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-500 flex items-center justify-center cursor-pointer"
            >
              <X size={9} className="text-white" />
            </button>
          </div>
        )}

        {/* Textarea — no border of its own */}
        <textarea
          value={text} onChange={(e) => setText(e.target.value)}
          placeholder={placeholder} rows={4} maxLength={2000}
          className="w-full px-3 pt-2.5 pb-1 text-xs bg-transparent text-[var(--foreground)] placeholder-[var(--muted)] outline-none resize-none"
        />

        {/* Bottom action bar inside the box */}
        <div className="flex items-center justify-between px-2.5 pb-2">
          <div className="flex items-center gap-1">
            <button
              onClick={() => { setShowGifs((v) => !v); }}
              className={`px-2 py-1 rounded-lg text-[9px] font-bold tracking-wide transition-smooth cursor-pointer border ${
                showGifs
                  ? "border-blue-500 text-blue-300 bg-blue-500/10"
                  : "border-transparent text-[var(--muted)] hover:text-blue-300"
              }`}
            >
              GIF
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              className="p-1.5 rounded-lg hover:bg-[var(--card-hover)] transition-smooth cursor-pointer"
              title="Upload image"
            >
              <ImagePlus size={12} className="text-[var(--muted)]" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            {onCancel && (
              <button onClick={onCancel} className="text-[10px] text-[var(--muted)] hover:text-[var(--foreground)] transition-smooth cursor-pointer">
                Cancel
              </button>
            )}
            <button
              onClick={submit} disabled={submitting}
              className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 transition-smooth disabled:opacity-50 cursor-pointer"
            >
              <Send size={12} className="text-white" />
            </button>
          </div>
        </div>
      </div>

      {/* Inline GIF picker */}
      <AnimatePresence>
        {showGifs && (
          <GifPicker onSelect={(url) => { setImageUrl(url); setShowGifs(false); }} />
        )}
      </AnimatePresence>

      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />
      {error && <p className="text-red-400 text-[10px]">{error}</p>}
    </div>
  );
}

/* ─── CommentNode ────────────────────────────────────────── */
function CommentNode({ comment, questionId, onRefresh, onImageClick, username }: {
  comment: Comment; questionId: number; onRefresh: () => void; onImageClick: (url: string) => void; username?: string;
}) {
  const [replying,    setReplying] = useState(false);
  const [showReplies, setShow]     = useState(false);
  const [likes,       setLikes]    = useState(comment.like_count ?? 0);
  const [liked,       setLiked]    = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(`liked_comment_${comment.id}`) === "1";
  });
  const name    = comment.guest_name || "Anonymous";
  const isOwner = !!username && username === comment.guest_name;

  async function handleDelete() {
    if (!username) return;
    await fetch(`${API}/practice/comments/${comment.id}`, {
      method: "DELETE", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guest_name: username }),
    });
    onRefresh();
  }

  async function handleLike() {
    if (liked) return;
    const res = await fetch(`${API}/practice/comments/${comment.id}/like`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setLikes(data.like_count);
      setLiked(true);
      localStorage.setItem(`liked_comment_${comment.id}`, "1");
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex gap-2">
        <Avatar name={name} />
        <div className="flex-1 min-w-0">
          <div className="glass rounded-xl px-2.5 py-2 space-y-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold text-blue-300 truncate">{name}</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[9px] text-[var(--muted)]">{timeAgo(comment.created_at)}</span>
                {isOwner && (
                  <button onClick={handleDelete} className="text-[var(--muted)] hover:text-red-400 transition-colors cursor-pointer" title="Delete">
                    <Trash2 size={10} />
                  </button>
                )}
              </div>
            </div>
            {comment.comment_text.trim() && (
              <p className="text-[11px] text-[var(--foreground)] leading-relaxed whitespace-pre-wrap">{comment.comment_text}</p>
            )}
            {comment.image_url && (
              <img
                src={comment.image_url}
                alt="attachment"
                referrerPolicy="no-referrer"
                className="mt-1 max-h-48 w-full rounded-lg border border-[var(--card-border)] object-contain cursor-pointer"
                onClick={() => onImageClick(comment.image_url!)}
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
              />
            )}
          </div>
          <div className="flex items-center gap-2 mt-1 ml-0.5">
            <button
              onClick={handleLike}
              disabled={liked}
              className={`text-[10px] flex items-center gap-0.5 transition-smooth cursor-pointer ${liked ? "text-blue-400" : "text-[var(--muted)] hover:text-blue-400"}`}
            >
              <ThumbsUp size={9} />
              {likes > 0 && <span>{likes}</span>}
            </button>
            <button
              onClick={() => setReplying((v) => !v)}
              className="text-[10px] text-[var(--muted)] hover:text-blue-400 transition-smooth cursor-pointer flex items-center gap-0.5"
            >
              <CornerDownRight size={9} /> Reply
            </button>
            {(comment.replies?.length ?? 0) > 0 && (
              <button
                onClick={() => setShow((v) => !v)}
                className="text-[10px] text-[var(--muted)] hover:text-blue-400 transition-smooth cursor-pointer flex items-center gap-0.5"
              >
                {showReplies ? <ChevronUp size={9} /> : <ChevronDown size={9} />}
                {comment.replies!.length} {comment.replies!.length === 1 ? "reply" : "replies"}
              </button>
            )}
          </div>

          <AnimatePresence>
            {replying && (
              <motion.div
                key="reply-form"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden mt-1.5"
              >
                <CommentForm
                  questionId={questionId} parentId={comment.id}
                  placeholder={`Reply to ${name}…`}
                  username={username}
                  onSubmitted={() => { setReplying(false); setShow(true); onRefresh(); }}
                  onCancel={() => setReplying(false)}
                />
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {showReplies && (comment.replies?.length ?? 0) > 0 && (
              <motion.div
                key="replies"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden mt-1.5 ml-2 pl-2.5 border-l border-[var(--card-border)] space-y-2"
              >
                {comment.replies!.map((r) => (
                  <CommentNode key={r.id} comment={r} questionId={questionId} onRefresh={onRefresh} onImageClick={onImageClick} username={username} />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

/* ─── CommentsPanel ──────────────────────────────────────── */
export default function CommentsPanel({ questionId, username, onAuthRequired }: { questionId: number; username?: string; onAuthRequired?: () => void }) {
  const [comments,    setComments]    = useState<Comment[]>([]);
  const [count,       setCount]       = useState(0);
  const [loading,     setLoading]     = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const fetchComments = useCallback(async () => {
    setLoading(true);
    try {
      const res  = await fetch(`${API}/practice/questions/${questionId}/comments`);
      const data = await res.json();
      setComments(data);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [questionId]);

  const fetchCount = useCallback(async () => {
    try {
      const res  = await fetch(`${API}/practice/questions/${questionId}/comments/count`);
      const data = await res.json();
      setCount(data.count ?? 0);
    } catch { /* silent */ }
  }, [questionId]);

  useEffect(() => {
    setComments([]);
    fetchCount();
    fetchComments();
  }, [questionId, fetchCount, fetchComments]);

  function onPosted() { fetchComments(); fetchCount(); }

  return (
    <>
      {/* ── Lightbox ── */}
      <AnimatePresence>
        {lightboxUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6"
            style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(6px)" }}
            onClick={() => setLightboxUrl(null)}
          >
            <motion.img
              src={lightboxUrl}
              alt="full size"
              referrerPolicy="no-referrer"
              initial={{ scale: 0.88, opacity: 0 }}
              animate={{ scale: 1,    opacity: 1 }}
              exit={{ scale: 0.88,    opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="max-w-full max-h-full rounded-2xl object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="glass rounded-2xl p-4 space-y-3">
        <p className="text-[10px] uppercase tracking-[0.15em] text-[var(--muted)] font-semibold flex items-center gap-1.5">
          <MessageCircle size={11} />
          Discussion {count > 0 && `(${count})`}
        </p>

        <CommentForm questionId={questionId} username={username} onSubmitted={onPosted} onAuthRequired={onAuthRequired} />

        {loading ? (
          <div className="py-3 flex justify-center">
            <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-3">
            {comments.map((c) => (
              <CommentNode key={c.id} comment={c} questionId={questionId} onRefresh={onPosted} onImageClick={setLightboxUrl} username={username} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
