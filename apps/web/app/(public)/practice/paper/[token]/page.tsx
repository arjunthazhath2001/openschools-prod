"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { use } from "react";
import { Menu, Moon, Sun, Loader2, ChevronLeft, ChevronRight, Heart, MessageCircle, Share2, Flag, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useUser, useClerk } from "@clerk/nextjs";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import QuestionViewer, { type Question } from "../../components/QuestionViewer";
import InteractionBar, { ShareModal, ReportModal } from "../../components/InteractionBar";
import CommentsPanel from "../../components/CommentsPanel";
import AuthGateModal from "../../components/AuthGateModal";
import UserMenu from "../../components/UserMenu";
import SessionTracker from "@/app/components/SessionTracker";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

function useTheme() {
  const [theme, setThemeState] = useState<"dark" | "light">("dark");
  useEffect(() => {
    const saved = (localStorage.getItem("theme") as "dark" | "light") || "dark";
    setThemeState(saved);
    document.documentElement.setAttribute("data-theme", saved);
  }, []);
  const toggle = useCallback(() => {
    const next = theme === "dark" ? "light" : "dark";
    setThemeState(next);
    localStorage.setItem("theme", next);
    document.documentElement.setAttribute("data-theme", next);
  }, [theme]);
  return { theme, toggle };
}

