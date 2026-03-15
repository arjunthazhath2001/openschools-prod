"use client";

import { useEffect, useLayoutEffect, useRef, useState, useCallback } from "react";

// Fires before paint on client, falls back to useEffect on server (SSR no-op).
const useIsoLayout = typeof window !== "undefined" ? useLayoutEffect : useEffect;
import { Menu, Moon, Sun, ChevronLeft, ChevronRight, Heart, MessageCircle, Share2, Flag, X, Search } from "lucide-react";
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
import PracticePageSkeleton from "./components/PracticePageSkeleton";
import SessionTracker from "@/app/components/SessionTracker";

type SubscriptionStatus = {
  free_questions_used:     number;
  has_active_subscription: boolean;
  plan_type:               "SINGLE" | "ALL" | null;
  syllabus_id:             number | null;
};

type SubInfo = {
  planType:   "SINGLE" | "ALL" | null;
  syllabusId: number | null;
};

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

const EMPTY_FILTERS: Filters = {
  syllabusId: null, syllabusTitle: null, unitId: null, chapterId: null,
  subtopicId: null, markId: null, typeId: null, difficultyId: null, examTrack: null,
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

export default function PracticePage() {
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
  const [showAuthGate, setShowAuthGate] = useState(false);
  const [isPaywalled, setIsPaywalled]   = useState(false);
  // Fixed initial value avoids hydration mismatch (Math.random differs server vs client).
  // The fluctuating useEffect below takes over immediately after mount.
  const [onlineCount, setOnlineCount]   = useState(1065);

  // Seen question IDs
  const [viewedIds, setViewedIds] = useState<Set<number>>(new Set());

  // Search by question ID
  const [searchId,    setSearchId]    = useState("");
  const [searchError, setSearchError] = useState(false);

  // Subscription state
  const [freeQuestionsUsed, setFreeQuestionsUsed] = useState(0);
  const [subInfo, setSubInfo]                     = useState<SubInfo>({ planType: null, syllabusId: null });
  // Free tier anchor — locked in once per syllabus selection, never overwritten.
  // Only the first chapter/unit the user lands on is free; everything else is gated.
  const [freeChapterId, setFreeChapterId]         = useState<number | null>(null);
  const [freeUnitId,    setFreeUnitId]            = useState<number | null>(null);


  // Onboarding state
  const [dbUserId, setDbUserId]               = useState<number | null>(null);
  const [dbUsername, setDbUsername]           = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding]   = useState(false);

  // Fetch subscription status once user is known
  const fetchSubStatus = useCallback((uid: number) => {
    fetch(`${API}/subscriptions/status?user_id=${uid}`)
      .then((r) => r.json())
      .then((d: SubscriptionStatus) => {
        setFreeQuestionsUsed(d.free_questions_used);
setSubInfo({ planType: d.plan_type, syllabusId: d.syllabus_id });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    // Read cached user immediately so dbUserId is available even if the
    // usersync event already fired before this component mounted.
    try {
      const cached = localStorage.getItem("openschools_user");
      if (cached) {
        const u = JSON.parse(cached) as { id: number; username: string; onboarding_complete: boolean };
        setDbUserId(u.id);
        setDbUsername(u.username ?? null);
        fetchSubStatus(u.id);
      }
    } catch { /* ignore */ }

    function onUserSync(e: Event) {
      const detail = (e as CustomEvent).detail as { id: number; username: string; onboarding_complete: boolean; role: string } | null;
      if (!detail) return;
      setDbUserId(detail.id);
      setDbUsername(detail.username ?? null);
      fetchSubStatus(detail.id);
      if (!detail.onboarding_complete && detail.role !== "ADMIN") setShowOnboarding(true);
    }
    window.addEventListener("usersync", onUserSync);
    return () => window.removeEventListener("usersync", onUserSync);
  }, [fetchSubStatus]);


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
    try {
      const raw = localStorage.getItem("openschools_saved_filters");
      if (raw) {
        const saved = JSON.parse(raw) as Filters;
        if (!saved.unitId)    { saved.chapterId = null; saved.subtopicId = null; }
        if (!saved.chapterId) { saved.subtopicId = null; }
        setFilters(saved);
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

  // Fluctuate online count every 2–4 s by ±1–3, clamped to 100–180.
  useEffect(() => {
    const tick = () => {
      setOnlineCount((n) => Math.min(1100, Math.max(1000, n + (Math.random() < 0.5 ? 1 : -1) * (1 + Math.floor(Math.random() * 3)))));
    };
    const schedule = () => setTimeout(() => { tick(); id = schedule(); }, 2000 + Math.random() * 2000);
    let id = schedule();
    return () => clearTimeout(id);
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
  const [mobileShowShare,    setMobileShowShare]    = useState(false);
  const [mobileShowReport,   setMobileShowReport]   = useState(false);
  const [mobileShowComments, setMobileShowComments] = useState(false);
  const [mobileShowVideos,   setMobileShowVideos]   = useState(false);

  // Fetch like status whenever question changes; close open overlays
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
    if (!current) return;
    if (mobileLikeInFlight.current) return;
    mobileLikeInFlight.current = true;
    const next = !mobileLiked;
    setMobileLiked(next);
    try {
      const res  = await fetch(`${API}/practice/questions/${current.id}/like`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ user_id: dbUserId }),
      });
      const data = await res.json() as { liked: boolean; count: number };
      setMobileLiked(data.liked);
    } catch { /* keep optimistic state */ }
    finally { mobileLikeInFlight.current = false; }
  }, [isSignedIn, dbUserId, current, mobileLiked]);

  // Fetch all viewed question IDs once per user load.
  useEffect(() => {
    if (!dbUserId) return;
    fetch(`${API}/practice/viewed-ids?user_id=${dbUserId}`)
      .then((r) => r.json())
      .then((ids: number[]) => setViewedIds(new Set(ids)))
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
    setIsPaywalled(false);
    try { localStorage.removeItem("openschools_cached_questions"); } catch { /* ignore */ }
  }, [filters.syllabusId]);

  // When freeUnitId resolves (FilterSidebar units load completes), re-check whether the
  // currently active filter is already gated. Handles saved-filters restore: e.g. user
  // saved Unit 2 — on mount Unit 2 loads first, then units API fires and freeUnitId
  // resolves to Unit 1. In that case, silently reset to the free unit rather than
  // hard-blocking with a paywall (the paywall only appears on explicit navigation).
  useEffect(() => {
    if (freeUnitId === null) return;
    const covered =
      isSignedIn && (
        subInfo.planType === "ALL" ||
        (subInfo.planType === "SINGLE" && subInfo.syllabusId !== null && subInfo.syllabusId === filters.syllabusId)
      );
    if (covered) return;
    const unitGated    = filters.unitId    !== null && filters.unitId    !== freeUnitId;
    const chapterGated = freeChapterId     !== null && filters.chapterId !== null && filters.chapterId !== freeChapterId;
    if (unitGated || chapterGated) {
      // Reset saved filters to the free unit/chapter instead of showing paywall on load.
      setFilters((f) => ({ ...f, unitId: freeUnitId, chapterId: null, subtopicId: null }));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [freeUnitId, freeChapterId]);

  useEffect(() => {
    // Don't fire until a syllabus is chosen — avoids fetching ALL questions on mount.
    if (!filters.syllabusId) {
      setQuestions([]);
      setLoading(false);
      hasFetchedRef.current = false;
      return;
    }

    // Unit cascade still loading — show skeleton until cascade is fully complete.
    // cascadeCompleteRef guards against freeUnitIdRef being set early by
    // onFreeUnitResolved (which fires before chapters load / before the cascade's
    // final onChange call), which would otherwise trigger a premature fetch.
    console.log("[FETCH GUARD] unitId:", filters.unitId, "cascadeComplete:", cascadeCompleteRef.current, "freeUnitId:", freeUnitIdRef.current, "freeChapterId:", freeChapterIdRef.current);
    if (!filters.unitId && (!cascadeCompleteRef.current || !freeUnitIdRef.current)) {
      console.log("[FETCH GUARD] blocked — waiting for cascade/freeUnit");
      setLoading(true);
      return;
    }

    // When "All" is selected, start from unit 1 + chapter 1 (the free starting point).
    const effectiveUnitId    = filters.unitId    ?? freeUnitIdRef.current;
    const effectiveChapterId = filters.chapterId ?? (!filters.unitId ? freeChapterIdRef.current : null);
    console.log("[FETCH] effectiveUnitId:", effectiveUnitId, "effectiveChapterId:", effectiveChapterId, "filters:", JSON.stringify(filters));

    const p = new URLSearchParams();
    p.set("is_approved", "true");
    p.set("is_active",   "true");
    p.set("syllabus_id", String(filters.syllabusId));
    if (effectiveUnitId)      p.set("unit_id",             String(effectiveUnitId));
    if (effectiveChapterId)   p.set("chapter_id",          String(effectiveChapterId));
    if (filters.subtopicId)   p.set("subtopic_id",         String(filters.subtopicId));
    if (filters.markId)       p.set("mark_id",             String(filters.markId));
    if (filters.typeId)       p.set("question_type_id",    String(filters.typeId));
    if (filters.difficultyId) p.set("difficulty_level_id", String(filters.difficultyId));
    if (filters.examTrack)    p.set("exam_track",          filters.examTrack);

    const url = `${API}/questions?${p}`;
    console.log("[FETCH] url:", url);
    setLoading(true);
    fetch(url)
      .then((r) => r.json())
      .then((data: Question[]) => {
        console.log("[FETCH] response count:", data.length);
        setQuestions(data);
        setIndex(0);
        setView("question");
        setFreeChapterId((prev) => prev ?? (data[0]?.chapter_id ?? null));
        // Cache for instant restore on next visit.
        try { localStorage.setItem("openschools_cached_questions", JSON.stringify(data)); } catch { /* quota exceeded */ }
      })
      .finally(() => { setLoading(false); hasFetchedRef.current = true; });
  }, [filters]);

  const handleNext = useCallback(() => {
    // If already showing the inline paywall, don't advance.
    if (isPaywalled) return;

    // Guest gate — prompt sign-up when viewing the 10th question.
    if (index >= 9 && !isSignedIn) { setShowAuthGate(true); return; }

    // Chapter-based paywall for signed-in users:
    // The first chapter in the loaded set is free; anything beyond requires a subscription.
    if (isSignedIn) {
      const nextQ = questions[index + 1];
      if (nextQ && freeChapterId !== null && nextQ.chapter_id !== freeChapterId) {
        const covered =
          subInfo.planType === "ALL" ||
          (subInfo.planType === "SINGLE" && subInfo.syllabusId !== null && subInfo.syllabusId === filters.syllabusId);
        if (!covered) { setIsPaywalled(true); return; }
      }
    }

    setIndex((i) => i + 1);
    setView("question");
  }, [isPaywalled, index, isSignedIn, questions, freeChapterId, subInfo, filters.syllabusId]);

  // Going back always means returning to free content — clear the paywall.
  const handlePrev = useCallback(() => { setIsPaywalled(false); setIndex((i) => i - 1); setView("question"); }, []);

  // Intercepts every filter change from the sidebar.
  // If the user tries to navigate to a unit or chapter beyond the free tier,
  // show the paywall (signed-in) or auth gate (guest) and DO NOT update filters.
  const handleFiltersChange = useCallback((newFilters: Filters) => {
    const syllabusChanged = newFilters.syllabusId !== syllabusIdRef.current;

    if (syllabusChanged) {
      // Subject switched — reset free-tier anchors synchronously so they're
      // ready before onFreeUnitResolved fires (which happens before the cascade
      // calls onChange with the new syllabusId, causing the old useEffect reset
      // to wipe the value that onFreeUnitResolved had just written).
      cascadeCompleteRef.current = false; // new cascade starting
      setFreeUnitId(newFilters.unitId ?? null);
      setFreeChapterId(null);
      setIsPaywalled(false);
      setFilters(newFilters);
      return;
    }

    const covered =
      isSignedIn && (
        subInfo.planType === "ALL" ||
        (subInfo.planType === "SINGLE" && subInfo.syllabusId !== null && subInfo.syllabusId === newFilters.syllabusId)
      );

    if (!covered) {
      const unitGated    = freeUnitId    !== null && newFilters.unitId    !== null && newFilters.unitId    !== freeUnitId;
      const chapterGated = freeChapterId !== null && newFilters.chapterId !== null && newFilters.chapterId !== freeChapterId;

      if (unitGated || chapterGated) {
        // Don't update filters — avoids a wasted questions fetch before showing the gate.
        if (!isSignedIn) {
          setShowAuthGate(true);
        } else {
          setIsPaywalled(true);
        }
        return;
      }
    }
    // Cascade complete (or explicit unit selection) — allow "All" to fall through
    // to unit1 fetch in the questions effect.
    if (newFilters.unitId !== null) cascadeCompleteRef.current = true;
    setIsPaywalled(false);
    setFilters(newFilters);
  }, [isSignedIn, freeUnitId, freeChapterId, subInfo]);

  const handleSearch = useCallback(async () => {
    const id = parseInt(searchId, 10);
    if (!id || id <= 0) return;
    try {
      const res  = await fetch(`${API}/questions/${id}`);
      const data = await res.json();
      if (!data?.id) { setSearchError(true); setTimeout(() => setSearchError(false), 2000); return; }
      setQuestions([data]);
      setIndex(0);
      setView("question");
      setSearchId("");
    } catch { setSearchError(true); setTimeout(() => setSearchError(false), 2000); }
  }, [searchId]);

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

      <FilterSidebar
        filters={filters}
        onChange={handleFiltersChange}
        onSubmit={handleSaveFilters}
        onFreeUnitResolved={(unitId) => { console.log("[FREE UNIT RESOLVED]", unitId); setFreeUnitId((prev) => prev ?? unitId); }}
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

            {/* Online count pill — desktop only (sidebar already shows branding on desktop) */}
            <div
              className="hidden lg:flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium"
              style={
                theme === "dark"
                  ? { background: "rgba(37,99,235,0.12)", border: "1px solid rgba(59,130,246,0.3)", color: "#60a5fa" }
                  : { background: "rgba(37,99,235,0.08)", border: "1px solid rgba(37,99,235,0.25)", color: "#2563eb" }
              }
            >
              <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
              {onlineCount} online
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Search by question ID */}
            <div className="hidden sm:flex items-center gap-1">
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
          ) : isPaywalled ? (
            <div className="max-w-6xl mx-auto w-full">
              <InlinePaywall
                userId={dbUserId}
                syllabusId={filters.syllabusId}
                syllabusTitle={filters.syllabusTitle ?? undefined}
                onSuccess={() => {
                  setIsPaywalled(false);
                  if (dbUserId) fetchSubStatus(dbUserId);
                }}
              />
            </div>
          ) : questions.length === 0 && !hasFetchedRef.current ? (
            <PracticePageSkeleton />
          ) : questions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-40 text-center">
              <p className="text-[var(--muted)] text-sm">No questions found. Try adjusting your filters.</p>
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
                      isSeen={viewedIds.has(current.id)}
                      totalCount={questions.length}
                      view={view}
                      onToggle={() => setView((v) => v === "question" ? "answer" : "question")}
                      onVideoClick={() => setMobileShowVideos(true)}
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
                <VideoPanel questionNumber={current.id} />
                <CommentsPanel questionId={current.id} username={dbUsername ?? undefined} onAuthRequired={() => setShowAuthGate(true)} />
              </aside>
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
            bottom:        "calc(env(safe-area-inset-bottom, 0px) + 20px)",
            background:    "var(--sidebar-bg)",
            border:        "1px solid var(--card-border)",
            backdropFilter:"blur(24px)",
            boxShadow:     "0 8px 32px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.08)",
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
          <button onClick={handleNext} disabled={index === questions.length - 1}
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
                <CommentsPanel questionId={current.id} username={dbUsername ?? undefined} onAuthRequired={() => setShowAuthGate(true)} />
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
