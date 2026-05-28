"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, X, Trophy, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Inter } from "next/font/google";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import Dropdown from "./Dropdown";

const inter = Inter({ subsets: ["latin"], weight: ["700"] });

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

// ── Types ────────────────────────────────────────────────────────────────────

type Syllabus = {
  id:                      number;
  title:                   string;
  institution_id:          number;
  board_id:                number | null;
  state_id:                number | null;
  grade_id:                number | null;
  affiliated_university_id:number | null;
  program_id:              number | null;
  specialization_id:       number | null;
  semester_id:             number | null;
  competitive_exam_id:     number | null;
  exam_level_id:           number | null;
  exam_paper_id:           number | null;
  subject_id:              number;
  has_exam_tracks:         boolean;
  subject:                 { name: string };
  board:                   { name: string } | null;
  state:                   { name: string } | null;
  grade:                   { name: string } | null;
  affiliated_university:   { name: string } | null;
  program:                 { name: string } | null;
  specialization:          { name: string } | null;
  semester:                { number: number } | null;
  competitive_exam:        { name: string } | null;
  exam_level:              { name: string } | null;
  exam_paper:              { name: string } | null;
};

type AllowedMark = { id: number; is_active: boolean; mark: { id: number; value: number } };
type Option      = { id: number; name?: string; level?: string; value?: number };

type InstitutionType = "school" | "college" | "competitive" | "";

export type Filters = {
  syllabusId:    number | null;
  syllabusTitle: string | null; // carried so paywall can show the subject name
  unitId:        number | null;
  chapterId:     number | null;
  subtopicId:    number | null;
  markId:        number | null;
  typeId:        number | null;
  examTrack:     "BASIC" | "STANDARD" | null;
};