export default function PaperAnswerPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const searchParams = useSearchParams();
  const initialPos = parseInt(searchParams.get("pos") ?? "1", 10);

  const { theme, toggle: toggleTheme } = useTheme();
  const { isSignedIn } = useUser();
  const { signOut } = useClerk();
  const router = useRouter();

  const [questions,    setQuestions]    = useState<Question[]>([]);
  const [index,        setIndex]        = useState(0);
  const [view,         setView]         = useState<"question" | "answer">("answer");
  const [loading,      setLoading]      = useState(true);
  const [paperTitle,   setPaperTitle]   = useState("");
  const [paperSubject, setPaperSubject] = useState("");
  const [error,        setError]        = useState(false);
  const [onlineCount,  setOnlineCount]  = useState(120);

  const [dbUserId,   setDbUserId]   = useState<number | null>(null);
  const [dbUsername, setDbUsername] = useState<string | null>(null);
  const [showAuthGate, setShowAuthGate] = useState(false);

  const mobileLikeInFlight = useRef(false);
  const [mobileLiked,        setMobileLiked]        = useState(false);
  const [mobileShowShare,    setMobileShowShare]    = useState(false);
  const [mobileShowReport,   setMobileShowReport]   = useState(false);
  const [mobileShowComments, setMobileShowComments] = useState(false);
  const [qaHint, setQaHint] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setQaHint(false), 3000);
    return () => clearTimeout(t);
  }, []);

  // Fetch paper questions
  useEffect(() => {
    setLoading(true);
    fetch(`${API}/papers/marketing/${token}`)
      .then((r) => { if (!r.ok) throw new Error("Not found"); return r.json(); })
      .then((data: { title: string; subject: string; questions: Question[] }) => {
        setQuestions(data.questions);
        setPaperTitle(data.title);
        setPaperSubject(data.subject);
        // Jump to requested position (1-based)
        const pos = Math.max(1, Math.min(initialPos, data.questions.length));
        setIndex(pos - 1);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  // Update URL when index changes (so sharing a position works)
  useEffect(() => {
    if (questions.length === 0) return;
    const url = new URL(window.location.href);
    url.searchParams.set("pos", String(index + 1));
    window.history.replaceState(null, "", url.toString());
  }, [index, questions.length]);

  // Session polling
  useEffect(() => {
    if (!isSignedIn || !dbUserId) return;
    const interval = setInterval(async () => {
      let sessionId: string;
      try { sessionId = JSON.parse(localStorage.getItem("openschools_user") ?? "{}").session_id ?? ""; }
      catch { return; }
      if (!sessionId) return;
      try {
        const res = await fetch(`${API}/auth/session-check?user_id=${dbUserId}&session_id=${encodeURIComponent(sessionId)}`);
        const { valid } = await res.json();
        if (!valid) { await signOut(); router.push("/sign-in"); }
      } catch { /* skip */ }
    }, 30000);
    return () => clearInterval(interval);
  }, [isSignedIn, dbUserId, signOut, router]);

  // Read cached user
  useEffect(() => {
    try {
      const cached = localStorage.getItem("openschools_user");
      if (cached) {
        const u = JSON.parse(cached) as { id: number; username: string };
        setDbUserId(u.id);
        setDbUsername(u.username ?? null);
      }
    } catch { /* ignore */ }

    function onUserSync(e: Event) {
      const detail = (e as CustomEvent).detail as { id: number; username: string } | null;
      if (!detail) return;
      setDbUserId(detail.id);
      setDbUsername(detail.username ?? null);
    }
    window.addEventListener("usersync", onUserSync);
    return () => window.removeEventListener("usersync", onUserSync);
  }, []);

  // Fluctuate online count
  useEffect(() => {
    const schedule = () => setTimeout(() => {
      setOnlineCount((n) => Math.min(180, Math.max(100, n + (Math.random() < 0.5 ? 1 : -1) * (1 + Math.floor(Math.random() * 3)))));
      id = schedule();
    }, 2000 + Math.random() * 2000);
    let id = schedule();
    return () => clearTimeout(id);
  }, []);

  const current = questions[index] ?? null;

  // Like status
  useEffect(() => {
    setMobileShowShare(false);
    setMobileShowReport(false);
    setMobileShowComments(false);
    if (!current || !dbUserId) { setMobileLiked(false); return; }
    fetch(`${API}/practice/questions/${current.id}/likes/status?user_id=${dbUserId}`)
      .then((r) => r.json())
      .then((d: { liked: boolean }) => setMobileLiked(d.liked))
      .catch(() => {});
  }, [current?.id, dbUserId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleMobileLike = useCallback(async () => {
    if (!isSignedIn || !dbUserId) { setShowAuthGate(true); return; }
    if (!current || mobileLikeInFlight.current) return;
    mobileLikeInFlight.current = true;
    const next = !mobileLiked;
    setMobileLiked(next);
    try {
      const res  = await fetch(`${API}/practice/questions/${current.id}/like`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: dbUserId }),
      });
      const data = await res.json() as { liked: boolean };
      setMobileLiked(data.liked);
    } catch { /* keep optimistic */ }
    finally { mobileLikeInFlight.current = false; }
  }, [isSignedIn, dbUserId, current, mobileLiked]);

  const handlePrev = useCallback(() => { setIndex((i) => Math.max(0, i - 1)); setView("answer"); }, []);
  const handleNext = useCallback(() => { setIndex((i) => Math.min(questions.length - 1, i + 1)); setView("answer"); }, [questions.length]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowRight" && index < questions.length - 1) handleNext();
      if (e.key === "ArrowLeft"  && index > 0) handlePrev();
      if (e.key === "q" || e.key === "Q") setView("question");
      if (e.key === "a" || e.key === "A") setView("answer");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, questions.length, handleNext, handlePrev]);

  return (
    <div className="flex min-h-screen relative">
      <SessionTracker userId={dbUserId} />

      <main className="flex-1 min-w-0 overflow-x-hidden relative z-10 flex flex-col min-h-screen">

        {/* ── Header ── */}
        <header
          className="sticky top-0 z-30 border-b border-[var(--card-border)] px-5 py-3 flex items-center justify-between"
          style={{
            background: "var(--sidebar-bg)",
            backdropFilter: "blur(20px)",
            paddingTop: "max(0.75rem, env(safe-area-inset-top, 0.75rem))",
          }}
        >
          <div className="flex items-center gap-3">
            {/* Online count */}
            <div
              className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium"
              style={
                theme === "dark"
                  ? { background: "rgba(37,99,235,0.15)", border: "1px solid rgba(59,130,246,0.3)", color: "#93c5fd" }
                  : { background: "rgba(37,99,235,0.08)", border: "1px solid rgba(59,130,246,0.25)", color: "#2563eb" }
              }
            >
              <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
              {onlineCount} online
            </div>

            {/* Paper context badge */}
            {paperTitle && (
              <div
                className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px]"
                style={{ background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.2)", color: "var(--muted)" }}
              >
                <span className="text-blue-400">📄</span>
                <span>{paperSubject || paperTitle}</span>
                {questions.length > 0 && (
                  <span className="text-[var(--muted)]">· Q {index + 1}/{questions.length}</span>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            {current && (
              <div className="hidden md:flex items-center gap-4 text-[var(--muted)]">
                <div className="flex items-center gap-1.5">
                  <kbd className="kbd-key-sm">←</kbd>
                  <kbd className="kbd-key-sm">→</kbd>
                  <span className="text-[11px]">navigate</span>
                </div>
                <div className="w-px h-4 bg-[var(--card-border)]" />
                <div className="flex items-center gap-1.5">
                  <kbd className="kbd-key-sm">Q</kbd>
                  <kbd className="kbd-key-sm">A</kbd>
                  <span className="text-[11px]">toggle Q&amp;A</span>
                </div>
              </div>
            )}

            <Link
              href="/practice"
              className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold transition-smooth"
            >
              Practice More
            </Link>

            <UserMenu />

            <button
              onClick={toggleTheme}
              className="relative flex items-center w-14 h-7 rounded-full cursor-pointer shrink-0"
              style={{
                background:  theme === "dark" ? "rgba(29,78,216,0.12)"  : "rgba(245,158,11,0.10)",
                border:      theme === "dark" ? "1px solid rgba(59,130,246,0.2)" : "1px solid rgba(245,158,11,0.2)",
                boxShadow:   "inset 0 1px 3px rgba(0,0,0,0.25)",
              }}
              aria-label="Toggle theme"
            >
              <Moon size={10} className="absolute left-1.5 text-blue-300 opacity-50" />
              <Sun  size={10} className="absolute right-1.5 text-amber-300 opacity-50" />
              <motion.div
                animate={{ x: theme === "dark" ? 2 : 30 }}
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
                className="absolute w-[22px] h-[22px] rounded-full flex items-center justify-center"
                style={{
                  background:  theme === "dark" ? "#3B82F6" : "#F59E0B",
                  border:      "1px solid rgba(255,255,255,0.18)",
                  boxShadow:   theme === "dark"
                    ? "inset 0 1px 0 rgba(255,255,255,0.18), 0 1px 4px rgba(59,130,246,0.25)"
                    : "inset 0 1px 0 rgba(255,255,255,0.2), 0 1px 4px rgba(245,158,11,0.25)",
                }}
              >
                {theme === "dark" ? <Moon size={11} className="text-white" /> : <Sun size={11} className="text-white" />}
              </motion.div>
            </button>
          </div>
        </header>

        {/* ── Content ── */}
        <div className="flex-1 p-4 md:p-6 pb-28 md:pb-6">
          {loading ? (
            <div className="flex items-center justify-center py-40">
              <Loader2 size={24} className="animate-spin text-blue-400" />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-40 text-center">
              <div className="text-6xl mb-4 opacity-20">📄</div>
              <p className="text-[var(--muted)] text-sm">This paper link is invalid or has expired.</p>
            </div>
          ) : current ? (
            <div className="flex gap-6 max-w-6xl mx-auto w-full">
              <div className="flex-1 min-w-0">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={current.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.25 }}
                  >
                    <QuestionViewer
                      question={current}
                      questionNumber={current.id}
                      isSeen={false}
                      totalCount={questions.length}
                      view={view}
                      onToggle={() => setView((v) => v === "question" ? "answer" : "question")}
                      onPrev={handlePrev}
                      onNext={handleNext}
                      hasPrev={index > 0}
                      hasNext={index < questions.length - 1}
                      nav={
                        <div className="flex items-center gap-1">
                          <InteractionBar questionId={current.id} userId={dbUserId} onAuthRequired={() => setShowAuthGate(true)} />
                          <div className="w-px h-4 bg-[var(--card-border)] mx-1" />
                          <button
                            onClick={handlePrev}
                            disabled={index === 0}
                            className="p-1.5 rounded-lg transition-smooth disabled:opacity-30 cursor-pointer hover:text-blue-400 text-[var(--muted)]"
                          >
                            <ChevronLeft size={16} />
                          </button>
                          <button
                            onClick={handleNext}
                            disabled={index === questions.length - 1}
                            className="p-1.5 rounded-lg transition-smooth disabled:opacity-30 cursor-pointer hover:text-blue-400 text-[var(--muted)]"
                          >
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      }
                    />
                  </motion.div>
                </AnimatePresence>
              </div>

              <aside className="hidden xl:flex xl:flex-col w-80 shrink-0 gap-4 pt-2 sticky top-16 max-h-[calc(100vh-5rem)] overflow-y-auto">
                <CommentsPanel questionId={current.id} username={dbUsername ?? undefined} onAuthRequired={() => setShowAuthGate(true)} />
              </aside>
            </div>
          ) : null}
        </div>
      </main>

      {/* ── Mobile floating dock ── */}
      {current && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-[60] flex md:hidden items-center gap-0.5 p-1.5 rounded-2xl"
          style={{
            bottom:         "calc(env(safe-area-inset-bottom, 0px) + 20px)",
            background:     "rgba(8, 16, 40, 0.97)",
            border:         "1px solid rgba(59, 130, 246, 0.35)",
            backdropFilter: "blur(24px)",
            boxShadow:      "0 8px 32px rgba(0,0,0,0.7), 0 0 0 1px rgba(59,130,246,0.1), inset 0 1px 0 rgba(255,255,255,0.08)",
          }}
        >
          <button onClick={handlePrev} disabled={index === 0}
            className="w-10 h-10 flex items-center justify-center rounded-xl transition-smooth cursor-pointer disabled:opacity-25"
            style={{ background: "var(--card-bg)", color: "var(--foreground)" }}>
            <ChevronLeft size={18} />
          </button>
          <button onClick={handleMobileLike}
            className="w-10 h-10 flex items-center justify-center rounded-xl transition-smooth cursor-pointer"
            style={{ background: "var(--card-bg)", color: mobileLiked ? "#60a5fa" : "var(--muted)" }}>
            <Heart size={16} className={mobileLiked ? "fill-blue-400" : ""} />
          </button>
          <button onClick={() => setMobileShowComments(true)}
            className="w-10 h-10 flex items-center justify-center rounded-xl transition-smooth cursor-pointer"
            style={{ background: "var(--card-bg)", color: "var(--muted)" }}>
            <MessageCircle size={16} />
          </button>
          <div
            className="relative rounded-xl"
            style={qaHint ? { width: 40, height: 40, padding: "1.5px", overflow: "hidden" } : { width: 40, height: 40 }}
          >
            {qaHint && (
              <motion.div
                className="absolute"
                style={{
                  width: "200%", height: "200%", top: "-50%", left: "-50%",
                  background: "conic-gradient(from 0deg, transparent 0%, rgba(255,255,255,0.55) 20%, transparent 40%)",
                }}
                animate={{ rotate: 360 }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
              />
            )}
            <button
              onClick={() => setView("question")}
              className="relative w-full h-full flex items-center justify-center rounded-[9px] text-sm font-bold cursor-pointer"
              style={{ background: view === "question" ? "#2563EB" : "var(--card-bg)", color: view === "question" ? "#fff" : "var(--muted)" }}
            >
              Q
            </button>
          </div>
          <div
            className="relative rounded-xl"
            style={qaHint ? { width: 40, height: 40, padding: "1.5px", overflow: "hidden" } : { width: 40, height: 40 }}
          >
            {qaHint && (
              <motion.div
                className="absolute"
                style={{
                  width: "200%", height: "200%", top: "-50%", left: "-50%",
                  background: "conic-gradient(from 0deg, transparent 0%, rgba(255,255,255,0.55) 20%, transparent 40%)",
                }}
                animate={{ rotate: 360 }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear", delay: 0.5 }}
              />
            )}
            <button
              onClick={() => setView("answer")}
              className="relative w-full h-full flex items-center justify-center rounded-[9px] text-sm font-bold cursor-pointer"
              style={{ background: view === "answer" ? "#2563EB" : "var(--card-bg)", color: view === "answer" ? "#fff" : "var(--muted)" }}
            >
              A
            </button>
          </div>
          <button onClick={() => setMobileShowShare(true)}
            className="w-10 h-10 flex items-center justify-center rounded-xl transition-smooth cursor-pointer"
            style={{ background: "var(--card-bg)", color: "var(--muted)" }}>
            <Share2 size={16} />
          </button>
          <button onClick={() => { if (!isSignedIn) { setShowAuthGate(true); return; } setMobileShowReport(true); }}
            className="w-10 h-10 flex items-center justify-center rounded-xl transition-smooth cursor-pointer"
            style={{ background: "var(--card-bg)", color: "var(--muted)" }}>
            <Flag size={16} />
          </button>
          <button onClick={handleNext} disabled={index === questions.length - 1}
            className="w-10 h-10 flex items-center justify-center rounded-xl transition-smooth cursor-pointer disabled:opacity-25"
            style={{ background: "var(--card-bg)", color: "var(--foreground)" }}>
            <ChevronRight size={18} />
          </button>
        </div>
      )}

      <AnimatePresence>
        {mobileShowShare  && current && <ShareModal  questionId={current.id} onClose={() => setMobileShowShare(false)} />}
        {mobileShowReport && current && <ReportModal questionId={current.id} userId={dbUserId} onClose={() => setMobileShowReport(false)} />}
      </AnimatePresence>

      <AnimatePresence>
        {mobileShowComments && current && (
          <motion.div
            key="mobile-comments"
            className="fixed inset-0 z-50 flex flex-col justify-end md:hidden"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setMobileShowComments(false)}
          >
            <motion.div
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="rounded-t-2xl overflow-hidden"
              style={{ background: "var(--dropdown-bg)", border: "1px solid var(--card-border)", maxHeight: "72vh" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid var(--card-border)" }}>
                <span className="text-sm font-semibold">Discussion</span>
                <button onClick={() => setMobileShowComments(false)} className="p-1 rounded-lg glass cursor-pointer">
                  <X size={14} />
                </button>
              </div>
              <div className="overflow-y-auto" style={{ maxHeight: "calc(72vh - 48px)" }}>
                <CommentsPanel questionId={current.id} username={dbUsername ?? undefined} onAuthRequired={() => setShowAuthGate(true)} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AuthGateModal open={showAuthGate} onClose={() => setShowAuthGate(false)} />
    </div>
  );
}
