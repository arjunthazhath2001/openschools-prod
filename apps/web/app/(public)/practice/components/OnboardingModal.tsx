"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, ChevronRight, Plus } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

// ─── Types ────────────────────────────────────────────────────────────────────

type School  = { id: number; name: string; board: { id: number; name: string }; district: { id: number; name: string } };
type Grade   = { id: number; name: string };
type Subject = { id: number; name: string };
type InstitutionType = "SCHOOL" | "COLLEGE" | "COMPETITIVE_EXAM";

type Step =
  | "teaser"
  | "role"
  | "institution-type"
  | "student-school"
  | "student-grade"
  | "student-subjects"
  | "teacher-schools"
  | "teacher-grades"
  | "teacher-subjects";

interface Props {
  userId: number;
  onComplete: () => void;
}

// ─── Shared UI atoms ──────────────────────────────────────────────────────────

function BlueBtn({
  onClick,
  disabled = false,
  children,
  className = "",
}: {
  onClick?: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-[13px] font-semibold text-white transition-all ${
        disabled
          ? "opacity-40 cursor-not-allowed bg-blue-700"
          : "bg-blue-600 hover:bg-blue-500 active:scale-[0.98] cursor-pointer"
      } ${className}`}
      style={
        disabled
          ? {}
          : {
              border: "1px solid rgba(255,255,255,0.22)",
              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 6px rgba(0,0,0,0.18)",
            }
      }
    >
      {children}
    </button>
  );
}

function Pill({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="px-3.5 py-1.5 rounded-full text-[12px] font-medium transition-all cursor-pointer"
      style={
        selected
          ? {
              background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
              border: "1px solid rgba(255,255,255,0.28)",
              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.22), 0 2px 5px rgba(0,0,0,0.15)",
              color: "#ffffff",
            }
          : {
              background: "var(--card-hover)",
              border: "1px solid var(--card-border)",
              color: "var(--foreground)",
            }
      }
    >
      {label}
    </button>
  );
}

type BoardOption    = { id: number; name: string };
type StateOption    = { id: number; name: string };
type DistrictOption = { id: number; name: string };

function SchoolSearch({ onSelect, label = "school" }: { onSelect: (school: School) => void; label?: string }) {
  const [query, setQuery]         = useState("");
  const [results, setResults]     = useState<School[]>([]);
  const [loading, setLoading]     = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const debounce                  = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Suggest form state
  const [showSuggest, setShowSuggest]         = useState(false);
  const [suggestName, setSuggestName]         = useState("");
  const [boards, setBoards]                   = useState<BoardOption[]>([]);
  const [boardId, setBoardId]                 = useState<number | "">("");
  const [states, setStates]                   = useState<StateOption[]>([]);
  const [stateId, setStateId]                 = useState<number | "">("");
  const [districts, setDistricts]             = useState<DistrictOption[]>([]);
  const [districtId, setDistrictId]           = useState<number | "">("");
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [suggesting, setSuggesting]           = useState(false);

  const labelCapitalized = label.charAt(0).toUpperCase() + label.slice(1);

  useEffect(() => {
    if (debounce.current) clearTimeout(debounce.current);
    if (query.trim().length < 1) { setResults([]); setHasSearched(false); return; }
    debounce.current = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await fetch(`${API}/geography/public/schools?search=${encodeURIComponent(query)}`);
        const data = await r.json();
        setResults(data);
        setHasSearched(true);
      } finally { setLoading(false); }
    }, 280);
  }, [query]);

  // Load boards + states when suggest form opens
  useEffect(() => {
    if (!showSuggest) return;
    setSuggestName(query);
    Promise.all([
      fetch(`${API}/institutions/public/boards`).then((r) => r.json()),
      fetch(`${API}/geography/public/states`).then((r) => r.json()),
    ]).then(([b, s]) => { setBoards(b); setStates(s); }).catch(() => {});
  }, [showSuggest]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load districts when state changes
  useEffect(() => {
    if (!stateId) { setDistricts([]); setDistrictId(""); return; }
    setLoadingDistricts(true);
    fetch(`${API}/geography/public/districts?state_id=${stateId}`)
      .then((r) => r.json()).then(setDistricts)
      .catch(() => {})
      .finally(() => setLoadingDistricts(false));
    setDistrictId("");
  }, [stateId]);

  async function handleSuggest() {
    if (!suggestName.trim() || !boardId || !districtId) return;
    setSuggesting(true);
    try {
      const res = await fetch(`${API}/institutions/public/schools/suggest`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ name: suggestName.trim(), board_id: boardId, district_id: districtId }),
      });
      if (!res.ok) throw new Error("Failed");
      const school = await res.json();
      onSelect(school);
      setShowSuggest(false);
      setQuery("");
    } catch { /* ignore */ }
    finally { setSuggesting(false); }
  }

  const fieldStyle: React.CSSProperties = {
    background: "var(--code-bg)",
    border: "1px solid var(--card-border)",
    borderRadius: "10px",
    padding: "8px 12px",
    fontSize: "13px",
    color: "var(--foreground)",
    width: "100%",
    outline: "none",
  };

  if (showSuggest) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <button onClick={() => setShowSuggest(false)} className="text-[var(--muted)] hover:text-[var(--foreground)] transition-colors cursor-pointer">
            <ChevronRight size={16} className="rotate-180" />
          </button>
          <p className="text-[13px] font-semibold text-[var(--foreground)]">Add your {label}</p>
        </div>
        <input
          value={suggestName}
          onChange={(e) => setSuggestName(e.target.value)}
          placeholder={`${labelCapitalized} name`}
          style={fieldStyle}
          autoFocus
        />
        <select value={boardId} onChange={(e) => setBoardId(e.target.value ? Number(e.target.value) : "")} style={{ ...fieldStyle, cursor: "pointer" }}>
          <option value="">Select board</option>
          {boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <select value={stateId} onChange={(e) => setStateId(e.target.value ? Number(e.target.value) : "")} style={{ ...fieldStyle, cursor: "pointer" }}>
          <option value="">Select state</option>
          {states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select value={districtId} onChange={(e) => setDistrictId(e.target.value ? Number(e.target.value) : "")} style={{ ...fieldStyle, cursor: "pointer" }} disabled={loadingDistricts || !stateId}>
          <option value="">{loadingDistricts ? "Loading…" : "Select district"}</option>
          {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <BlueBtn onClick={handleSuggest} disabled={suggesting || !suggestName.trim() || !boardId || !districtId} className="w-full">
          {suggesting ? "Adding…" : `Add ${label}`}
        </BlueBtn>
      </div>
    );
  }

  return (
    <div className="relative w-full">
      <div
        className="flex items-center gap-2 px-3 py-2.5 rounded-xl"
        style={{ background: "var(--code-bg)", border: "1px solid var(--card-border)" }}
      >
        <Search size={14} className="text-[var(--muted)] shrink-0" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search your ${label}…`}
          className="flex-1 bg-transparent outline-none text-[13px] text-[var(--foreground)] placeholder:text-[var(--muted)]"
          autoFocus
        />
        {loading && (
          <div className="w-3 h-3 rounded-full border border-blue-400 border-t-transparent animate-spin shrink-0" />
        )}
      </div>

      <AnimatePresence>
        {results.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            className="absolute z-50 mt-1.5 w-full rounded-xl overflow-hidden"
            style={{ background: "var(--dropdown-bg)", border: "1px solid var(--card-border)", boxShadow: "0 12px 32px rgba(0,0,0,0.25)" }}
          >
            {results.map((s) => (
              <button
                key={s.id}
                onClick={() => { onSelect(s); setQuery(""); setResults([]); }}
                className="w-full text-left px-3.5 py-2.5 hover:bg-[var(--card-hover)] transition-colors cursor-pointer"
              >
                <p className="text-[13px] font-medium text-[var(--foreground)]">{s.name}</p>
                <p className="text-[11px] text-[var(--muted)]">{s.board.name} · {s.district.name}</p>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {hasSearched && !loading && query.trim().length >= 2 && (
        <button
          onClick={() => setShowSuggest(true)}
          className="mt-2 w-full flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all text-left"
          style={{ background: "rgba(59,130,246,0.1)", border: "1.5px dashed rgba(59,130,246,0.4)" }}
        >
          <div className="w-7 h-7 rounded-lg bg-blue-500/20 flex items-center justify-center shrink-0">
            <Plus size={14} className="text-blue-400" />
          </div>
          <div>
            <p className="text-[13px] font-semibold text-[var(--foreground)]">Can&apos;t find your {label}?</p>
            <p className="text-[11px] text-[var(--muted)] mt-0.5">Add it and we&apos;ll review it shortly</p>
          </div>
        </button>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function OnboardingModal({ userId, onComplete }: Props) {
  const [step, setStep]           = useState<Step>("role");
  const [role, setRole]           = useState<"STUDENT" | "TEACHER" | null>(null);
  const [institutionType, setInstitutionType] = useState<InstitutionType | null>(null);
  const [saving, setSaving]       = useState(false);

  const [grades, setGrades]       = useState<Grade[]>([]);
  const [subjects, setSubjects]   = useState<Subject[]>([]);
  const [subjectSearch, setSubjectSearch] = useState("");

  // ── Student state ──
  const [studentSchool, setStudentSchool]         = useState<School | null>(null);
  const [studentGradeId, setStudentGradeId]       = useState<number | null>(null);
  const [studentSubjectIds, setStudentSubjectIds] = useState<Set<number>>(new Set());

  // ── Teacher state ──
  const [teacherSchools, setTeacherSchools] = useState<School[]>([]);
  const [teacherSchoolGrades, setTeacherSchoolGrades] = useState<Map<number, Set<number>>>(new Map());
  const [teacherSchoolGradeSubjects, setTeacherSchoolGradeSubjects] = useState<Map<string, Set<number>>>(new Map());
  const [teacherGradeSchoolIndex, setTeacherGradeSchoolIndex] = useState(0);
  const [teacherSubjectGradeIndex, setTeacherSubjectGradeIndex] = useState(0);

  useEffect(() => {
    fetch(`${API}/academic/grades/public`).then((r) => r.json()).then(setGrades).catch(() => {});
    fetch(`${API}/academic/subjects/public`).then((r) => r.json()).then(setSubjects).catch(() => {});
  }, []);

  // ── Toggle helpers ──

  function toggleStudentSubject(id: number) {
    setStudentSubjectIds((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  function toggleTeacherGrade(schoolId: number, gradeId: number) {
    setTeacherSchoolGrades((prev) => {
      const next = new Map(prev);
      const s = new Set(next.get(schoolId) ?? []);
      s.has(gradeId) ? s.delete(gradeId) : s.add(gradeId);
      next.set(schoolId, s);
      return next;
    });
  }

  function toggleTeacherGradeSubject(schoolId: number, gradeId: number, subjectId: number) {
    const key = `${schoolId}_${gradeId}`;
    setTeacherSchoolGradeSubjects((prev) => {
      const next = new Map(prev);
      const s = new Set(next.get(key) ?? []);
      s.has(subjectId) ? s.delete(subjectId) : s.add(subjectId);
      next.set(key, s);
      return next;
    });
  }

  // ── Save ──

  async function save() {
    setSaving(true);
    try {
      const body: Record<string, unknown> = { user_id: userId, role };
      if (role === "STUDENT") {
        body.school_id   = studentSchool?.id ?? null;
        body.grade_id    = studentGradeId;
        body.subject_ids = [...studentSubjectIds];
      } else {
        body.school_grade_subjects = teacherSchools.flatMap((s) => {
          const schoolGrades = Array.from(teacherSchoolGrades.get(s.id) ?? new Set<number>());
          return schoolGrades.map((gradeId) => ({
            school_id:   s.id,
            grade_id:    gradeId,
            subject_ids: Array.from(teacherSchoolGradeSubjects.get(`${s.id}_${gradeId}`) ?? new Set<number>()),
          }));
        });
      }

      const res = await fetch(`${API}/auth/onboarding`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(body),
      });
      if (!res.ok) { console.error("[Onboarding]", await res.json().catch(() => ({}))); return; }
      onComplete();
    } finally { setSaving(false); }
  }

  // ── Step renderers ──────────────────────────────────────────────────────────

  function renderTeaser() {
    const isTeacher = role === "TEACHER";
    const heading   = isTeacher
      ? "Your students might be on the leaderboard!"
      : "Your classmates might be on the leaderboard!";
    const body      = isTeacher
      ? "They could already be practising here. Set up your profile to see how they rank."
      : "Set up your profile to see how they rank.";
    const nextStep  = isTeacher ? "teacher-schools" : "institution-type";

    return (
      <div className="flex flex-col gap-8">
        <div>
          <h2 className="text-[18px] font-bold text-[var(--foreground)] leading-snug mb-3 text-center">
            {heading}
          </h2>
          <p className="text-[13px] text-[var(--muted)] leading-relaxed text-center">
            {body}
          </p>
        </div>
        <BlueBtn onClick={() => setStep(nextStep)} className="w-full">
          Let&apos;s get started <ChevronRight size={14} />
        </BlueBtn>
      </div>
    );
  }

  function renderRole() {
    return (
      <div className="flex flex-col gap-8">
        <h2 className="text-[17px] font-bold text-[var(--foreground)] text-center">I am a…</h2>
        <div className="flex gap-3 w-full">
          {(["STUDENT", "TEACHER"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className="flex-1 flex flex-col items-center gap-2.5 py-5 rounded-2xl transition-all cursor-pointer font-semibold text-[13px]"
              style={
                role === r
                  ? {
                      background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                      border:     "1px solid rgba(255,255,255,0.25)",
                      boxShadow:  "inset 0 1px 0 rgba(255,255,255,0.2), 0 4px 12px rgba(37,99,235,0.25)",
                      color:      "#ffffff",
                    }
                  : {
                      background: "var(--card-hover)",
                      border:     "1px solid var(--card-border)",
                      color:      "var(--foreground)",
                    }
              }
            >
              {r === "STUDENT"
                ? <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
                : <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
              }
              {r === "STUDENT" ? "Student" : "Teacher"}
            </button>
          ))}
        </div>
        <BlueBtn
          disabled={!role}
          onClick={() => setStep("teaser")}
          className="w-full"
        >
          Continue <ChevronRight size={14} />
        </BlueBtn>
      </div>
    );
  }

  function renderInstitutionType() {
    const options: { value: InstitutionType; label: string; sub: string; icon: React.ReactNode }[] = [
      {
        value: "SCHOOL",
        label: "School",
        sub:   "Classes 1–12",
        icon: (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
            <polyline points="9 22 9 12 15 12 15 22"/>
          </svg>
        ),
      },
      {
        value: "COLLEGE",
        label: "College",
        sub:   "Degree / Diploma",
        icon: (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
            <path d="M6 12v5c3 3 9 3 12 0v-5"/>
          </svg>
        ),
      },
      {
        value: "COMPETITIVE_EXAM",
        label: "Exam Prep",
        sub:   "JEE, NEET, UPSC…",
        icon: (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
          </svg>
        ),
      },
    ];

    return (
      <div className="flex flex-col gap-6">
        <h2 className="text-[17px] font-bold text-[var(--foreground)] text-center">Where are you studying?</h2>
        <div className="flex gap-2.5 w-full">
          {options.map((o) => (
            <button
              key={o.value}
              onClick={() => setInstitutionType(o.value)}
              className="flex-1 flex flex-col items-center gap-2 py-4 rounded-2xl transition-all cursor-pointer"
              style={
                institutionType === o.value
                  ? {
                      background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                      border:     "1px solid rgba(255,255,255,0.25)",
                      boxShadow:  "inset 0 1px 0 rgba(255,255,255,0.2), 0 4px 12px rgba(37,99,235,0.25)",
                      color:      "#ffffff",
                    }
                  : {
                      background: "var(--card-hover)",
                      border:     "1px solid var(--card-border)",
                      color:      "var(--foreground)",
                    }
              }
            >
              {o.icon}
              <span className="text-[12px] font-semibold">{o.label}</span>
              <span
                className="text-[10px] leading-tight text-center"
                style={{ color: institutionType === o.value ? "rgba(255,255,255,0.75)" : "var(--muted)" }}
              >
                {o.sub}
              </span>
            </button>
          ))}
        </div>
        <BlueBtn
          disabled={!institutionType}
          onClick={() => setStep(institutionType === "COMPETITIVE_EXAM" ? "student-grade" : "student-school")}
          className="w-full"
        >
          Continue <ChevronRight size={14} />
        </BlueBtn>
      </div>
    );
  }

  function renderStudentSchool() {
    const isCollege = institutionType === "COLLEGE";
    const label     = isCollege ? "college" : "school";
    const heading   = isCollege ? "Find your college" : "Find your school";

    return (
      <div className="flex flex-col gap-4">
        <h2 className="text-[17px] font-bold text-[var(--foreground)] text-center">{heading}</h2>
        <SchoolSearch label={label} onSelect={(s) => { setStudentSchool(s); setStudentGradeId(null); }} />
        {studentSchool && (
          <div
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl"
            style={{ background: "var(--code-bg)", border: "1px solid var(--card-border)" }}
          >
            <div>
              <p className="text-[13px] font-medium text-[var(--foreground)]">{studentSchool.name}</p>
              <p className="text-[11px] text-[var(--muted)]">{studentSchool.board.name} · {studentSchool.district.name}</p>
            </div>
            <button onClick={() => setStudentSchool(null)} className="text-[var(--muted)] hover:text-red-400 transition-colors cursor-pointer">
              <X size={14} />
            </button>
          </div>
        )}
        <BlueBtn disabled={!studentSchool} onClick={() => setStep("student-grade")} className="w-full">
          Continue <ChevronRight size={14} />
        </BlueBtn>
      </div>
    );
  }

  function renderStudentGrade() {
    return (
      <div className="flex flex-col gap-4">
        <h2 className="text-[17px] font-bold text-[var(--foreground)] text-center">What grade are you in?</h2>
        <div className="flex flex-wrap gap-2 justify-center">
          {grades.map((g) => (
            <Pill key={g.id} label={g.name} selected={studentGradeId === g.id} onClick={() => setStudentGradeId(g.id)} />
          ))}
        </div>
        <BlueBtn disabled={!studentGradeId} onClick={() => setStep("student-subjects")} className="w-full">
          Continue <ChevronRight size={14} />
        </BlueBtn>
      </div>
    );
  }

  function renderStudentSubjects() {
    const filtered = subjects.filter((s) => s.name.toLowerCase().includes(subjectSearch.toLowerCase()));
    return (
      <div className="flex flex-col gap-3">
        <div>
          <h2 className="text-[17px] font-bold text-[var(--foreground)]">What subjects are you studying?</h2>
          <p className="text-[12px] text-[var(--muted)] mt-0.5">Pick all that apply</p>
        </div>
        {subjects.length === 0 ? (
          <div className="flex items-center justify-center py-6">
            <div className="w-4 h-4 rounded-full border border-blue-400 border-t-transparent animate-spin" />
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ background: "var(--code-bg)", border: "1px solid var(--card-border)" }}>
              <Search size={13} className="text-[var(--muted)] shrink-0" />
              <input
                value={subjectSearch}
                onChange={(e) => setSubjectSearch(e.target.value)}
                placeholder="Search subjects…"
                className="flex-1 bg-transparent outline-none text-[13px] text-[var(--foreground)] placeholder:text-[var(--muted)]"
              />
              {subjectSearch && (
                <button onClick={() => setSubjectSearch("")} className="text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer">
                  <X size={12} />
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2 max-h-44 overflow-y-auto pr-1">
              {filtered.length === 0 ? (
                <p className="text-[12px] text-[var(--muted)] py-3 w-full text-center">No subjects match &quot;{subjectSearch}&quot;</p>
              ) : filtered.map((s) => (
                <Pill key={s.id} label={s.name} selected={studentSubjectIds.has(s.id)} onClick={() => toggleStudentSubject(s.id)} />
              ))}
            </div>
            {studentSubjectIds.size > 0 && (
              <p className="text-[11px] text-blue-400">{studentSubjectIds.size} subject{studentSubjectIds.size !== 1 ? "s" : ""} selected</p>
            )}
          </>
        )}
        <BlueBtn disabled={saving} onClick={save} className="w-full">
          {saving ? "Saving…" : "Finish setup"}
        </BlueBtn>
      </div>
    );
  }

  function renderTeacherSchools() {
    return (
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="text-[17px] font-bold text-[var(--foreground)]">Add your school(s)</h2>
          <p className="text-[12px] text-[var(--muted)] mt-0.5">You can add multiple schools</p>
        </div>
        <SchoolSearch onSelect={(s) => setTeacherSchools((prev) => prev.find((p) => p.id === s.id) ? prev : [...prev, s])} />
        {teacherSchools.length > 0 && (
          <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto">
            {teacherSchools.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between px-3.5 py-2 rounded-xl"
                style={{ background: "var(--code-bg)", border: "1px solid var(--card-border)" }}
              >
                <div>
                  <p className="text-[13px] font-medium text-[var(--foreground)]">{s.name}</p>
                  <p className="text-[11px] text-[var(--muted)]">{s.board.name} · {s.district.name}</p>
                </div>
                <button onClick={() => setTeacherSchools((prev) => prev.filter((p) => p.id !== s.id))} className="text-[var(--muted)] hover:text-red-400 transition-colors cursor-pointer">
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
        <BlueBtn
          disabled={teacherSchools.length === 0}
          onClick={() => { setTeacherGradeSchoolIndex(0); setTeacherSubjectGradeIndex(0); setStep("teacher-grades"); }}
          className="w-full"
        >
          Continue <ChevronRight size={14} />
        </BlueBtn>
      </div>
    );
  }

  function renderTeacherGrades() {
    const school         = teacherSchools[teacherGradeSchoolIndex];
    const selectedGrades = teacherSchoolGrades.get(school?.id ?? 0) ?? new Set<number>();

    return (
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="text-[17px] font-bold text-[var(--foreground)]">Which classes do you teach at</h2>
          <p className="text-[15px] font-semibold text-blue-400 mt-0.5 truncate">{school?.name}?</p>
          <p className="text-[11px] text-[var(--muted)] mt-1">
            School {teacherGradeSchoolIndex + 1} of {teacherSchools.length} · pick all that apply
          </p>
        </div>
        {grades.length === 0 ? (
          <div className="flex items-center justify-center py-6">
            <div className="w-4 h-4 rounded-full border border-blue-400 border-t-transparent animate-spin" />
          </div>
        ) : (
          <div className="flex flex-wrap gap-2 justify-center">
            {grades.map((g) => (
              <Pill key={g.id} label={g.name} selected={selectedGrades.has(g.id)} onClick={() => toggleTeacherGrade(school?.id ?? 0, g.id)} />
            ))}
          </div>
        )}
        <BlueBtn
          disabled={selectedGrades.size === 0}
          onClick={() => { setTeacherSubjectGradeIndex(0); setStep("teacher-subjects"); }}
          className="w-full"
        >
          Continue <ChevronRight size={14} />
        </BlueBtn>
      </div>
    );
  }

  function renderTeacherSubjects() {
    const school       = teacherSchools[teacherGradeSchoolIndex];
    const schoolGrades = Array.from(teacherSchoolGrades.get(school?.id ?? 0) ?? new Set<number>());
    const gradeId      = schoolGrades[teacherSubjectGradeIndex];
    const grade        = grades.find((g) => g.id === gradeId);
    const key          = `${school?.id}_${gradeId}`;
    const selectedSubs = teacherSchoolGradeSubjects.get(key) ?? new Set<number>();

    const isLastGrade  = teacherSubjectGradeIndex === schoolGrades.length - 1;
    const isLastSchool = teacherGradeSchoolIndex  === teacherSchools.length - 1;
    const isLastStep   = isLastGrade && isLastSchool;

    function handleNext() {
      if (!isLastGrade) {
        setSubjectSearch(""); setTeacherSubjectGradeIndex((i) => i + 1);
      } else if (!isLastSchool) {
        setSubjectSearch(""); setTeacherGradeSchoolIndex((i) => i + 1);
        setTeacherSubjectGradeIndex(0); setStep("teacher-grades");
      } else {
        save();
      }
    }

    return (
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="text-[17px] font-bold text-[var(--foreground)]">
            What do you teach in <span className="text-blue-400">{grade?.name}</span> at
          </h2>
          <p className="text-[15px] font-semibold text-blue-400 mt-0.5 truncate">{school?.name}?</p>
          <p className="text-[11px] text-[var(--muted)] mt-1">Pick all that apply</p>
        </div>
        {subjects.length === 0 ? (
          <div className="flex items-center justify-center py-6">
            <div className="w-4 h-4 rounded-full border border-blue-400 border-t-transparent animate-spin" />
          </div>
        ) : (() => {
          const filtered = subjects.filter((s) => s.name.toLowerCase().includes(subjectSearch.toLowerCase()));
          return (
            <>
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ background: "var(--code-bg)", border: "1px solid var(--card-border)" }}>
                <Search size={13} className="text-[var(--muted)] shrink-0" />
                <input
                  value={subjectSearch}
                  onChange={(e) => setSubjectSearch(e.target.value)}
                  placeholder="Search subjects…"
                  className="flex-1 bg-transparent outline-none text-[13px] text-[var(--foreground)] placeholder:text-[var(--muted)]"
                />
                {subjectSearch && (
                  <button onClick={() => setSubjectSearch("")} className="text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer">
                    <X size={12} />
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto pr-1">
                {filtered.length === 0 ? (
                  <p className="text-[12px] text-[var(--muted)] py-3 w-full text-center">No subjects match &quot;{subjectSearch}&quot;</p>
                ) : filtered.map((s) => (
                  <Pill key={s.id} label={s.name} selected={selectedSubs.has(s.id)} onClick={() => gradeId !== undefined && toggleTeacherGradeSubject(school?.id ?? 0, gradeId, s.id)} />
                ))}
              </div>
              {selectedSubs.size > 0 && (
                <p className="text-[11px] text-blue-400">{selectedSubs.size} subject{selectedSubs.size !== 1 ? "s" : ""} selected</p>
              )}
            </>
          );
        })()}
        <BlueBtn disabled={saving} onClick={handleNext} className="w-full">
          {isLastStep ? (saving ? "Saving…" : "Finish setup") : <>Next <ChevronRight size={14} /></>}
        </BlueBtn>
      </div>
    );
  }

  const stepContent: Record<Step, () => React.ReactNode> = {
    "teaser":            renderTeaser,
    "role":              renderRole,
    "institution-type":  renderInstitutionType,
    "student-school":    renderStudentSchool,
    "student-grade":     renderStudentGrade,
    "student-subjects":  renderStudentSubjects,
    "teacher-schools":   renderTeacherSchools,
    "teacher-grades":    renderTeacherGrades,
    "teacher-subjects":  renderTeacherSubjects,
  };

  // ── Back navigation ──

  function canGoBack() { return step !== "role"; }

  function goBack() {
    if (step === "teaser")           { setStep("role"); return; }
    if (step === "institution-type") { setStep("teaser"); return; }
    if (step === "student-school")   { setStep("institution-type"); return; }
    if (step === "student-grade") {
      if (institutionType === "COMPETITIVE_EXAM") { setStep("institution-type"); }
      else { setStep("student-school"); }
      return;
    }
    if (step === "student-subjects") { setSubjectSearch(""); setStep("student-grade"); return; }
    if (step === "teacher-schools")  { setStep("teaser"); return; }
    if (step === "teacher-grades") {
      if (teacherGradeSchoolIndex > 0) {
        const prevSchoolIdx   = teacherGradeSchoolIndex - 1;
        const prevSchool      = teacherSchools[prevSchoolIdx];
        const prevGradeCount  = (teacherSchoolGrades.get(prevSchool?.id ?? 0) ?? new Set()).size;
        setTeacherGradeSchoolIndex(prevSchoolIdx);
        setTeacherSubjectGradeIndex(Math.max(0, prevGradeCount - 1));
        setStep("teacher-subjects");
      } else {
        setStep("teacher-schools");
      }
      return;
    }
    if (step === "teacher-subjects") {
      if (teacherSubjectGradeIndex > 0) {
        setSubjectSearch(""); setTeacherSubjectGradeIndex((i) => i - 1);
      } else {
        setSubjectSearch(""); setStep("teacher-grades");
      }
      return;
    }
  }

  // ── Step dots ──

  const studentSteps: Step[] = institutionType === "COMPETITIVE_EXAM"
    ? ["role", "teaser", "institution-type", "student-grade", "student-subjects"]
    : ["role", "teaser", "institution-type", "student-school", "student-grade", "student-subjects"];
  const teacherSteps: Step[] = ["role", "teaser", "teacher-schools", "teacher-grades", "teacher-subjects"];
  const dotSteps = role === "TEACHER" ? teacherSteps : studentSteps;

  // ── Motion key ──

  function motionKey() {
    if (step === "teacher-grades")   return `teacher-grades-${teacherGradeSchoolIndex}`;
    if (step === "teacher-subjects") return `teacher-subjects-${teacherGradeSchoolIndex}-${teacherSubjectGradeIndex}`;
    return step;
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center"
      style={{ background: "rgba(3,13,27,0.88)", backdropFilter: "blur(8px)" }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={motionKey()}
          initial={{ opacity: 0, y: 10, scale: 0.97 }}
          animate={{ opacity: 1, y: 0,  scale: 1 }}
          exit={{ opacity: 0, y: -8,  scale: 0.97 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          className="relative w-full max-w-sm mx-4 rounded-3xl p-6"
          style={{
            background: "var(--dropdown-bg)",
            border:     "1px solid var(--card-border)",
            boxShadow:  "0 24px 60px rgba(0,0,0,0.35)",
          }}
        >
          {/* Back button */}
          {canGoBack() && (
            <button
              onClick={goBack}
              className="absolute top-4 left-4 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors cursor-pointer"
            >
              <ChevronRight size={18} className="rotate-180" />
            </button>
          )}

          {/* Step dots */}
          <div className="flex justify-center gap-1.5 mb-5">
            {dotSteps.map((s) => (
              <div
                key={s}
                className="rounded-full transition-all"
                style={{
                  width:      step === s ? "16px" : "6px",
                  height:     "6px",
                  background: step === s ? "#3B82F6" : "var(--card-border)",
                }}
              />
            ))}
          </div>

          {stepContent[step]?.()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
