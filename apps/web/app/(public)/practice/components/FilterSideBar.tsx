"use client";

import { useEffect, useState } from "react";
import { RotateCcw, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Dropdown from "./Dropdown";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

// ── Types ────────────────────────────────────────────────────────────────────

type Syllabus = {
  id:                      number;
  title:                   string;
  board_id:                number | null;
  grade_id:                number | null;
  affiliated_university_id:number | null;
  program_id:              number | null;
  semester_id:             number | null;
  competitive_exam_id:     number | null;
  subject_id:              number;
  subject:                 { name: string };
  board:                   { name: string } | null;
  grade:                   { name: string } | null;
  affiliated_university:   { name: string } | null;
  program:                 { name: string } | null;
  semester:                { number: number } | null;
  competitive_exam:        { name: string } | null;
};

type AllowedMark = { id: number; mark: { value: number } };
type Option      = { id: number; name?: string; level?: string; value?: number };

type InstitutionType = "school" | "college" | "competitive" | "";

export type Filters = {
  syllabusId:   number | null;
  unitId:       number | null;
  chapterId:    number | null;
  markId:       number | null;
  typeId:       number | null;
  difficultyId: number | null;
};

type Props = {
  filters:  Filters;
  onChange: (f: Filters) => void;
  open:     boolean;
  onClose:  () => void;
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

// ── Sidebar content ───────────────────────────────────────────────────────────

function SidebarContent({ filters, onChange, onClose, isMobile }: Props & { isMobile: boolean }) {
  // ── Remote data ──
  const [allSyllabi, setAllSyllabi]     = useState<Syllabus[]>([]);
  const [units, setUnits]               = useState<Option[]>([]);
  const [chapters, setChapters]         = useState<Option[]>([]);
  const [allowedMarks, setAllowedMarks] = useState<AllowedMark[]>([]);
  const [types, setTypes]               = useState<Option[]>([]);
  const [difficulties, setDifficulties] = useState<Option[]>([]);

  // ── Cascading UI state ──
  const [instType,       setInstType]       = useState<InstitutionType>("");
  const [boardId,        setBoardId]        = useState<number | null>(null);
  const [gradeId,        setGradeId]        = useState<number | null>(null);
  const [syllabusId,     setSyllabusId]     = useState<number | null>(null);
  const [logoLightbox,   setLogoLightbox]   = useState(false);

  // ── Load static data ──
  useEffect(() => {
    Promise.all([
      fetch(`${API}/academic/syllabi`).then((r) => r.json()),
      fetch(`${API}/academic/difficulty-levels`).then((r) => r.json()),
    ]).then(([s, d]) => { setAllSyllabi(s); setDifficulties(d); });
  }, []);

  // ── Load units when syllabus known ──
  useEffect(() => {
    if (!syllabusId) { setUnits([]); setTypes([]); setAllowedMarks([]); return; }
    Promise.all([
      fetch(`${API}/academic/units?syllabus_id=${syllabusId}`).then((r) => r.json()),
      fetch(`${API}/questions/types?syllabus_id=${syllabusId}`).then((r) => r.json()),
      fetch(`${API}/academic/syllabus-allowed-marks?syllabus_id=${syllabusId}`).then((r) => r.json()),
    ]).then(([u, t, m]) => { setUnits(u); setTypes(t); setAllowedMarks(m); });
  }, [syllabusId]);

  // ── Load chapters when unit chosen ──
  useEffect(() => {
    if (!filters.unitId) { setChapters([]); return; }
    fetch(`${API}/academic/chapters?unit_id=${filters.unitId}`).then((r) => r.json()).then(setChapters);
  }, [filters.unitId]);

  // ── Derived lists (client-side from syllabi) ──
  const schoolSyllabi      = allSyllabi.filter((s) => s.board_id !== null);
  const collegeSyllabi     = allSyllabi.filter((s) => s.affiliated_university_id !== null);
  const competitiveSyllabi = allSyllabi.filter((s) => s.competitive_exam_id !== null);

  // Boards for school
  const boards = unique(
    schoolSyllabi.filter((s) => s.board !== null),
    (s) => s.board_id!,
  ).map((s) => ({ value: s.board_id!.toString(), label: s.board!.name }));

  // Universities for college
  const universities = unique(
    collegeSyllabi.filter((s) => s.affiliated_university !== null),
    (s) => s.affiliated_university_id!,
  ).map((s) => ({ value: s.affiliated_university_id!.toString(), label: s.affiliated_university!.name }));

  // Competitive exams
  const competitiveExams = unique(
    competitiveSyllabi.filter((s) => s.competitive_exam !== null),
    (s) => s.competitive_exam_id!,
  ).map((s) => ({ value: s.competitive_exam_id!.toString(), label: s.competitive_exam!.name }));

  // Grades (classes) — only for school, filtered by selected board
  const gradesForBoard = boardId
    ? unique(
        schoolSyllabi.filter((s) => s.board_id === boardId && s.grade !== null),
        (s) => s.grade_id!,
      ).map((s) => ({ value: s.grade_id!.toString(), label: s.grade!.name }))
    : [];

  // Subjects — filtered by institution type + board/univ/exam + grade
  const subjectsForSelection = (() => {
    let pool = allSyllabi;
    if (instType === "school") {
      if (!boardId) return [];
      pool = pool.filter((s) => s.board_id === boardId);
      if (gradeId) pool = pool.filter((s) => s.grade_id === gradeId);
    } else if (instType === "college") {
      if (!boardId) return []; // boardId holds universityId here
      pool = pool.filter((s) => s.affiliated_university_id === boardId);
    } else if (instType === "competitive") {
      if (!boardId) return []; // boardId holds examId here
      pool = pool.filter((s) => s.competitive_exam_id === boardId);
    } else {
      return [];
    }
    return unique(pool, (s) => s.subject_id).map((s) => ({
      value: s.subject_id.toString(),
      label: s.subject.name,
    }));
  })();

  // ── Filter set helper ──
  function set(key: keyof Filters, value: number | null) {
    const next = { ...filters, [key]: value };
    if (key === "unitId")  { next.chapterId = null; }
    onChange(next);
  }

  // ── When subject is selected, find the matching syllabus ──
  function onSubjectSelect(subjectIdStr: string) {
    if (!subjectIdStr) {
      setSyllabusId(null);
      onChange({ ...filters, unitId: null, chapterId: null, markId: null, typeId: null });
      return;
    }
    const subjectId = Number(subjectIdStr);
    let candidates = allSyllabi.filter((s) => s.subject_id === subjectId);
    if (instType === "school")       candidates = candidates.filter((s) => s.board_id === boardId && (!gradeId || s.grade_id === gradeId));
    if (instType === "college")      candidates = candidates.filter((s) => s.affiliated_university_id === boardId);
    if (instType === "competitive")  candidates = candidates.filter((s) => s.competitive_exam_id === boardId);
    const found = candidates[0] ?? null;
    setSyllabusId(found?.id ?? null);
    onChange({
      syllabusId:   found?.id ?? null,
      unitId:       null,
      chapterId:    null,
      markId:       null,
      typeId:       null,
      difficultyId: filters.difficultyId,
    });
  }

  // Derive current subject selection from syllabusId
  const currentSyllabus  = allSyllabi.find((s) => s.id === syllabusId) ?? null;
  const currentSubjectId = currentSyllabus?.subject_id.toString() ?? "";

  // ── Reset ──
  function resetAll() {
    setInstType(""); setBoardId(null); setGradeId(null); setSyllabusId(null);
    onChange({ syllabusId: null, unitId: null, chapterId: null, markId: null, typeId: null, difficultyId: null });
  }

  const activeCount = [filters.syllabusId, filters.unitId, filters.chapterId, filters.markId, filters.typeId, filters.difficultyId].filter(Boolean).length;

  // ── Second-level label ──
  const boardLabel = instType === "school" ? "Board" : instType === "college" ? "University" : instType === "competitive" ? "Exam" : "Board";
  const boardOptions = instType === "school" ? boards : instType === "college" ? universities : competitiveExams;
  const boardValue   = boardId?.toString() ?? "";

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--card-border)]">
        <div className="flex items-center gap-2">
          <img
            src="https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png"
            alt="OpenSchools logo"
            className="h-10 w-10 object-contain shrink-0 cursor-pointer"
            onClick={() => setLogoLightbox(true)}
          />
          <span
            className="text-sm font-semibold text-[var(--foreground)]"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif", letterSpacing: "-0.01em" }}
          >
            OpenSchools
          </span>
        </div>
        <div className="flex items-center gap-1">
          {activeCount > 0 && (
            <button onClick={resetAll} className="p-1.5 rounded-lg hover:bg-[var(--card-hover)] transition-smooth cursor-pointer" title="Reset filters">
              <RotateCcw size={14} className="text-[var(--muted)]" />
            </button>
          )}
          {isMobile && (
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[var(--card-hover)] transition-smooth cursor-pointer">
              <X size={16} className="text-[var(--muted)]" />
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">

        {/* ── CURRICULUM ── */}
        <SectionLabel>Curriculum</SectionLabel>

        {/* 1. Institution type */}
        <Dropdown
          label="Institution"
          value={instType}
          options={[
            { value: "school",      label: "School" },
            { value: "college",     label: "College" },
            { value: "competitive", label: "Competitive Exam" },
          ]}
          onChange={(v) => {
            setInstType(v as InstitutionType);
            setBoardId(null); setGradeId(null); setSyllabusId(null);
            onChange({ syllabusId: null, unitId: null, chapterId: null, markId: null, typeId: null, difficultyId: filters.difficultyId });
          }}
        />

        {/* 2. Board / University / Exam */}
        <Dropdown
          label={boardLabel}
          value={boardValue}
          options={boardOptions}
          disabled={instType === ""}
          onChange={(v) => {
            const id = v ? Number(v) : null;
            setBoardId(id); setGradeId(null); setSyllabusId(null);
            onChange({ syllabusId: null, unitId: null, chapterId: null, markId: null, typeId: null, difficultyId: filters.difficultyId });
          }}
        />

        {/* 3. Class — only relevant for school; disabled otherwise */}
        <Dropdown
          label="Class"
          value={gradeId?.toString() ?? ""}
          options={gradesForBoard}
          disabled={instType !== "school" || !boardId}
          onChange={(v) => {
            const id = v ? Number(v) : null;
            setGradeId(id); setSyllabusId(null);
            onChange({ syllabusId: null, unitId: null, chapterId: null, markId: null, typeId: null, difficultyId: filters.difficultyId });
          }}
        />

        {/* 4. Subject */}
        <Dropdown
          label="Subject"
          value={currentSubjectId}
          options={subjectsForSelection}
          disabled={!boardId}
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

        <div className="grid grid-cols-2 gap-2">
          <Dropdown
            label="Marks"
            value={filters.markId?.toString() ?? ""}
            options={allowedMarks.map((m) => ({ value: m.id.toString(), label: `${m.mark.value}M` }))}
            disabled={!syllabusId}
            onChange={(v) => set("markId", v ? Number(v) : null)}
          />
          <Dropdown
            label="Type"
            value={filters.typeId?.toString() ?? ""}
            options={types.map((t) => ({ value: t.id.toString(), label: t.name ?? "" }))}
            disabled={!syllabusId}
            onChange={(v) => set("typeId", v ? Number(v) : null)}
          />
        </div>

        <Dropdown
          label="Difficulty"
          value={filters.difficultyId?.toString() ?? ""}
          options={difficulties.map((d) => ({ value: d.id.toString(), label: d.level ?? "" }))}
          onChange={(v) => set("difficultyId", v ? Number(v) : null)}
        />

      </div>

      {/* Logo lightbox */}
      <AnimatePresence>
        {logoLightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-8"
            style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(6px)" }}
            onClick={() => setLogoLightbox(false)}
          >
            <motion.img
              src="https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png"
              alt="OpenSchools logo"
              initial={{ scale: 0.88, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.88, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="max-w-xs max-h-xs rounded-2xl object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Export ────────────────────────────────────────────────────────────────────

export default function FilterSidebar(props: Props) {
  return (
    <>
      {/* Desktop */}
      <aside
        className="hidden lg:flex flex-col w-60 h-screen sticky top-0 border-r border-[var(--card-border)]"
        style={{ background: "var(--sidebar-bg)" }}
      >
        <SidebarContent {...props} isMobile={false} />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {props.open && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-40 lg:hidden"
              onClick={props.onClose}
            />
            <motion.aside
              initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              className="fixed left-0 top-0 bottom-0 w-80 z-50 lg:hidden border-r border-[var(--card-border)]"
              style={{ background: "var(--background)" }}
            >
              <SidebarContent {...props} isMobile />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
