"use client";

import { useState, useEffect, useCallback } from "react";
import { FileText, CheckSquare, Square, Download, Loader2, X } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

interface Question {
  id:            number;
  question_text: string;
  answer:        string | null;
  chapter:       { name: string } | null;
  subtopic:      { name: string } | null;
  mark:          { value: number } | null;
  question_type: { name: string } | null;
}

interface Syllabus { id: number; title: string; container_slug: string }
interface Unit     { id: number; name: string }
interface Chapter  { id: number; name: string }

function downloadBase64Pdf(b64: string, filename: string) {
  const bytes  = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const blob   = new Blob([bytes], { type: "application/pdf" });
  const url    = URL.createObjectURL(blob);
  const a      = document.createElement("a");
  a.href       = url;
  a.download   = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminPaperGeneratorPage() {
  // ── Filters ──────────────────────────────────────────────────────────────
  const [syllabi,    setSyllabi]    = useState<Syllabus[]>([]);
  const [units,      setUnits]      = useState<Unit[]>([]);
  const [chapters,   setChapters]   = useState<Chapter[]>([]);
  const [syllabusId, setSyllabusId] = useState("");
  const [unitId,     setUnitId]     = useState("");
  const [chapterId,  setChapterId]  = useState("");

  // ── Questions ─────────────────────────────────────────────────────────────
  const [questions,  setQuestions]  = useState<Question[]>([]);
  const [selected,   setSelected]   = useState<Set<number>>(new Set());
  const [loadingQ,   setLoadingQ]   = useState(false);

  // ── Paper details ─────────────────────────────────────────────────────────
  const [schoolName,  setSchoolName]  = useState("");
  const [examTitle,   setExamTitle]   = useState("Annual Examination");
  const [subject,     setSubject]     = useState("");
  const [className,   setClassName]   = useState("");
  const [timeAllowed, setTimeAllowed] = useState("3 Hours");

  // ── Generation ────────────────────────────────────────────────────────────
  const [generating, setGenerating] = useState(false);
  const [error,      setError]      = useState<string | null>(null);

  // ── Load syllabi ─────────────────────────────────────────────────────────
  useEffect(() => {
    fetch(`${API}/academic/syllabi`)
      .then((r) => r.json())
      .then(setSyllabi)
      .catch(() => {});
  }, []);

  // ── Load units when syllabus changes ─────────────────────────────────────
  useEffect(() => {
    setUnits([]); setUnitId(""); setChapters([]); setChapterId("");
    if (!syllabusId) return;
    fetch(`${API}/academic/units?syllabus_id=${syllabusId}`)
      .then((r) => r.json())
      .then(setUnits)
      .catch(() => {});
  }, [syllabusId]);

  // ── Load chapters when unit changes ──────────────────────────────────────
  useEffect(() => {
    setChapters([]); setChapterId("");
    if (!unitId) return;
    fetch(`${API}/academic/chapters?unit_id=${unitId}`)
      .then((r) => r.json())
      .then(setChapters)
      .catch(() => {});
  }, [unitId]);

  // ── Load questions ────────────────────────────────────────────────────────
  const loadQuestions = useCallback(() => {
    if (!syllabusId) return;
    setLoadingQ(true);
    setSelected(new Set());
    const params = new URLSearchParams({ syllabus_id: syllabusId });
    if (unitId)    params.set("unit_id",    unitId);
    if (chapterId) params.set("chapter_id", chapterId);
    fetch(`${API}/papers/questions?${params}`)
      .then((r) => r.json())
      .then(setQuestions)
      .catch(() => {})
      .finally(() => setLoadingQ(false));
  }, [syllabusId, unitId, chapterId]);

  useEffect(() => {
    setQuestions([]);
    setSelected(new Set());
  }, [syllabusId, unitId, chapterId]);

  const totalMarks = questions
    .filter((q) => selected.has(q.id))
    .reduce((s, q) => s + (q.mark?.value ?? 1), 0);

  function toggleQuestion(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === questions.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(questions.map((q) => q.id)));
    }
  }

  async function handleGenerate() {
    if (selected.size === 0) return;
    if (!schoolName.trim() || !subject.trim() || !className.trim()) {
      setError("Fill in School Name, Subject, and Class before generating.");
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch(`${API}/papers/admin/generate`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          question_ids: [...selected],
          school_name:  schoolName.trim(),
          exam_title:   examTitle.trim() || "Examination",
          subject:      subject.trim(),
          class_name:   className.trim(),
          time_allowed: timeAllowed.trim() || "3 Hours",
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json() as { question_pdf: string; answer_key_pdf: string };
      const safe = subject.replace(/\s+/g, "_");
      downloadBase64Pdf(data.question_pdf,   `${safe}_Question_Paper.pdf`);
      downloadBase64Pdf(data.answer_key_pdf, `${safe}_Answer_Key.pdf`);
    } catch (err: any) {
      setError(err?.message ?? "Generation failed");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="flex flex-col h-full gap-5">
      {/* ── Header ── */}
      <div className="flex-shrink-0 flex items-center gap-3">
        <FileText size={20} className="text-blue-400" />
        <div>
          <h1 className="text-2xl font-bold text-white">Paper Generator</h1>
          <p className="text-sm text-gray-500 mt-0.5">Build CBSE-format exam papers from PAPER mode questions</p>
        </div>
      </div>

      <div className="flex gap-5 flex-1 min-h-0">
        {/* ── Left: Filters + Question list ── */}
        <div className="flex flex-col flex-1 min-h-0 gap-4">
          {/* Filters */}
          <div className="flex-shrink-0 flex gap-3 flex-wrap">
            <select
              value={syllabusId}
              onChange={(e) => setSyllabusId(e.target.value)}
              className="bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="">— Select Syllabus —</option>
              {syllabi.map((s) => (
                <option key={s.id} value={s.id}>{s.title}</option>
              ))}
            </select>

            <select
              value={unitId}
              onChange={(e) => setUnitId(e.target.value)}
              disabled={!syllabusId}
              className="bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-40"
            >
              <option value="">— All Units —</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>

            <select
              value={chapterId}
              onChange={(e) => setChapterId(e.target.value)}
              disabled={!unitId}
              className="bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-40"
            >
              <option value="">— All Chapters —</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            <button
              onClick={loadQuestions}
              disabled={!syllabusId || loadingQ}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-md font-medium disabled:opacity-40 transition-colors"
            >
              {loadingQ ? "Loading…" : "Load Questions"}
            </button>
          </div>

          {/* Question list */}
          <div className="flex-1 min-h-0 bg-gray-900 border border-gray-800 rounded-lg flex flex-col overflow-hidden">
            {questions.length > 0 && (
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-800 bg-gray-800/30 flex-shrink-0">
                <button
                  onClick={toggleAll}
                  className="flex items-center gap-2 text-xs text-gray-400 hover:text-white transition-colors"
                >
                  {selected.size === questions.length
                    ? <CheckSquare size={14} className="text-blue-400" />
                    : <Square size={14} />}
                  {selected.size === questions.length ? "Deselect all" : `Select all (${questions.length})`}
                </button>
                <span className="text-xs text-gray-500">
                  {selected.size} selected · {totalMarks} marks
                </span>
              </div>
            )}
            <div className="flex-1 overflow-y-auto">
              {!syllabusId ? (
                <p className="text-xs text-gray-600 p-4">Select a syllabus and click "Load Questions".</p>
              ) : loadingQ ? (
                <p className="text-xs text-gray-600 p-4">Loading questions…</p>
              ) : questions.length === 0 ? (
                <p className="text-xs text-gray-600 p-4">No PAPER-mode questions found for these filters.</p>
              ) : (
                <ul>
                  {questions.map((q) => {
                    const checked = selected.has(q.id);
                    return (
                      <li
                        key={q.id}
                        onClick={() => toggleQuestion(q.id)}
                        className={`flex items-start gap-3 px-4 py-3 border-b border-gray-800 cursor-pointer transition-colors ${
                          checked ? "bg-blue-950/30" : "hover:bg-gray-800/40"
                        }`}
                      >
                        <div className="mt-0.5 flex-shrink-0">
                          {checked
                            ? <CheckSquare size={15} className="text-blue-400" />
                            : <Square size={15} className="text-gray-600" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-gray-200 leading-relaxed line-clamp-2">
                            {q.question_text.replace(/\*\*/g, "").replace(/\*/g, "")}
                          </p>
                          <div className="flex gap-3 mt-1 text-[10px] text-gray-600">
                            {q.chapter && <span>{q.chapter.name}</span>}
                            {q.question_type && <span>{q.question_type.name}</span>}
                          </div>
                        </div>
                        <span className="text-[10px] text-gray-500 flex-shrink-0 mt-0.5">
                          [{q.mark?.value ?? 1}M]
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* ── Right: Paper details + Generate ── */}
        <div className="w-72 flex-shrink-0 flex flex-col gap-4">
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-white">Paper Details</h2>

            {[
              { label: "School / Institution Name", value: schoolName, set: setSchoolName, placeholder: "e.g. Delhi Public School" },
              { label: "Exam Title",                value: examTitle,  set: setExamTitle,  placeholder: "e.g. Annual Examination" },
              { label: "Subject",                   value: subject,    set: setSubject,    placeholder: "e.g. Mathematics" },
              { label: "Class",                     value: className,  set: setClassName,  placeholder: "e.g. Class 10" },
              { label: "Time Allowed",              value: timeAllowed,set: setTimeAllowed,placeholder: "e.g. 3 Hours" },
            ].map(({ label, value, set, placeholder }) => (
              <div key={label}>
                <label className="block text-[10px] text-gray-500 mb-1 uppercase tracking-wide">{label}</label>
                <input
                  value={value}
                  onChange={(e) => set(e.target.value)}
                  placeholder={placeholder}
                  className="w-full bg-gray-800 border border-gray-700 rounded-md px-3 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            ))}
          </div>

          {/* Summary */}
          {selected.size > 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <p className="text-[11px] text-gray-500 mb-2">Summary</p>
              <div className="flex justify-between text-xs text-gray-300 mb-1">
                <span>Questions selected</span>
                <span className="font-semibold">{selected.size}</span>
              </div>
              <div className="flex justify-between text-xs text-gray-300">
                <span>Total marks</span>
                <span className="font-semibold text-blue-400">{totalMarks}</span>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-950 border border-red-800 rounded-lg p-3 flex items-start gap-2">
              <X size={13} className="text-red-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-red-300">{error}</p>
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={selected.size === 0 || generating}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {generating
              ? <><Loader2 size={15} className="animate-spin" /> Generating…</>
              : <><Download size={15} /> Generate & Download PDFs</>}
          </button>
          <p className="text-[10px] text-gray-600 text-center">
            Downloads question paper + answer key
          </p>
        </div>
      </div>
    </div>
  );
}
