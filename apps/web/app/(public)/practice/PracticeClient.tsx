"use client";

import { useEffect, useLayoutEffect, useRef, useState, useCallback } from "react";

// Fires before paint on client, falls back to useEffect on server (SSR no-op).
const useIsoLayout = typeof window !== "undefined" ? useLayoutEffect : useEffect;
import { Menu, Moon, Sun, ChevronLeft, ChevronRight, Heart, MessageCircle, Share2, Flag, X, Search, Lock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useUser, useClerk } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import Link from "next/link";
import FilterSidebar, { type Filters } from "./components/FilterSideBar";
import QuestionViewer, { type Question } from "./components/QuestionViewer";
import VideoPanel from "./components/VideoPanel";
import InteractionBar, { ShareModal, ReportModal } from "./components/InteractionBar";
import CommentsPanel from "./components/CommentsPanel";
import AuthGateModal from "./components/AuthGateModal";
import UserMenu from "./components/UserMenu";
import OnboardingModal from "./components/OnboardingModal";
import InlinePaywall from "./components/InlinePaywall";
import ComboPaywall from "./components/ComboPaywall";
import PracticePageSkeleton from "./components/PracticePageSkeleton";
import SessionTracker from "@/app/components/SessionTracker";
import DebugOverlay from "./components/DebugOverlay";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

const EMPTY_FILTERS: Filters = {
  syllabusId: null, syllabusTitle: null, unitId: null, chapterId: null,
  subtopicId: null, markId: null, typeId: null, examTrack: null,
};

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