type Props = {
  filters:              Filters;
  onChange:             (f: Filters) => void;
  onSubmit?:            (f: Filters) => void;
  onFreeUnitResolved?:  (unitId: number | null) => void;
  onLeaderboardClick?:  () => void;
  open:                 boolean;
  onClose:              () => void;
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function unique<T>(arr: T[], key: (t: T) => string | number) {
  const seen = new Set<string | number>();
  return arr.filter((item) => {
    const k = key(item);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// ── Section label ─────────────────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] uppercase tracking-[0.15em] text-[var(--muted)] font-semibold pt-1">{children}</p>
  );
}

// ── Cloudflare Turnstile widget ───────────────────────────────────────────────
// Uses the test site key by default (always passes). Replace
// NEXT_PUBLIC_TURNSTILE_SITE_KEY in your .env with the production key
// obtained from dash.cloudflare.com → Turnstile → Add site.

const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "1x00000000000000000000AA";

function TurnstileWidget({ onVerify }: { onVerify: () => void }) {
  const containerRef  = useRef<HTMLDivElement>(null);
  // Store widget ID in a React ref rather than the DOM's dataset attribute.
  // When React unmounts this component, containerRef.current is set to null
  // before the useEffect cleanup runs — making dataset["widgetId"] unreachable.
  // The ref survives unmount and lets cleanup reliably call turnstile.remove().
  const widgetIdRef   = useRef<string | null>(null);
  const onVerifyRef   = useRef(onVerify);
  onVerifyRef.current = onVerify;

  useEffect(() => {
    // Inject the Cloudflare Turnstile script once per page load
    if (!document.querySelector("script[data-cf-turnstile]")) {
      const s                   = document.createElement("script");
      s.src                     = "https://challenges.cloudflare.com/turnstile/v0/api.js";
      s.async                   = true;
      s.dataset["cfTurnstile"]  = "1";
      document.head.appendChild(s);
    }

    // Poll until the script has initialised, then render the widget into the container
    const poll = setInterval(() => {
      const ts = (window as any).turnstile;
      if (ts && containerRef.current && !widgetIdRef.current) {
        clearInterval(poll);
        const id = ts.render(containerRef.current, {
          sitekey:  TURNSTILE_SITE_KEY,
          callback: () => onVerifyRef.current(),
          theme:    "dark",
        });
        widgetIdRef.current = id ?? null;
      }
    }, 100);

    return () => {
      clearInterval(poll);
      // widgetIdRef persists after the DOM element is removed, so this cleanup
      // runs reliably even when containerRef.current is already null.
      // Turnstile auto-removes the widget after its callback fires, so wrap in
      // try/catch to suppress the "Cannot find Widget" warning in that case.
      const id = widgetIdRef.current;
      if (id) {
        try { (window as any).turnstile?.remove(id); } catch { /* already auto-removed by Turnstile */ }
        widgetIdRef.current = null;
      }
    };
  }, []);

  return <div ref={containerRef} />;
}

// ── Sidebar content ───────────────────────────────────────────────────────────

function SidebarContent({ filters, onChange, onSubmit, onFreeUnitResolved, onLeaderboardClick, onClose, isMobile }: Props & { isMobile: boolean }) {
  const { isSignedIn } = useUser();
  const router = useRouter();
  // Keeps a current-render snapshot of filters so async callbacks can spread them without stale closure issues.
  const filtersRef = useRef(filters);
  filtersRef.current = filters;
  // Tracks pending auto-select cascade (unit → chapter) after default syllabus is auto-chosen.
  const autoSelectRef = useRef({
    pendingUnit:       false,
    pendingChapter:    false,
    autoSyllabusId:    null as number | null,
    autoSyllabusTitle: null as string | null,
    autoUnitId:        null as number | null,
  });
  // ── Remote data ──
  const [allSyllabi, setAllSyllabi]     = useState<Syllabus[]>([]);
  const [allBoards,  setAllBoards]      = useState<{ id: number; name: string }[]>([]);
  const [allStates,  setAllStates]      = useState<{ id: number; name: string }[]>([]);
  const [allGrades,  setAllGrades]      = useState<{ id: number; name: string }[]>([]);
  const [allSubjects,setAllSubjects]    = useState<{ id: number; name: string }[]>([]);
  const [allCompExams,      setAllCompExams]      = useState<{ id: number; name: string }[]>([]);
  const [allUniversities,   setAllUniversities]   = useState<{ id: number; name: string }[]>([]);
  const [allInstitutions,   setAllInstitutions]   = useState<{ id: number; name: string }[]>([]);
  const [allPrograms,       setAllPrograms]       = useState<{ id: number; name: string }[]>([]);
  const [allCollegeSemesters,setAllCollegeSemesters] = useState<{ id: number; number: number }[]>([]);
  const [collegeSpecs,      setCollegeSpecs]      = useState<{ id: number; name: string }[]>([]);
  const [units, setUnits]               = useState<Option[]>([]);
  const [chapters, setChapters]         = useState<Option[]>([]);
  const [subtopics, setSubtopics]       = useState<Option[]>([]);
  const [allowedMarks, setAllowedMarks] = useState<AllowedMark[]>([]);
  const [types, setTypes]               = useState<Option[]>([]);

  // ── Cascading UI state ──
  const [instType,           setInstType]           = useState<InstitutionType>("");
  const [boardId,            setBoardId]            = useState<number | null>(null);
  const [stateId,            setStateId]            = useState<number | null>(null);
  const [gradeId,            setGradeId]            = useState<number | null>(null);
  // College-specific cascade
  const [collegeInstTypeId,  setCollegeInstTypeId]  = useState<number | null>(null);
  const [collegeProgramId,   setCollegeProgramId]   = useState<number | null>(null);
  const [collegeSpecId,      setCollegeSpecId]      = useState<number | null>(null);
  const [collegeSemesterId,  setCollegeSemesterId]  = useState<number | null>(null);
  // Competitive-specific cascade
  const [competitiveExamLevels, setCompetitiveExamLevels] = useState<{ id: number; name: string }[]>([]);
  const [competitiveExamPapers, setCompetitiveExamPapers] = useState<{ id: number; name: string }[]>([]);
  const [competitiveLevelId,    setCompetitiveLevelId]    = useState<number | null>(null);
  const [competitivePaperId,    setCompetitivePaperId]    = useState<number | null>(null);
  const [syllabusId,         setSyllabusId]         = useState<number | null>(null);
  const [internalUnitId,     setInternalUnitId]     = useState<number | null>(null);
  const [selectedSubjectId,  setSelectedSubjectId]  = useState<string>("");
  const [hasExamTracks,      setHasExamTracks]      = useState(false);
  // Incremented to force units re-fetch when same syllabusId is re-selected (no state change → no effect re-run otherwise).
  const [unitsFetchKey,      setUnitsFetchKey]      = useState(0);
  const hasExamTracksRef = useRef(false);
  hasExamTracksRef.current = hasExamTracks;

  // ── Rate-limit gate ──
  const [rateLimited, setRateLimited] = useState(false);
  // Stored so the CAPTCHA success handler can retry the same call without a full re-mount
  const retryFilterInitRef = useRef<() => void>(() => {});

  // ── Save-button feedback ──
  const [saved, setSaved] = useState(false);

  // ── Load static data (single cached endpoint instead of 11 separate calls) ──
  useEffect(() => {
    // Version-based filter migration: bump FILTER_VERSION whenever the default
    // pre-fill changes so returning users get the new default instead of stale
    // saved filters from a previous default (e.g. old "Class 12 Economics").
    const FILTER_VERSION = "v5-class12-english";
    try {
      if (localStorage.getItem("openschools_filter_version") !== FILTER_VERSION) {
        localStorage.removeItem("openschools_saved_filters");
        localStorage.setItem("openschools_filter_version", FILTER_VERSION);
      }
    } catch { /* ignore */ }

    function loadFilterInit() {
      fetch(`${API}/filter-init`)
        .then(async (r) => {
          // Guard: if the server returns an error status (most commonly 429 Too Many Requests),
          // bail out BEFORE destructuring — undefined properties crash `.filter()` calls below.
          if (!r.ok) {
            if (r.status === 429) setRateLimited(true);
            return;
          }
          const { syllabi: s, boards: b, states: st, grades: g, subjects: sub,
                  competitiveExams: ce, universities: uni, institutions: inst, programs: prog, semesters: sem } = await r.json();
          setRateLimited(false);
          setAllSyllabi(s);
          setAllBoards(b);
          setAllStates(st);
          // Grades 6–12 only
          setAllGrades(
            (g as { id: number; name: string }[]).filter((gr) => {
              const n = parseInt(gr.name.match(/\d+/)?.[0] ?? "0", 10);
              return n >= 6 && n <= 12;
            })
          );
          setAllSubjects(sub);
          setAllCompExams(ce);
          setAllUniversities(uni);
          setAllInstitutions(inst);
          setAllPrograms(prog);
          setAllCollegeSemesters(sem);

          // ── Auto-select CBSE → Class 12 → English on first visit (no saved filters) ──
          // ── OR restore sidebar dropdowns from saved filters (e.g. arriving via PracticeLink) ──
          // ── OR restore from ?syllabus=<id> URL param (shared links) ──
          try {
            const urlSylId = parseInt(new URLSearchParams(window.location.search).get("syllabus") ?? "", 10);
            const hasUrlSyllabus = Number.isFinite(urlSylId) && urlSylId > 0;

            if (hasUrlSyllabus) {
              // Shared link — cascade sidebar dropdowns and arm auto-select so unit1+chapter1 are chosen.
              const syl = (s as Syllabus[]).find((x) => x.id === urlSylId);
              if (syl) {
                const type: InstitutionType =
                  syl.competitive_exam_id      !== null ? "competitive"
                  : syl.affiliated_university_id !== null ? "college"
                  : "school";
                setInstType(type);
                if (type === "school") {
                  if (syl.board_id) setBoardId(syl.board_id);
                  if (syl.grade_id) setGradeId(syl.grade_id);
                }
                setSyllabusId(syl.id);
                setHasExamTracks(syl.has_exam_tracks);
                setSelectedSubjectId(syl.subject_id.toString());
                autoSelectRef.current.pendingUnit       = true;
                autoSelectRef.current.autoSyllabusId    = syl.id;
                autoSelectRef.current.autoSyllabusTitle = syl.title;
              }
            } else if (!localStorage.getItem("openschools_saved_filters")) {
              const bArr = b as { id: number; name: string }[];
              const sArr = s as Syllabus[];
              const gArr = (g as { id: number; name: string }[]).filter((gr) => {
                const n = parseInt(gr.name.match(/\d+/)?.[0] ?? "0", 10);
                return n >= 6 && n <= 12;
              });
              const cbse    = bArr.find((x) => x.name.toUpperCase() === "CBSE");
              const class12 = gArr.find((gr) => parseInt(gr.name.match(/\d+/)?.[0] ?? "0", 10) === 12);
              if (cbse && class12) {
                const engSyl = sArr.find((syl) =>
                  syl.board_id === cbse.id &&
                  syl.grade_id === class12.id &&
                  syl.state_id === null &&
                  syl.subject.name.toLowerCase() === "english"
                );
                if (engSyl) {
                  setInstType("school");
                  setBoardId(cbse.id);
                  setGradeId(class12.id);
                  setSyllabusId(engSyl.id);
                  setHasExamTracks(engSyl.has_exam_tracks);
                  setSelectedSubjectId(engSyl.subject_id.toString());
                  autoSelectRef.current.pendingUnit       = true;
                  autoSelectRef.current.autoSyllabusId    = engSyl.id;
                  autoSelectRef.current.autoSyllabusTitle = engSyl.title;
                  // Don't call onChange yet — wait for full cascade (unit + chapter) to complete.
                }
              }
            } else {
              // Saved filters exist — restore sidebar dropdown state so the UI reflects
              // the current selection (e.g. when arriving via a PracticeLink on an SEO page).
              const savedSylId = filtersRef.current.syllabusId;
              if (savedSylId !== null) {
                const syl = (s as Syllabus[]).find((x) => x.id === savedSylId);
                if (syl) {
                  const type: InstitutionType =
                    syl.competitive_exam_id      !== null ? "competitive"
                    : syl.affiliated_university_id !== null ? "college"
                    : "school";
                  setInstType(type);
                  if (type === "school") {
                    if (syl.board_id) setBoardId(syl.board_id);
                    if (syl.grade_id) setGradeId(syl.grade_id);
                  }
                  setSyllabusId(syl.id);
                  setHasExamTracks(syl.has_exam_tracks);
                  setSelectedSubjectId(syl.subject_id.toString());
                  // Set internalUnitId so units/chapters load for display — no cascade (pendingUnit stays false).
                  if (filtersRef.current.unitId) setInternalUnitId(filtersRef.current.unitId);
                }
              }
            }
          } catch { /* localStorage unavailable — skip auto-select */ }
        })
        .catch(() => {});
    }

    retryFilterInitRef.current = loadFilterInit;
    loadFilterInit();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Load college specializations when program chosen ──
  // r.ok guard: fetch() resolves even on 429 — without the check, r.json() gives
  // { error: "..." }, setCollegeSpecs stores an object, and the Dropdown's
  // .map() call on that object crashes with "X.map is not a function".
  useEffect(() => {
    if (instType !== "college" || !collegeProgramId) { setCollegeSpecs([]); return; }
    fetch(`${API}/higher-education/public/specializations?program_id=${collegeProgramId}`)
      .then(async (r) => (r.ok ? r.json() : [])).then(setCollegeSpecs);
  }, [collegeProgramId, instType]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Load exam levels when competitive exam chosen ──
  // Same r.ok guard — see college specializations comment above.
  useEffect(() => {
    if (instType !== "competitive" || !boardId) { setCompetitiveExamLevels([]); setCompetitiveExamPapers([]); return; }
    fetch(`${API}/competitive-exams/public/levels?exam_id=${boardId}`)
      .then(async (r) => (r.ok ? r.json() : [])).then(setCompetitiveExamLevels).catch(() => setCompetitiveExamLevels([]));
  }, [boardId, instType]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Load exam papers when competitive exam or level chosen ──
  // Same r.ok guard — see college specializations comment above.
  useEffect(() => {
    if (instType !== "competitive" || !boardId) { setCompetitiveExamPapers([]); return; }
    const url = competitiveLevelId
      ? `${API}/competitive-exams/public/papers?exam_id=${boardId}&level_id=${competitiveLevelId}`
      : `${API}/competitive-exams/public/papers?exam_id=${boardId}`;
    fetch(url).then(async (r) => (r.ok ? r.json() : [])).then(setCompetitiveExamPapers).catch(() => setCompetitiveExamPapers([]));
  }, [boardId, competitiveLevelId, instType]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Auto-select English when grade is chosen (school) ──
  useEffect(() => {
    if (instType !== "school" || !boardId || !gradeId || !allSyllabi.length) return;
    // Skip if a syllabus is already selected (filter-init or restore cascade already handled it).
    if (syllabusId !== null) return;
    // Find English syllabus for this board+grade; fall back to first available subject.
    const candidates = allSyllabi.filter((s) =>
      s.board_id === boardId && s.grade_id === gradeId &&
      (stateId ? s.state_id === stateId : s.state_id === null)
    );
    const englishSyl = candidates.find((s) => s.subject.name.toLowerCase() === "english") ?? candidates[0] ?? null;
    if (!englishSyl) return;
    setSyllabusId(englishSyl.id);
    setHasExamTracks(englishSyl.has_exam_tracks);
    setSelectedSubjectId(englishSyl.subject_id.toString());
    autoSelectRef.current.pendingUnit       = true;
    autoSelectRef.current.autoSyllabusId    = englishSyl.id;
    autoSelectRef.current.autoSyllabusTitle = englishSyl.title;
    // Don't call onChange yet — wait for full cascade (unit + chapter) to complete.
  }, [gradeId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Load units when syllabus known ──
  // AbortController cancels the in-flight request when syllabusId changes, preventing a
  // stale unit list from an old syllabus from triggering the pendingUnit auto-select.
  useEffect(() => {
    if (!syllabusId) { setUnits([]); setTypes([]); setAllowedMarks([]); return; }
    const ac = new AbortController();
    fetch(`${API}/academic/units?syllabus_id=${syllabusId}`, { signal: ac.signal })
      .then(async (r) => (r.ok ? r.json() : []))
      .then((u) => {
        setUnits(u);
        onFreeUnitResolved?.(u[0]?.id ?? null);
        // Auto-select first unit if this load was triggered by the default auto-selection.
        // Guard: autoSyllabusId must match the syllabusId this effect closed over — prevents
        // a stale response for the old syllabus (e.g. English auto-cascade) from hijacking the
        // cascade when the user has already switched to a different subject (e.g. Mathematics).
        if (
          autoSelectRef.current.pendingUnit &&
          autoSelectRef.current.autoSyllabusId === syllabusId &&
          (u as Option[]).length > 0
        ) {
          autoSelectRef.current.pendingUnit    = false;
          autoSelectRef.current.pendingChapter = true;
          const firstUnit = (u as Option[])[0]!;
          autoSelectRef.current.autoUnitId = Number(firstUnit.id);
          setInternalUnitId(Number(firstUnit.id));
          // Don't call onChange yet — wait for chapter cascade to complete.
        }
      }).catch(() => {});
    return () => ac.abort();
  }, [syllabusId, unitsFetchKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Load available types and marks for the current scope ──
  // Scoped to unit/chapter when set; falls back to full syllabus list when "All" is selected.
  // Resets typeId/markId in filters if the selected value is no longer available.
  useEffect(() => {
    if (!syllabusId) { setTypes([]); setAllowedMarks([]); return; }
    const ac = new AbortController();
    const { signal } = ac;
    const unitPart    = filters.unitId    ? `&unit_id=${filters.unitId}`       : "";
    const chapterPart = filters.chapterId ? `&chapter_id=${filters.chapterId}` : "";
    const hasScope    = !!filters.unitId || !!filters.chapterId;
    const typesUrl = hasScope
      ? `${API}/questions/types/available?syllabus_id=${syllabusId}${unitPart}${chapterPart}`
      : `${API}/questions/types?syllabus_id=${syllabusId}`;
    const marksUrl = hasScope
      ? `${API}/questions/marks/available?syllabus_id=${syllabusId}${unitPart}${chapterPart}`
      : `${API}/academic/syllabus-allowed-marks?syllabus_id=${syllabusId}`;
    Promise.all([
      fetch(typesUrl, { signal }).then(async (r) => (r.ok ? r.json() : [])),
      fetch(marksUrl, { signal }).then(async (r) => (r.ok ? r.json() : [])),
    ]).then(([t, m]) => {
      setTypes(t as Option[]);
      const marks: AllowedMark[] = hasScope
        ? (m as { id: number; value: number }[]).map((mk) => ({ id: mk.id, is_active: true, mark: { id: mk.id, value: mk.value } }))
        : (m as AllowedMark[]).filter((x) => x.is_active);
      setAllowedMarks(marks);
      // Reset any stale selections in a single onChange call.
      const typeIds = new Set((t as Option[]).map((x) => x.id));
      const markIds = new Set(marks.map((x) => x.mark.id));
      const cur = filtersRef.current;
      const nextTypeId = cur.typeId !== null && !typeIds.has(cur.typeId) ? null : cur.typeId;
      const nextMarkId = cur.markId !== null && !markIds.has(cur.markId) ? null : cur.markId;
      if (nextTypeId !== cur.typeId || nextMarkId !== cur.markId) {
        onChange({ ...cur, typeId: nextTypeId, markId: nextMarkId });
      }
    }).catch(() => {});
    return () => ac.abort();
  }, [syllabusId, filters.unitId, filters.chapterId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Load chapters when unit chosen ──
  // Uses internalUnitId (not filters.unitId) so the auto-select cascade can load chapters
  // without triggering intermediate question fetches in the parent.
  useEffect(() => {
    if (!internalUnitId) { setChapters([]); setSubtopics([]); return; }
    const ac = new AbortController();
    fetch(`${API}/academic/chapters?unit_id=${internalUnitId}`, { signal: ac.signal })
      .then(async (r) => (r.ok ? r.json() : []))
      .then((data: Option[]) => {
        setChapters(data);
        // Auto-select first chapter if this load was triggered by the default auto-selection.
        // Call onChange exactly once here with syllabus + unit + chapter all resolved.
        if (
          autoSelectRef.current.pendingChapter &&
          data.length > 0 &&
          internalUnitId === autoSelectRef.current.autoUnitId &&
          (filtersRef.current.syllabusId === null || filtersRef.current.syllabusId === autoSelectRef.current.autoSyllabusId)
        ) {
          autoSelectRef.current.pendingChapter = false;
          onChange({
            syllabusId:    autoSelectRef.current.autoSyllabusId,
            syllabusTitle: autoSelectRef.current.autoSyllabusTitle,
            unitId:        autoSelectRef.current.autoUnitId,
            chapterId:     Number(data[0]!.id),
            subtopicId: null, markId: null, typeId: null,
            examTrack: hasExamTracksRef.current ? "BASIC" : null,
          });
        }
      })
      .catch(() => {});
    return () => ac.abort();
  }, [internalUnitId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Load subtopics when chapter chosen ──
  useEffect(() => {
    if (!filters.chapterId) { setSubtopics([]); return; }
    const ac = new AbortController();
    fetch(`${API}/academic/subtopics?chapter_id=${filters.chapterId}`, { signal: ac.signal })
      .then(async (r) => (r.ok ? r.json() : [])).then(setSubtopics).catch(() => {});
    return () => ac.abort();
  }, [filters.chapterId]);

  // ── Sync internalUnitId from external filters ──
  // Handles manual unit selection and saved-filter restore. During auto-select cascade,
  // filters.unitId stays null (we don't call onChange mid-cascade), so this doesn't interfere.
  useEffect(() => {
    setInternalUnitId(filters.unitId);
  }, [filters.unitId]);

  // ── Restore cascade state from saved filters ──
  // When allSyllabi loads and filters already have a syllabusId (e.g. restored from
  // localStorage on page load) but the cascade dropdowns are still empty, derive and
  // populate instType / boardId / stateId / gradeId automatically.
  useEffect(() => {
    if (allSyllabi.length === 0 || !filters.syllabusId || instType !== "") return;
    const found = allSyllabi.find((s) => s.id === filters.syllabusId);
    if (!found) return;
    setSyllabusId(found.id);
    setHasExamTracks(found.has_exam_tracks);
    setSelectedSubjectId(found.subject_id.toString());
    // If restored filters have no unit (e.g. subject was changed but page reloaded before
    // cascade completed), arm the auto-cascade so units fetch will pick it up.
    if (!filters.unitId) {
      autoSelectRef.current.pendingUnit       = true;
      autoSelectRef.current.pendingChapter    = false;
      autoSelectRef.current.autoSyllabusId    = found.id;
      autoSelectRef.current.autoSyllabusTitle = found.title;
      autoSelectRef.current.autoUnitId        = null;
    }
    if (found.competitive_exam_id !== null) {
      setInstType("competitive");
      setBoardId(found.competitive_exam_id);
      setCompetitiveLevelId(found.exam_level_id ?? null);
      setCompetitivePaperId(found.exam_paper_id ?? null);
    } else if (found.affiliated_university_id !== null) {
      setInstType("college");
      setBoardId(found.affiliated_university_id);
      setCollegeInstTypeId(found.institution_id);
      setCollegeProgramId(found.program_id ?? null);
      setCollegeSpecId(found.specialization_id ?? null);
      setCollegeSemesterId(found.semester_id ?? null);
    } else {
      setInstType("school");
      setBoardId(found.board_id ?? null);
      setStateId(found.state_id ?? null);
      setGradeId(found.grade_id ?? null);
    }
  }, [allSyllabi, filters.syllabusId, instType]);

  // ── Derived lists ──
  const schoolSyllabi      = allSyllabi.filter((s) => s.board_id !== null);
  const collegeSyllabi     = allSyllabi.filter((s) => s.affiliated_university_id !== null);
  const competitiveSyllabi = allSyllabi.filter((s) => s.competitive_exam_id !== null);

  // Boards — all active boards (independent of syllabi so every board is always visible)
  const boards = allBoards.map((b) => ({ value: b.id.toString(), label: b.name }));

  // Universities — fetched independently so all active universities appear even without syllabi
  const universities = allUniversities.map((u) => ({ value: u.id.toString(), label: u.name }));

  // Competitive exams — fetched independently so all active exams appear even without syllabi
  const competitiveExams = allCompExams.map((e) => ({ value: e.id.toString(), label: e.name }));

  // A board is "national" if it has at least one syllabus with state_id = null
  // (e.g. CBSE, ICSE — curriculum is state-agnostic).
  // Any board without such syllabi (state boards, or boards with no syllabi yet)
  // needs a State selection so the user can identify which state board they mean.
  const boardHasNationalSyllabi = boardId
    ? schoolSyllabi.some((s) => s.board_id === boardId && s.state_id === null)
    : false;

  // For state boards: use all states from the geography API.
  // For national boards: derive from existing syllabi (handles the rare case where
  // a national board also has state-specific variants in the DB).
  const statesForBoard = boardId && instType === "school"
    ? boardHasNationalSyllabi
      ? unique(
          schoolSyllabi.filter((s) => s.board_id === boardId && s.state !== null),
          (s) => s.state_id!,
        ).map((s) => ({ value: s.state_id!.toString(), label: s.state!.name }))
      : allStates.map((s) => ({ value: s.id.toString(), label: s.name }))
    : [];
  const isStateRequired = statesForBoard.length > 0;

  // Grades — all grades 6–12 (independent of syllabi); only visible once board (+state) chosen
  const gradesForBoard = (boardId && instType === "school" && (!isStateRequired || stateId !== null))
    ? allGrades.map((g) => ({ value: g.id.toString(), label: g.name }))
    : [];

  // Subjects — derived from syllabi for all institution types so only subjects with actual
  // content for the selected board/state/grade combination are shown.
  const subjectsForSelection = (() => {
    if (instType === "school") {
      if (!boardId || !gradeId) return [];
      const filtered = schoolSyllabi.filter((s) =>
        s.board_id === boardId &&
        s.grade_id === gradeId &&
        (stateId ? s.state_id === stateId : s.state_id === null)
      );
      return unique(filtered, (s) => s.subject_id).map((s) => ({ value: s.subject_id.toString(), label: s.subject.name }));
    } else if (instType === "college") {
      if (!boardId || !collegeInstTypeId || !collegeProgramId || !collegeSpecId || !collegeSemesterId) return [];
      return unique(
        collegeSyllabi.filter((s) =>
          s.affiliated_university_id === boardId &&
          s.institution_id === collegeInstTypeId &&
          s.program_id === collegeProgramId &&
          s.specialization_id === collegeSpecId &&
          s.semester_id === collegeSemesterId
        ),
        (s) => s.subject_id,
      ).map((s) => ({ value: s.subject_id.toString(), label: s.subject.name }));
    } else if (instType === "competitive") {
      if (!boardId) return [];
      if (competitiveExamLevels.length > 0 && !competitiveLevelId) return [];
      if (competitiveExamPapers.length > 0 && !competitivePaperId) return [];
      let filtered = competitiveSyllabi.filter((s) => s.competitive_exam_id === boardId);
      if (competitiveLevelId) filtered = filtered.filter((s) => s.exam_level_id === competitiveLevelId);
      if (competitivePaperId) filtered = filtered.filter((s) => s.exam_paper_id === competitivePaperId);
      return unique(filtered, (s) => s.subject_id).map((s) => ({ value: s.subject_id.toString(), label: s.subject.name }));
    }
    return [];
  })();

  // ── Filter set helper ──
  function set(key: keyof Filters, value: number | null) {
    const next = { ...filters, [key]: value };
    if (key === "unitId")    { next.chapterId = null; next.subtopicId = null; }
    if (key === "chapterId") { next.subtopicId = null; }
    onChange(next);
  }

  // ── When subject is selected, find the matching syllabus ──
  function onSubjectSelect(subjectIdStr: string) {
    if (!subjectIdStr && instType === "school" && boardId && gradeId) {
      // "All" chosen while board+grade are set → auto-select English (or first available subject)
      const candidates = allSyllabi.filter((s) =>
        s.board_id === boardId && s.grade_id === gradeId &&
        (stateId ? s.state_id === stateId : s.state_id === null)
      );
      const fallback = candidates.find((s) => s.subject.name.toLowerCase() === "english") ?? candidates[0] ?? null;
      if (fallback) { onSubjectSelect(fallback.subject_id.toString()); return; }
    }
    setSelectedSubjectId(subjectIdStr);
    if (!subjectIdStr) {
      setSyllabusId(null);
      onChange({ ...filters, syllabusId: null, syllabusTitle: null, unitId: null, chapterId: null, subtopicId: null, markId: null, typeId: null });
      return;
    }
    const subjectId = Number(subjectIdStr);
    let candidates = allSyllabi.filter((s) => s.subject_id === subjectId);
    if (instType === "school")       candidates = candidates.filter((s) => s.board_id === boardId && (!isStateRequired || !stateId || s.state_id === stateId) && (!gradeId || s.grade_id === gradeId));
    if (instType === "college")      candidates = candidates.filter((s) => s.affiliated_university_id === boardId && s.institution_id === collegeInstTypeId && s.program_id === collegeProgramId && s.specialization_id === collegeSpecId && s.semester_id === collegeSemesterId);
    if (instType === "competitive")  candidates = candidates.filter((s) => s.competitive_exam_id === boardId && (!competitiveLevelId || s.exam_level_id === competitiveLevelId) && (!competitivePaperId || s.exam_paper_id === competitivePaperId));
    const found = candidates[0] ?? null;

    // ── Same subject re-selected (syllabusId won't change → useEffect won't re-fire) ──
    if (found && found.id === syllabusId) {
      if (filters.unitId !== null) {
        // Cascade already ran and unit is set — keep everything as-is (avoid resetting to "no unit").
        return;
      }
      // Cascade never completed — kick it off by bumping the fetch key.
      autoSelectRef.current.pendingUnit       = true;
      autoSelectRef.current.pendingChapter    = false;
      autoSelectRef.current.autoSyllabusId    = found.id;
      autoSelectRef.current.autoSyllabusTitle = found.title;
      autoSelectRef.current.autoUnitId        = null;
      setUnitsFetchKey((k) => k + 1);
      return;
    }

    setSyllabusId(found?.id ?? null);
    setHasExamTracks(found?.has_exam_tracks ?? false);
    setInternalUnitId(null); // Immediately abort any in-progress chapter cascade for the old syllabus
    if (found) {
      autoSelectRef.current.pendingUnit       = true;
      autoSelectRef.current.pendingChapter    = false; // Reset — new cascade starting
      autoSelectRef.current.autoSyllabusId    = found.id;
      autoSelectRef.current.autoSyllabusTitle = found.title;
      autoSelectRef.current.autoUnitId        = null;
    }
    onChange({
      syllabusId:    found?.id    ?? null,
      syllabusTitle: found?.title ?? null,
      unitId:        null,
      chapterId:     null,
      subtopicId:    null,
      markId:        null,
      typeId:        null,
      examTrack:     found?.has_exam_tracks ? "BASIC" : null,
    });
  }

  // Current subject shown in the dropdown
  const currentSubjectId = selectedSubjectId;

  // ── Reset — re-applies CBSE → Class 12 → English default ──
  function resetAll() {
    setInstType(""); setBoardId(null); setStateId(null); setGradeId(null);
    setCollegeInstTypeId(null); setCollegeProgramId(null); setCollegeSpecId(null); setCollegeSemesterId(null);
    setCompetitiveExamLevels([]); setCompetitiveExamPapers([]); setCompetitiveLevelId(null); setCompetitivePaperId(null);
    setSyllabusId(null); setSelectedSubjectId(""); setHasExamTracks(false);

    const cbse    = allBoards.find((x) => x.name.toUpperCase() === "CBSE");
    const class12 = allGrades.find((gr) => parseInt(gr.name.match(/\d+/)?.[0] ?? "0", 10) === 12);
    if (cbse && class12) {
      const engSyl = allSyllabi.find((syl) =>
        syl.board_id === cbse.id &&
        syl.grade_id === class12.id &&
        syl.state_id === null &&
        syl.subject.name.toLowerCase() === "english"
      );
      if (engSyl) {
        setInstType("school");
        setBoardId(cbse.id);
        setGradeId(class12.id);
        setSyllabusId(engSyl.id);
        setHasExamTracks(engSyl.has_exam_tracks);
        setSelectedSubjectId(engSyl.subject_id.toString());
        autoSelectRef.current.pendingUnit       = true;
        autoSelectRef.current.autoSyllabusId    = engSyl.id;
        autoSelectRef.current.autoSyllabusTitle = engSyl.title;
        return;
      }
    }
    onChange({ syllabusId: null, syllabusTitle: null, unitId: null, chapterId: null, subtopicId: null, markId: null, typeId: null, examTrack: null });
  }

  const activeCount = [filters.syllabusId, filters.unitId, filters.chapterId, filters.markId].filter(Boolean).length;

  // ── Second-level label ──
  const boardLabel = instType === "school" ? "Board" : instType === "college" ? "Affiliated University" : instType === "competitive" ? "Exam" : "Board";
  const boardOptions = instType === "school" ? boards : instType === "college" ? universities : competitiveExams;
  const boardValue   = boardId?.toString() ?? "";

  return (
    <div className="flex flex-col h-full">

      {/* ── Rate-limit gate ── */}
      {/* Desktop: full-screen modal so the user can't miss it */}
      {rateLimited && !isMobile && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/85 backdrop-blur-sm">
          <div
            className="w-full max-w-sm mx-4 rounded-2xl p-8 text-center shadow-2xl"
            style={{ background: "#0d1117", border: "1px solid rgba(239,68,68,0.35)" }}
          >
            <p className="text-4xl mb-3">🚦</p>
            <h2 className="text-lg font-bold text-white mb-2">Too Many Requests</h2>
            <p className="text-gray-400 text-sm leading-relaxed mb-6">
              You&apos;re navigating too quickly. Verify you&apos;re human to continue&nbsp;practicing.
            </p>
            <div className="flex justify-center">
              <TurnstileWidget
                onVerify={() => {
                  setRateLimited(false);
                  // Small pause before retrying: an immediate retry almost always hits the
                  // same 429 because the rate-limit window hasn't rolled over yet.
                  // 1.5 s is enough for in-flight requests to settle without feeling slow.
                  setTimeout(() => retryFilterInitRef.current(), 1500);
                }}
              />
            </div>
          </div>
        </div>
      )}
      {/* Mobile: inline banner inside the drawer */}
      {rateLimited && isMobile && (
        <div className="mx-3 mt-3 px-4 py-3 rounded-xl text-center" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)" }}>
          <p className="text-red-400 text-xs font-semibold mb-1">Too many requests</p>
          <p className="text-gray-500 text-xs">Please wait a moment, then close and re-open the sidebar.</p>
        </div>
      )}

      {/* ── Shimmer keyframe (stroke only) ── */}
      <style>{`
        @keyframes stroke-shimmer {
          0%   { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
        .dashboard-stroke {
          background: linear-gradient(
            90deg,
            rgba(255,255,255,0.25),
            rgba(255,255,255,0.90),
            rgba(255,255,255,0.25)
          );
          background-size: 200% auto;
          animation: stroke-shimmer 2s linear infinite;
          border-radius: 13px;
        }
      `}</style>

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--card-border)]">
        <Link href="/" className="flex items-center gap-2">
          <img
            src="https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png"
            alt="OpenSchools logo"
            className="h-8 w-8 object-contain shrink-0"
          />
          <span className={`${inter.className} text-sm font-bold text-[var(--foreground)]`}>
            OpenSchools
          </span>
        </Link>
        <div className="flex items-center gap-1">
          {isMobile && (
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[var(--card-hover)] transition-smooth cursor-pointer">
              <X size={16} className="text-[var(--muted)]" />
            </button>
          )}
        </div>
      </div>

      {/* Leaderboard CTA */}
      <div className="px-3 pt-3 pb-1">
        <div className="dashboard-stroke p-[1px] rounded-xl">
          <button
            type="button"
            onClick={() => {
              if (isSignedIn) {
                router.push("/dashboard/leaderboard");
              } else {
                onLeaderboardClick?.();
              }
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-[11px] text-[13px] font-semibold text-white cursor-pointer"
            style={{ background: "linear-gradient(to bottom, #3B82F6, #2563EB)" }}
          >
            <Trophy size={14} className="shrink-0" />
            Leaderboard
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className={`flex-1 overflow-y-auto px-4 py-3 space-y-2 ${isMobile ? "pb-28" : ""}`}>

        {/* ── CURRICULUM ── */}
        <SectionLabel>Curriculum</SectionLabel>

        {/* 1. Institution type */}
        <Dropdown
          label="Institution"
          placeholder="Select..."
          value={instType}
          options={[
            { value: "school",      label: "School" },
            { value: "college",     label: "College" },
            { value: "competitive", label: "Competitive Exam" },
          ]}
          onChange={(v) => {
            setInstType(v as InstitutionType);
            setBoardId(null); setGradeId(null);
            setCollegeInstTypeId(null); setCollegeProgramId(null); setCollegeSpecId(null); setCollegeSemesterId(null);
            setCompetitiveExamLevels([]); setCompetitiveExamPapers([]); setCompetitiveLevelId(null); setCompetitivePaperId(null);
            setSyllabusId(null); setSelectedSubjectId("");
            onChange({ syllabusId: null, syllabusTitle: null, unitId: null, chapterId: null, subtopicId: null, markId: null, typeId: null, examTrack: null });
          }}
        />

        {/* 2. Board / Affiliated University / Exam */}
        <Dropdown
          label={boardLabel}
          value={boardValue}
          options={boardOptions}
          disabled={instType === ""}
          onChange={(v) => {
            const id = v ? Number(v) : null;
            setBoardId(id); setStateId(null); setGradeId(null);
            setCollegeInstTypeId(null); setCollegeProgramId(null); setCollegeSpecId(null); setCollegeSemesterId(null);
            setCompetitiveLevelId(null); setCompetitivePaperId(null);
            setSyllabusId(null); setSelectedSubjectId("");
            onChange({ syllabusId: null, syllabusTitle: null, unitId: null, chapterId: null, subtopicId: null, markId: null, typeId: null, examTrack: null });
          }}
        />

        {/* Competitive cascade: Level → Paper */}
        {instType === "competitive" && competitiveExamLevels.length > 0 && (
          <Dropdown
            label="Level"
            value={competitiveLevelId?.toString() ?? ""}
            options={competitiveExamLevels.map((l) => ({ value: l.id.toString(), label: l.name }))}
            disabled={!boardId}
            onChange={(v) => {
              const id = v ? Number(v) : null;
              setCompetitiveLevelId(id); setCompetitivePaperId(null);
              setSyllabusId(null); setSelectedSubjectId("");
              onChange({ syllabusId: null, syllabusTitle: null, unitId: null, chapterId: null, subtopicId: null, markId: null, typeId: null, examTrack: null });
            }}
          />
        )}
        {instType === "competitive" && competitiveExamPapers.length > 0 && (
          <Dropdown
            label="Paper"
            value={competitivePaperId?.toString() ?? ""}
            options={competitiveExamPapers.map((p) => ({ value: p.id.toString(), label: p.name }))}
            disabled={!boardId || (competitiveExamLevels.length > 0 && !competitiveLevelId)}
            onChange={(v) => {
              const id = v ? Number(v) : null;
              setCompetitivePaperId(id);
              setSyllabusId(null); setSelectedSubjectId("");
              onChange({ syllabusId: null, syllabusTitle: null, unitId: null, chapterId: null, subtopicId: null, markId: null, typeId: null, examTrack: null });
            }}
          />
        )}

        {/* College cascade: Programme Type → Programme → Specialization → Semester */}
        {instType === "college" && (<>
          <Dropdown
            label="Programme Type"
            value={collegeInstTypeId?.toString() ?? ""}
            options={allInstitutions.map((i) => ({ value: i.id.toString(), label: i.name }))}
            disabled={!boardId}
            onChange={(v) => {
              const id = v ? Number(v) : null;
              setCollegeInstTypeId(id); setCollegeProgramId(null); setCollegeSpecId(null); setCollegeSemesterId(null);
              setSyllabusId(null); setSelectedSubjectId("");
              onChange({ syllabusId: null, syllabusTitle: null, unitId: null, chapterId: null, subtopicId: null, markId: null, typeId: null, examTrack: null });
            }}
          />
          <Dropdown
            label="Programme"
            value={collegeProgramId?.toString() ?? ""}
            options={allPrograms.map((p) => ({ value: p.id.toString(), label: p.name }))}
            disabled={!collegeInstTypeId}
            onChange={(v) => {
              const id = v ? Number(v) : null;
              setCollegeProgramId(id); setCollegeSpecId(null); setCollegeSemesterId(null);
              setSyllabusId(null); setSelectedSubjectId("");
              onChange({ syllabusId: null, syllabusTitle: null, unitId: null, chapterId: null, subtopicId: null, markId: null, typeId: null, examTrack: null });
            }}
          />
          <Dropdown
            label="Specialization"
            value={collegeSpecId?.toString() ?? ""}
            options={collegeSpecs.map((s) => ({ value: s.id.toString(), label: s.name }))}
            disabled={!collegeProgramId}
            onChange={(v) => {
              const id = v ? Number(v) : null;
              setCollegeSpecId(id); setCollegeSemesterId(null);
              setSyllabusId(null); setSelectedSubjectId("");
              onChange({ syllabusId: null, syllabusTitle: null, unitId: null, chapterId: null, subtopicId: null, markId: null, typeId: null, examTrack: null });
            }}
          />
          <Dropdown
            label="Semester"
            value={collegeSemesterId?.toString() ?? ""}
            options={allCollegeSemesters.map((s) => ({ value: s.id.toString(), label: `Semester ${s.number}` }))}
            disabled={!collegeSpecId}
            onChange={(v) => {
              const id = v ? Number(v) : null;
              setCollegeSemesterId(id);
              setSyllabusId(null); setSelectedSubjectId("");
              onChange({ syllabusId: null, syllabusTitle: null, unitId: null, chapterId: null, subtopicId: null, markId: null, typeId: null, examTrack: null });
            }}
          />
        </>)}

        {/* 2b. State — only for boards with state-differentiated syllabi (e.g. State Board) */}
        {isStateRequired && (
          <Dropdown
            label="State"
            value={stateId?.toString() ?? ""}
            options={statesForBoard}
            disabled={!boardId}
            onChange={(v) => {
              const id = v ? Number(v) : null;
              setStateId(id); setGradeId(null); setSyllabusId(null); setSelectedSubjectId("");
              onChange({ syllabusId: null, syllabusTitle: null, unitId: null, chapterId: null, subtopicId: null, markId: null, typeId: null, examTrack: null });
            }}
          />
        )}

        {/* 3. Class — only relevant for school */}
        {instType === "school" && (
          <Dropdown
            label="Class"
            value={gradeId?.toString() ?? ""}
            options={gradesForBoard}
            disabled={!boardId || (isStateRequired && !stateId)}
            onChange={(v) => {
              const id = v ? Number(v) : null;
              setGradeId(id); setSyllabusId(null); setSelectedSubjectId("");
              onChange({ syllabusId: null, syllabusTitle: null, unitId: null, chapterId: null, subtopicId: null, markId: null, typeId: null, examTrack: null });
            }}
          />
        )}

        {/* 4. Subject */}
        <Dropdown
          label="Subject"
          value={currentSubjectId}
          options={subjectsForSelection}
          disabled={
            instType === "school"      ? (!boardId || !gradeId) :
            instType === "college"     ? (!boardId || !collegeInstTypeId || !collegeProgramId || !collegeSpecId || !collegeSemesterId) :
            instType === "competitive" ? (!boardId || (competitiveExamLevels.length > 0 && !competitiveLevelId) || (competitiveExamPapers.length > 0 && !competitivePaperId)) :
            !boardId
          }
          onChange={onSubjectSelect}
        />

        {/* ── TOPIC ── */}
        <SectionLabel>Topic</SectionLabel>

        <Dropdown
          label="Unit"
          value={filters.unitId?.toString() ?? ""}
          options={units.map((u) => ({ value: u.id.toString(), label: u.name ?? "" }))}
          disabled={!syllabusId}
          onChange={(v) => set("unitId", v ? Number(v) : null)}
        />

        <Dropdown
          label="Chapter"
          value={filters.chapterId?.toString() ?? ""}
          options={chapters.map((c) => ({ value: c.id.toString(), label: c.name ?? "" }))}
          disabled={!filters.unitId}
          onChange={(v) => set("chapterId", v ? Number(v) : null)}
        />

        {/* ── QUESTION ── */}
        <SectionLabel>Question</SectionLabel>

        {hasExamTracks && syllabusId && (
          <Dropdown
            label="Exam Track"
            value={filters.examTrack ?? ""}
            options={[
              { value: "BASIC",    label: "Basic" },
              { value: "STANDARD", label: "Standard" },
            ]}
            onChange={(v) => {
              const next = { ...filters, examTrack: (v || null) as "BASIC" | "STANDARD" | null };
              onChange(next);
            }}
          />
        )}

        <Dropdown
          label="Marks"
          value={filters.markId?.toString() ?? ""}
          options={allowedMarks.map((m) => ({ value: m.mark.id.toString(), label: `${m.mark.value}M` }))}
          disabled={!syllabusId}
          onChange={(v) => set("markId", v ? Number(v) : null)}
        />

        <Dropdown
          label="Question Type"
          value={filters.typeId?.toString() ?? ""}
          options={types.map((t) => ({ value: t.id.toString(), label: t.name ?? "" }))}
          disabled={!syllabusId}
          onChange={(v) => set("typeId", v ? Number(v) : null)}
        />

        {/* ── Save Filters button ── */}
        {filters.syllabusId && onSubmit && (
          <button
            onClick={() => {
              onSubmit(filters);
              setSaved(true);
              setTimeout(() => setSaved(false), 1800);
              if (isMobile) onClose();
            }}
            className="w-full mt-1 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer flex items-center justify-center gap-2 transition-all"
            style={{
              background: saved
                ? "linear-gradient(to bottom, #16a34a, #15803d)"
                : "linear-gradient(to bottom, #3B82F6, #2563EB)",
              border:    "1px solid rgba(255,255,255,0.18)",
              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 6px rgba(59,130,246,0.25)",
            }}
          >
            {saved ? <><Check size={14} /> Saved!</> : "Lock Filters"}
          </button>
        )}

      </div>


    </div>
  );
}

// ── Export ────────────────────────────────────────────────────────────────────

export default function FilterSidebar(props: Props) {
  return (
    <>
      {/* Desktop */}
      <aside
        className="hidden lg:flex flex-col w-64 h-screen sticky top-0 border-r border-[var(--card-border)]"
        style={{ background: "var(--sidebar-bg)" }}
      >
        <SidebarContent {...props} isMobile={false} />
      </aside>

      {/* Mobile drawer — always mounted so SidebarContent never loses its state
          (cascade state, filter-init data, etc.) between open/close cycles.
          Visibility is controlled by animating x instead of mount/unmount.       */}
      {/* Backdrop — still conditionally rendered (cheap, no state) */}
      <AnimatePresence>
        {props.open && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-40 lg:hidden"
            onClick={props.onClose}
          />
        )}
      </AnimatePresence>
      {/* Sidebar panel — always in DOM, slides in/out via x animation */}
      <motion.aside
        initial={false}
        animate={{ x: props.open ? 0 : "-100%" }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
        className="fixed left-0 top-0 bottom-0 w-64 z-50 lg:hidden border-r border-[var(--card-border)]"
        style={{ background: "var(--background)", pointerEvents: props.open ? "auto" : "none" }}
      >
        <SidebarContent {...props} isMobile />
      </motion.aside>
    </>
  );
}
