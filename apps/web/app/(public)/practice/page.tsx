"use client";

import { useEffect, useRef, useState } from "react";
import FilterSidebar, { type Filters } from "./components/FilterSideBar";
import QuestionViewer, { type Question } from "./components/QuestionViewer";
import ThemeSwitcher from "./components/ThemeSwitcher";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

const EMPTY_FILTERS: Filters = {
  syllabusId:   null,
  unitId:       null,
  chapterId:    null,
  markId:       null,
  typeId:       null,
  difficultyId: null,
};

function ThemeInit() {
  const ref = useRef(false);
  useEffect(() => {
    if (ref.current) return;
    ref.current = true;
    const saved = localStorage.getItem("theme");
    if (saved) document.documentElement.setAttribute("data-theme", saved);
  }, []);
  return null;
}

export default function PracticePage() {
  const [filters, setFilters]     = useState<Filters>(EMPTY_FILTERS);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex]         = useState(0);
  const [view, setView]           = useState<"question" | "answer">("question");
  const [loading, setLoading]     = useState(false);

  useEffect(() => {
    const p = new URLSearchParams();
    p.set("is_approved", "true");
    p.set("is_active",   "true");
    if (filters.syllabusId)   p.set("syllabus_id",          String(filters.syllabusId));
    if (filters.chapterId)    p.set("chapter_id",           String(filters.chapterId));
    if (filters.markId)       p.set("mark_id",              String(filters.markId));
    if (filters.typeId)       p.set("question_type_id",     String(filters.typeId));
    if (filters.difficultyId) p.set("difficulty_level_id",  String(filters.difficultyId));

    setLoading(true);
    fetch(`${API}/questions?${p}`)
      .then((r) => r.json())
      .then((data: Question[]) => { setQuestions(data); setIndex(0); setView("question"); })
      .finally(() => setLoading(false));
  }, [filters]);

  const current = questions[index] ?? null;

  return (
    <>
      <ThemeInit />
      <div className="flex flex-col h-screen bg-base-200 text-base-content overflow-hidden">

        {/* ── Navbar ───────────────────────────────────────────────── */}
        <header className="flex items-center gap-3 px-4 h-13 bg-base-100 border-b border-base-300 shrink-0">
          {/* Logo */}
          <div className="flex items-center gap-2 mr-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="text-primary">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
            </svg>
            <span className="font-bold text-sm tracking-tight">OpenSchools</span>
          </div>

          {/* Nav buttons */}
          <button className="btn btn-ghost btn-sm gap-2 text-xs font-medium">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
            </svg>
            Previous Year Questions
          </button>

          <button className="btn btn-ghost btn-sm gap-2 text-xs font-medium">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z"/>
            </svg>
            Infinite Practice
            <span className="badge badge-sm badge-primary text-xs py-0">SOON</span>
          </button>

          <div className="flex-1" />

          {/* Right side */}
          <button className="btn btn-primary btn-sm text-xs font-medium gap-1.5">
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
            </svg>
            Solve in 3 min
          </button>

          <button className="btn btn-sm text-xs font-medium gap-1.5 bg-error/10 text-error border-error/20 hover:bg-error/20">
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>
            </svg>
            Paper Generator
          </button>

          <ThemeSwitcher />
        </header>

        {/* ── Body ─────────────────────────────────────────────────── */}
        <div className="flex flex-1 overflow-hidden">

          {/* Left sidebar */}
          <aside className="w-52 shrink-0 bg-base-100 border-r border-base-300 overflow-y-auto">
            <FilterSidebar filters={filters} onChange={setFilters} />
          </aside>

          {/* Main */}
          <main className="flex-1 overflow-hidden flex flex-col p-4 gap-3">
            {loading ? (
              <div className="flex-1 flex items-center justify-center">
                <span className="loading loading-spinner loading-md text-base-content/30" />
              </div>
            ) : questions.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 text-base-content/30">
                <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <p className="text-sm">No questions found for the selected filters.</p>
              </div>
            ) : current ? (
              <QuestionViewer
                question={current}
                questionNumber={index + 1}
                view={view}
                onToggle={() => setView((v) => (v === "question" ? "answer" : "question"))}
                onPrev={() => { setIndex((i) => i - 1); setView("question"); }}
                onNext={() => { setIndex((i) => i + 1); setView("question"); }}
                hasPrev={index > 0}
                hasNext={index < questions.length - 1}
              />
            ) : null}
          </main>

          {/* Right panel */}
          <aside className="w-60 shrink-0 bg-base-100 border-l border-base-300 overflow-y-auto">
            <RightPanel />
          </aside>

        </div>
      </div>
    </>
  );
}

// ── Right panel ───────────────────────────────────────────────────────────────
function RightPanel() {
  const section = "text-xs font-semibold text-base-content/40 uppercase tracking-widest px-4 pt-5 pb-2";
  return (
    <div className="flex flex-col">
      <p className={section}>Video Explanations</p>
      {["Tamil", "Telugu", "Hindi", "English"].map((lang) => (
        <div key={lang} className="flex items-center gap-3 px-4 py-3 border-b border-base-200 hover:bg-base-200 cursor-pointer transition-colors">
          <div className="w-9 h-9 rounded-lg bg-error/10 flex items-center justify-center shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="text-error">
              <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.17 8.17 0 0 0 4.77 1.52V6.76a4.85 4.85 0 0 1-1-.07z"/>
            </svg>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-medium text-base-content truncate">Explanation in {lang}</span>
            <span className="text-xs text-primary">Watch now</span>
          </div>
        </div>
      ))}

      <p className={section + " mt-2"}>Upload & Earn</p>
      {["Telugu", "Arabic"].map((lang) => (
        <div key={lang} className="flex items-center gap-3 px-4 py-3 border-b border-base-200 hover:bg-base-200 cursor-pointer transition-colors">
          <div className="w-9 h-9 rounded-lg bg-warning/10 flex items-center justify-center shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-warning">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>
            </svg>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-medium text-base-content truncate">Explanation in {lang}</span>
            <span className="text-xs text-base-content/40">No uploads yet — teach & earn</span>
          </div>
        </div>
      ))}

      <div className="m-4 rounded-xl bg-warning/10 border border-warning/20 p-4">
        <div className="flex items-center gap-2 mb-1">
          <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-warning">
            <polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/>
          </svg>
          <span className="text-sm font-semibold text-warning">Teach & Earn</span>
        </div>
        <p className="text-xs text-base-content/50">Upload a video explaining this question and get paid.</p>
      </div>
    </div>
  );
}