export default function PracticeClient() {
  const { theme, toggle: toggleTheme } = useTheme();
  const { isSignedIn } = useUser();
  const { signOut } = useClerk();
  const router = useRouter();
  const [filters, setFilters]         = useState<Filters>(EMPTY_FILTERS);
  const [questions, setQuestions]     = useState<Question[]>([]);
  const [index, setIndex]             = useState(0);
  const [view, setView]               = useState<"question" | "answer">("question");
  const [loading, setLoading]         = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Open sidebar by default on mobile (runs after mount to avoid hydration mismatch).
  useEffect(() => { if (window.innerWidth < 1024) setSidebarOpen(true); }, []);
  const [showAuthGate, setShowAuthGate]       = useState(false);
  const [showPaywallPanel, setShowPaywallPanel] = useState(false);
  // Seen question IDs
  const [viewedIds, setViewedIds] = useState<Set<number>>(new Set());

  // Search by question ID
  const [searchId,    setSearchId]    = useState("");
  const [searchError, setSearchError] = useState(false);

  // Direct question link — set when ?q=<id> is present in the URL
  const [directQId,        setDirectQId]        = useState<number | null>(null);
  const [directSyllabusId, setDirectSyllabusId] = useState<number | null>(null);

  const [freeChapterId, setFreeChapterId] = useState<number | null>(null);
  const [freeUnitId,    setFreeUnitId]   = useState<number | null>(null);


  // Onboarding state
  const [dbUserId, setDbUserId]               = useState<number | null>(null);
  const [dbUsername, setDbUsername]           = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding]   = useState(false);

  useEffect(() => {
    // Read cached user immediately so dbUserId is available even if the
    // usersync event already fired before this component mounted.
    try {
      const cached = localStorage.getItem("openschools_user");
      if (cached) {
        const u = JSON.parse(cached) as { id: number; username: string; onboarding_complete: boolean };
        setDbUserId(u.id);
        setDbUsername(u.username ?? null);
      }
    } catch { /* ignore */ }

    function onUserSync(e: Event) {
      const detail = (e as CustomEvent).detail as { id: number; username: string; onboarding_complete: boolean; role: string } | null;
      if (!detail) return;
      setDbUserId(detail.id);
      setDbUsername(detail.username ?? null);
      if (!detail.onboarding_complete && detail.role !== "ADMIN") setShowOnboarding(true);
    }
    window.addEventListener("usersync", onUserSync);
    return () => window.removeEventListener("usersync", onUserSync);
  }, []);


  // Session polling — every 30 s, verify session still valid.
  // Read session_id INSIDE the callback (not at mount) so that if UserSync
  // re-fires and writes a new session_id to localStorage, the poll uses the
  // fresh value instead of a stale captured one (which would always mismatch).
  useEffect(() => {
    if (!isSignedIn || !dbUserId) return;

    const interval = setInterval(async () => {
      let sessionId: string;
      try { sessionId = JSON.parse(localStorage.getItem("openschools_user") ?? "{}").session_id ?? ""; }
      catch { return; }
      if (!sessionId) return;
      try {
        const res = await fetch(`${API}/auth/session-check?user_id=${dbUserId}&session_id=${encodeURIComponent(sessionId)}`);
        // Guard: on 429 (or any error), res.json() gives {error:"..."}, which
        // destructures to valid=undefined → !valid=true → incorrectly signs the user out.
        if (!res.ok) return;
        const { valid } = await res.json();
        if (!valid) { await signOut(); router.push("/sign-in"); }
      } catch { /* network error — skip */ }
    }, 30000);
    return () => clearInterval(interval);
  }, [isSignedIn, dbUserId, signOut, router]);

  // ── Saved-filters + question-cache restore ────────────────────────────────
  // useIsoLayout fires before the first browser paint so the user never sees
  // the "Select filters" empty state, and cached questions appear instantly.
  useIsoLayout(() => {
    const sp = new URLSearchParams(window.location.search);
    const urlQId   = parseInt(sp.get("q")       ?? "", 10);
    const urlSylId = parseInt(sp.get("syllabus") ?? "", 10);

    // ?q=<id> — load that specific question directly; skip filter restore
    if (Number.isFinite(urlQId) && urlQId > 0) {
      setDirectQId(urlQId);
      const urlSylId2 = parseInt(sp.get("syllabus") ?? "", 10);
      if (Number.isFinite(urlSylId2) && urlSylId2 > 0) setDirectSyllabusId(urlSylId2);
      return;
    }

    const hasUrlSyllabus = Number.isFinite(urlSylId) && urlSylId > 0;

    if (hasUrlSyllabus) {
      // Shared link — bypass localStorage so the recipient always lands on the right subject.
      setFilters({ ...EMPTY_FILTERS, syllabusId: urlSylId });
      return;
    }

    try {
      const raw = localStorage.getItem("openschools_saved_filters");
      if (raw) {
        const saved = JSON.parse(raw) as Filters;
        if (!saved.unitId)    { saved.chapterId = null; saved.subtopicId = null; }
        if (!saved.chapterId) { saved.subtopicId = null; }
        setFilters(saved);
        // If the user saved "All" for unit, mark cascade complete so the fetch
        // fires immediately — otherwise cascadeCompleteRef stays false forever.
        if (!saved.unitId) cascadeCompleteRef.current = true;
      }
    } catch { /* ignore */ }

    // Restore cached questions so content shows immediately while the fresh
    // fetch runs in the background (stale-while-revalidate).
    try {
      const cachedQ = localStorage.getItem("openschools_cached_questions");
      if (cachedQ) {
        const qs = JSON.parse(cachedQ) as Question[];
        if (qs.length > 0) {
          setQuestions(qs);
          setFreeChapterId(qs[0]?.chapter_id ?? null);
        }
      }
    } catch { /* ignore */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Cross-tab sync: when another tab saves filters, mirror them here.
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key !== "openschools_saved_filters" || !e.newValue) return;
      try { setFilters(JSON.parse(e.newValue) as Filters); } catch { /* ignore */ }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const handleSaveFilters = useCallback((f: Filters) => {
    try { localStorage.setItem("openschools_saved_filters", JSON.stringify(f)); } catch { /* ignore */ }
  }, []);


  const current = questions[index] ?? null;

  // ── Mobile dock engagement state ─────────────────────────────────────────
  const mobileLikeInFlight = useRef(false);
  const hasFetchedRef = useRef(false);
  // Tracks the syllabusId that was current when handleFiltersChange last ran,
  // so we can detect syllabus switches without adding filters to the callback deps.
  const syllabusIdRef      = useRef<number | null>(null);
  const freeUnitIdRef      = useRef<number | null>(null);
  const freeChapterIdRef   = useRef<number | null>(null);
  // true only after the cascade's final onChange fires with a non-null unitId.
  // Prevents the "All units" fetch from firing prematurely when onFreeUnitResolved
  // sets freeUnitIdRef early (before chapters are loaded and cascade is complete).
  const cascadeCompleteRef = useRef(false);
  syllabusIdRef.current    = filters.syllabusId;
  freeUnitIdRef.current    = freeUnitId;
  freeChapterIdRef.current = freeChapterId;
  const [mobileLiked,        setMobileLiked]        = useState(false);
  const [mobileLikeCount,    setMobileLikeCount]    = useState(0);
  const [mobileShowShare,    setMobileShowShare]    = useState(false);
  const [mobileShowReport,   setMobileShowReport]   = useState(false);
  const [mobileShowComments, setMobileShowComments] = useState(false);
  const [mobileShowVideos,   setMobileShowVideos]   = useState(false);

  // Fetch like status + count whenever question changes; close open overlays
  useEffect(() => {
    setMobileShowShare(false);
    setMobileShowReport(false);
    setMobileShowComments(false);
    if (!current) { setMobileLiked(false); setMobileLikeCount(0); return; }
    fetch(`${API}/practice/questions/${current.id}/likes/count`)
      .then((r) => r.json())
      .then((d: { count: number }) => setMobileLikeCount(d.count ?? 0))
      .catch(() => {});
    if (!dbUserId) { setMobileLiked(false); return; }
    fetch(`${API}/practice/questions/${current.id}/likes/status?user_id=${dbUserId}`)
      .then((r) => r.json())
      .then((d: { liked: boolean }) => setMobileLiked(d.liked))
      .catch(() => {});
  }, [current?.id, dbUserId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleMobileLike = useCallback(async () => {
    if (!isSignedIn || !dbUserId) { setShowAuthGate(true); return; }
    if (!current) return;
    if (mobileLikeInFlight.current) return;
    mobileLikeInFlight.current = true;
    const next = !mobileLiked;
    setMobileLiked(next);
    setMobileLikeCount((c) => next ? c + 1 : c - 1);
    try {
      const res  = await fetch(`${API}/practice/questions/${current.id}/like`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ user_id: dbUserId }),
      });
      const data = await res.json() as { liked: boolean; count: number };
      setMobileLiked(data.liked);
      setMobileLikeCount(data.count);
    } catch { /* keep optimistic state */ }
    finally { mobileLikeInFlight.current = false; }
  }, [isSignedIn, dbUserId, current, mobileLiked]);

  // Fetch all viewed question IDs once per user load.
  // r.ok guard: a 429 would return { error: "..." }; passing that to new Set()
  // produces a Set with the string "error" instead of question IDs — wrong data
  // silently corrupting the "already seen" tracking. Return [] on error instead.
  useEffect(() => {
    if (!dbUserId) return;
    fetch(`${API}/practice/viewed-ids?user_id=${dbUserId}`)
      .then(async (r) => (r.ok ? (r.json() as Promise<number[]>) : []))
      .then((ids) => setViewedIds(new Set(ids)))
      .catch(() => {});
  }, [dbUserId]);

  // Record a view only when the user opens the Answer tab for a question (fire-and-forget).
  useEffect(() => {
    if (!current || !dbUserId || view !== "answer") return;
    fetch(`${API}/practice/questions/${current.id}/view`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: dbUserId }),
    })
      .then(() => setViewedIds((prev) => { const s = new Set(prev); s.add(current.id); return s; }))
      .catch(() => {});
  }, [current?.id, view, dbUserId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Clear the question cache when the syllabus changes so a stale subject never
  // flashes on the next visit.  Free-tier anchors (freeUnitId / freeChapterId)
  // are reset in handleFiltersChange where the syllabus change is detected
  // synchronously — BEFORE onFreeUnitResolved fires — avoiding the race where
  // the useEffect would wipe a value that onFreeUnitResolved already set.
  useEffect(() => {
    try { localStorage.removeItem("openschools_cached_questions"); } catch { /* ignore */ }
  }, [filters.syllabusId]);

  // Free-tier unit/chapter gating removed — all questions are freely accessible.

  useEffect(() => {
    // Don't fire until a syllabus is chosen — avoids fetching ALL questions on mount.
    if (!filters.syllabusId) {
      setQuestions([]);
      setLoading(false);
      hasFetchedRef.current = false;
      return;
    }

    // Wait for cascade to complete before fetching — prevents a flash of "all questions"
    // before the auto-select lands on unit 1 + chapter 1.
    if (!filters.unitId && !cascadeCompleteRef.current) {
      setLoading(true);
      return;
    }

    // Use filters directly — no free-tier unit fallback.
    // When "All" is selected (unitId null), no unit_id is sent → API returns all questions.
    const effectiveUnitId    = filters.unitId;
    const effectiveChapterId = filters.chapterId;

    const p = new URLSearchParams();
    p.set("is_approved", "true");
    p.set("is_active",   "true");
    p.set("syllabus_id", String(filters.syllabusId));
    if (effectiveUnitId)      p.set("unit_id",             String(effectiveUnitId));
    if (effectiveChapterId)   p.set("chapter_id",          String(effectiveChapterId));
    if (filters.subtopicId)   p.set("subtopic_id",         String(filters.subtopicId));
    if (filters.markId)       p.set("mark_id",             String(filters.markId));
    if (filters.typeId)       p.set("question_type_id",    String(filters.typeId));
    if (filters.examTrack)    p.set("exam_track",          filters.examTrack);

    setLoading(true);
    // WHY the r.ok guard AND the 429-specific path:
    // fetch() resolves even on 429 — without a guard, r.json() returns {error:"..."}, which
    // is stored in `questions` state; the next .map()/.filter() call then crashes with
    // "X.map is not a function". Returning [] is safe but has a side-effect: if we also
    // set hasFetchedRef=true, React renders InlinePaywall ("Free questions coming soon")
    // even though questions DO exist — the server is just rate-limiting us. To avoid that
    // confusion, on 429 we return null, skip the state update, and leave hasFetchedRef=false
    // so the skeleton stays visible (correctly showing "loading") until the rate limit clears.
    fetch(`${API}/questions?${p}`)
      .then(async (r) => {
        if (r.status === 429) return null; // rate-limited — keep skeleton, don't clobber questions
        return r.ok ? (r.json() as Promise<Question[]>) : ([] as Question[]);
      })
      .then((data) => {
        if (data === null) return; // rate-limited — hasFetchedRef stays false, skeleton stays
        if (!Array.isArray(data)) return;
        setQuestions(data);
        setIndex(0);
        setView("question");
        setFreeChapterId((prev) => prev ?? (data[0]?.chapter_id ?? null));
        // Cache for instant restore on next visit.
        try { localStorage.setItem("openschools_cached_questions", JSON.stringify(data)); } catch { /* quota exceeded */ }
        hasFetchedRef.current = true; // Only mark complete when data actually arrived
      })
      .finally(() => setLoading(false));
  }, [filters]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleNext = useCallback(() => {
    if (index >= 9 && !isSignedIn) { setShowAuthGate(true); return; }
    setIndex((i) => i + 1);
    setView("question");
  }, [index, isSignedIn]);

  const handlePrev = useCallback(() => { setIndex((i) => i - 1); setView("question"); }, []);

  const handleFiltersChange = useCallback((newFilters: Filters) => {
    const syllabusChanged = newFilters.syllabusId !== syllabusIdRef.current;

    if (syllabusChanged) {
      cascadeCompleteRef.current = false;
      setFreeUnitId(newFilters.unitId ?? null);
      setFreeChapterId(null);
      setFilters(newFilters);
      return;
    }

    cascadeCompleteRef.current = true;
    setFilters(newFilters);
  }, []);

  const handleSearch = useCallback(async () => {
    const id = parseInt(searchId, 10);
    if (!id || id <= 0) return;
    try {
      const res  = await fetch(`${API}/questions/${id}`);
      const data: Question = await res.json();
      if (!data?.id) { setSearchError(true); setTimeout(() => setSearchError(false), 2000); return; }
      // Show the question immediately.
      setQuestions([data]);
      setIndex(0);
      setView("question");
      setSearchId("");
      // Background: load the full syllabus list so prev/next navigation works.
      if (data.syllabus_id) {
        const p = new URLSearchParams();
        p.set("is_approved", "true");
        p.set("is_active",   "true");
        p.set("syllabus_id", String(data.syllabus_id));
        fetch(`${API}/questions?${p}`)
          .then(async (r) => (r.ok ? r.json() : []))
          .then((list: Question[]) => {
            if (!Array.isArray(list) || list.length === 0) return;
            const idx = list.findIndex((x) => x.id === id);
            setQuestions(list);
            setIndex(idx >= 0 ? idx : 0);
          })
          .catch(() => {});
      }
    } catch { setSearchError(true); setTimeout(() => setSearchError(false), 2000); }
  }, [searchId]);

  // Load a specific question when ?q=<id> is in the URL (shared question link).
  // If ?syllabus=<id> is also present (passed by SharedQuestionClient), skips the
  // single-question fetch entirely and goes straight to the list fetch.
  // Either way the question is shown immediately; the full list loads in background.
  useEffect(() => {
    if (!directQId) return;

    const loadList = (syllabusId: number) => {
      const p = new URLSearchParams();
      p.set("is_approved", "true");
      p.set("is_active",   "true");
      p.set("syllabus_id", String(syllabusId));
      fetch(`${API}/questions?${p}`)
        .then(async (r) => (r.ok ? r.json() : []))
        .then((list: Question[]) => {
          if (!Array.isArray(list) || list.length === 0) return;
          const idx = list.findIndex((x) => x.id === directQId);
          setQuestions(list);
          setIndex(idx >= 0 ? idx : 0);
        })
        .catch(() => {});
    };

    if (directSyllabusId) {
      // syllabus_id already known from URL — fetch the list immediately.
      // Single-question fetch still runs in parallel to populate the question card
      // before the (slower) full list arrives.
      setLoading(true);
      Promise.all([
        fetch(`${API}/questions/${directQId}`).then(async (r) => (r.ok ? r.json() : null)),
        fetch(`${API}/questions?is_approved=true&is_active=true&syllabus_id=${directSyllabusId}`).then(async (r) => (r.ok ? r.json() : [])),
      ])
        .then(([q, list]: [Question, Question[]]) => {
          if (!q?.id) return;
          const idx = (list as Question[]).findIndex((x) => x.id === directQId);
          // If the list already arrived use it; otherwise show single question first.
          if ((list as Question[]).length > 0) {
            setQuestions(list as Question[]);
            setIndex(idx >= 0 ? idx : 0);
          } else {
            setQuestions([q]);
            setIndex(0);
          }
          setView("question");
        })
        .catch(() => {})
        .finally(() => setLoading(false));
      return;
    }

    // No syllabus_id in URL — fetch the question first to get it, show immediately,
    // then load the full list in the background.
    setLoading(true);
    fetch(`${API}/questions/${directQId}`)
      .then((r) => r.json())
      .then((q: Question) => {
        if (!q?.id) return;
        setQuestions([q]);
        setIndex(0);
        setView("question");
        setLoading(false);
        if (q.syllabus_id) loadList(q.syllabus_id);
      })
      .catch(() => { setLoading(false); });
  }, [directQId, directSyllabusId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowRight" && index < questions.length - 1) handleNext();
      if (e.key === "ArrowLeft"  && index > 0)                   handlePrev();
      if (e.key === "q" || e.key === "Q") setView("question");
      if (e.key === "a" || e.key === "A") setView("answer");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, questions.length, handleNext, handlePrev]);

  return (
    <div className="flex min-h-screen relative">
      <SessionTracker userId={dbUserId} />
      <DebugOverlay />

      <FilterSidebar
        filters={filters}
        onChange={handleFiltersChange}
        onSubmit={handleSaveFilters}
        onFreeUnitResolved={(unitId) => setFreeUnitId((prev) => prev ?? unitId)}
        onLeaderboardClick={() => setShowAuthGate(true)}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="flex-1 min-w-0 overflow-x-hidden relative z-10 flex flex-col min-h-screen">

        {/* ── Header ── */}
        <header
          className="sticky top-0 z-30 border-b border-[var(--card-border)] px-5 py-3 flex items-center justify-between relative"
          style={{
            background: "var(--sidebar-bg)",
            backdropFilter: "blur(20px)",
            paddingTop: "max(0.75rem, env(safe-area-inset-top, 0.75rem))",
          }}
        >
          <div className="flex items-center gap-3">
            {/* Hamburger — mobile/tablet only */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl glass transition-smooth cursor-pointer"
            >
              <Menu size={18} />
            </button>

            {/* Logo — mobile/tablet only, sits inline next to hamburger (no overlap) */}
            <Link href="/" className="lg:hidden">
              <img src="https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png" alt="OpenSchools" className="h-7 w-7 object-contain" />
            </Link>

          </div>

          <div className="flex items-center gap-3">
            {/* Search by question ID */}
            <div className="flex items-center gap-1">
              <div className="relative flex items-center">
                <Search size={12} className="absolute left-2 text-[var(--muted)] pointer-events-none" />
                <input
                  type="number"
                  min={1}
                  placeholder="Go to #"
                  value={searchId}
                  onChange={(e) => { setSearchId(e.target.value); setSearchError(false); }}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="pl-6 pr-2 py-1 text-[11px] rounded-lg w-24 focus:outline-none focus:w-28 transition-all"
                  style={{
                    background: searchError ? "rgba(239,68,68,0.10)" : "var(--card-bg)",
                    border:     searchError ? "1px solid rgba(239,68,68,0.4)" : "1px solid var(--card-border)",
                    color:      "var(--foreground)",
                  }}
                />
              </div>
            </div>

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

{/* ── User menu ── */}
            <UserMenu />

            {/* ── Theme toggle ── */}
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
                {theme === "dark"
                  ? <Moon size={11} className="text-white" />
                  : <Sun  size={11} className="text-white" />
                }
              </motion.div>
            </button>
          </div>
        </header>

        {/* ── Content ── */}
        <div className="flex-1 p-4 md:p-6 pb-28 md:pb-6">
          {loading ? (
            <PracticePageSkeleton />
          ) : questions.length === 0 && !hasFetchedRef.current ? (
            <PracticePageSkeleton />
          ) : questions.length === 0 ? (
            <div className="flex items-center justify-center py-8" style={{ minHeight: "calc(100vh - 10rem)" }}>
              <div className="w-full max-w-4xl flex flex-col lg:flex-row gap-6">
                <div className="flex-1">
                  <InlinePaywall
                    syllabusId={filters.syllabusId}
                    syllabusTitle={filters.syllabusTitle ?? undefined}
                    userId={dbUserId}
                  />
                </div>
                <div className="flex-1">
                  <ComboPaywall userId={dbUserId} />
                </div>
              </div>
            </div>
          ) : current ? (
            <div className="flex flex-col gap-4 max-w-6xl mx-auto w-full">
              {/* Unlock button — top-right of practice area */}
              <div className="flex justify-end">
                <button
                  onClick={() => setShowPaywallPanel((p) => !p)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-all"
                  style={{
                    background: showPaywallPanel ? "linear-gradient(to bottom, #3B82F6, #2563EB)" : "var(--card-bg)",
                    border:     showPaywallPanel ? "1px solid rgba(255,255,255,0.18)" : "1px solid var(--card-border)",
                    color:      showPaywallPanel ? "#fff" : "var(--muted)",
                    boxShadow:  showPaywallPanel ? "inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 8px rgba(59,130,246,0.3)" : "none",
                  }}
                >
                  <Lock size={12} />
                  {showPaywallPanel ? "Back to Questions" : "Unlock Subjects"}
                </button>
              </div>

              {showPaywallPanel ? (
                <div className="flex flex-col lg:flex-row gap-6">
                  <div className="flex-1">
                    <InlinePaywall
                      syllabusId={filters.syllabusId}
                      syllabusTitle={filters.syllabusTitle ?? undefined}
                      userId={dbUserId}
                    />
                  </div>
                  <div className="flex-1">
                    <ComboPaywall userId={dbUserId} />
                  </div>
                </div>
              ) : (
            <div className="flex gap-6 w-full">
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
                      isSeen={viewedIds.has(current.id)}
                      totalCount={questions.length}
                      view={view}
                      onToggle={() => setView((v) => v === "question" ? "answer" : "question")}
                      onVideoClick={() => setMobileShowVideos(true)}
                      onPrev={handlePrev}
                      onNext={handleNext}
                      hasPrev={index > 0}
                      hasNext={index < questions.length - 1 || (!isSignedIn && index >= 9)}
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
                            disabled={index === questions.length - 1 && (isSignedIn || index < 9)}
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
                <VideoPanel questionNumber={current.id} />
                <CommentsPanel questionId={current.id} username={dbUsername ?? undefined} userId={dbUserId} onAuthRequired={() => setShowAuthGate(true)} />
              </aside>
            </div>
              )}
            </div>
          ) : null}
        </div>

      </main>

      {/* ── Mobile floating dock (mobile only) ── */}
      {/* Order: ← ❤️ 💬 Q A ↗ 🚩 → */}
      {current && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-[60] flex md:hidden items-center gap-0.5 p-1.5 rounded-2xl"
          style={{
            bottom:    "calc(env(safe-area-inset-bottom, 0px) + 20px)",
            background: "var(--card-solid)",
            border:     "1px solid var(--card-border)",
            boxShadow:  "0 8px 32px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.08)",
          }}
        >
          <button onClick={handlePrev} disabled={index === 0}
            className="w-10 h-10 flex items-center justify-center rounded-xl transition-smooth cursor-pointer disabled:opacity-25"
            style={{ background: "var(--card-bg)", color: "var(--foreground)" }}>
            <ChevronLeft size={18} />
          </button>
          <button onClick={handleMobileLike}
            className="relative w-10 h-10 flex items-center justify-center rounded-xl transition-smooth cursor-pointer"
            style={{ background: "var(--card-bg)", color: mobileLiked ? "#60a5fa" : "var(--muted)" }}>
            <Heart size={16} className={mobileLiked ? "fill-blue-400" : ""} />
            {mobileLikeCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 text-[8px] bg-blue-500 text-white rounded-full w-3 h-3 flex items-center justify-center font-bold leading-none">
                {mobileLikeCount}
              </span>
            )}
          </button>
          <button onClick={() => setMobileShowComments(true)}
            className="w-10 h-10 flex items-center justify-center rounded-xl transition-smooth cursor-pointer"
            style={{ background: "var(--card-bg)", color: "var(--muted)" }}>
            <MessageCircle size={16} />
          </button>
          <button onClick={() => setView("question")}
            className="w-10 h-10 flex items-center justify-center rounded-xl text-sm font-bold transition-smooth cursor-pointer"
            style={{ background: view === "question" ? "#2563EB" : "var(--card-bg)", color: view === "question" ? "#fff" : "var(--muted)" }}>
            Q
          </button>
          <button onClick={() => setView("answer")}
            className="w-10 h-10 flex items-center justify-center rounded-xl text-sm font-bold transition-smooth cursor-pointer"
            style={{ background: view === "answer" ? "#2563EB" : "var(--card-bg)", color: view === "answer" ? "#fff" : "var(--muted)" }}>
            A
          </button>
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
          <button onClick={handleNext} disabled={index === questions.length - 1 && (isSignedIn || index < 9)}
            className="w-10 h-10 flex items-center justify-center rounded-xl transition-smooth cursor-pointer disabled:opacity-25"
            style={{ background: "var(--card-bg)", color: "var(--foreground)" }}>
            <ChevronRight size={18} />
          </button>
        </div>
      )}

      {/* Mobile share / report modals */}
      <AnimatePresence>
        {mobileShowShare  && current && <ShareModal  questionId={current.id} onClose={() => setMobileShowShare(false)} />}
        {mobileShowReport && current && <ReportModal questionId={current.id} userId={dbUserId} onClose={() => setMobileShowReport(false)} />}
      </AnimatePresence>

      {/* Mobile comments bottom sheet */}
      <AnimatePresence>
        {mobileShowComments && current && (
          <motion.div
            key="mobile-comments"
            className="fixed inset-0 z-[70] flex flex-col justify-end md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileShowComments(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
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
              <div className="overflow-y-auto px-4 py-4" style={{ maxHeight: "calc(72vh - 48px)" }}>
                <CommentsPanel questionId={current.id} username={dbUsername ?? undefined} userId={dbUserId} onAuthRequired={() => setShowAuthGate(true)} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile video explanations bottom sheet */}
      <AnimatePresence>
        {mobileShowVideos && current && (
          <motion.div
            key="mobile-videos"
            className="fixed inset-0 z-[70] flex flex-col justify-end md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileShowVideos(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="rounded-t-2xl overflow-hidden"
              style={{ background: "var(--background)", border: "1px solid var(--card-border)" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid var(--card-border)" }}>
                <span className="text-sm font-semibold">Watch Explanations</span>
                <button onClick={() => setMobileShowVideos(false)} className="p-1 rounded-lg glass cursor-pointer">
                  <X size={14} />
                </button>
              </div>
              <div className="p-4">
                <VideoPanel questionNumber={current.id} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AuthGateModal open={showAuthGate} onClose={() => setShowAuthGate(false)} />

{showOnboarding && dbUserId !== null && (
        <OnboardingModal
          userId={dbUserId}
          onComplete={() => setShowOnboarding(false)}
        />
      )}
    </div>
  );
}
