"use client";

import { useState, useEffect, useCallback } from "react";
import { FileText, CheckSquare, Square, Download, Loader2, X, Shuffle } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

interface Question {
  id:            number;
  question_text: string;
  answer_text:   string;
  chapter:       { name: string } | null;
  subtopic:      { name: string } | null;
  mark:          { value: number } | null;
  question_type: { name: string } | null;
}

interface Syllabus  { id: number; title: string; container_slug: string }
interface Unit      { id: number; name: string }
interface Chapter   { id: number; name: string }
interface AutoCount { mark_id: number; mark_value: number; available: number }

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

const PAPER_DETAILS_FIELDS = [
  { key: "schoolName",  label: "School / Institution Name", placeholder: "e.g. Delhi Public School" },
  { key: "examTitle",   label: "Exam Title",                placeholder: "e.g. Annual Examination" },
  { key: "subject",     label: "Subject",                   placeholder: "e.g. Mathematics" },
  { key: "className",   label: "Class",                     placeholder: "e.g. Class 10" },
  { key: "timeAllowed", label: "Time Allowed",              placeholder: "e.g. 3 Hours" },
] as const;

type DetailsKey = typeof PAPER_DETAILS_FIELDS[number]["key"];
type Details    = Record<DetailsKey, string>;

export default function AdminPaperGeneratorPage() {
  // ── Mode ──────────────────────────────────────────────────────────────────
  const [mode, setMode] = useState<"chapter" | "auto">("chapter");

  // ── Shared ────────────────────────────────────────────────────────────────
  const [syllabi,    setSyllabi]    = useState<Syllabus[]>([]);
  const [syllabusId, setSyllabusId] = useState("");
  const [details, setDetails] = useState<Details>({
    schoolName: "", examTitle: "Annual Examination", subject: "", className: "", timeAllowed: "3 Hours",
  });
  const [generating, setGenerating] = useState(false);
  const [error,      setError]      = useState<string | null>(null);

  // ── Chapter-wise state ────────────────────────────────────────────────────
  const [units,     setUnits]     = useState<Unit[]>([]);
  const [chapters,  setChapters]  = useState<Chapter[]>([]);
  const [unitId,    setUnitId]    = useState("");
  const [chapterId, setChapterId] = useState("");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selected,  setSelected]  = useState<Set<number>>(new Set());
  const [loadingQ,  setLoadingQ]  = useState(false);

  // ── Full Exam (auto) state ─────────────────────────────────────────────────
  const [autoCounts,    setAutoCounts]    = useState<AutoCount[]>([]);
  const [markCounts,    setMarkCounts]    = useState<Record<number, number>>({}); // mark_value → count
  const [loadingCounts, setLoadingCounts] = useState(false);

  // ── Load syllabi ──────────────────────────────────────────────────────────
  useEffect(() => {
    fetch(`${API}/academic/syllabi`)
      .then((r) => r.json())
      .then(setSyllabi)
      .catch(() => {});
  }, []);

  // ── Load units ────────────────────────────────────────────────────────────
  useEffect(() => {
    setUnits([]); setUnitId(""); setChapters([]); setChapterId("");
    if (!syllabusId) return;
    fetch(`${API}/academic/units?syllabus_id=${syllabusId}`)
      .then((r) => r.json()).then(setUnits).catch(() => {});
  }, [syllabusId]);

  useEffect(() => {
    setChapters([]); setChapterId("");
    if (!unitId) return;
    fetch(`${API}/academic/chapters?unit_id=${unitId}`)
      .then((r) => r.json()).then(setChapters).catch(() => {});
  }, [unitId]);

  // ── Load auto counts when syllabus chosen in auto mode ────────────────────
  useEffect(() => {
    if (mode !== "auto" || !syllabusId) { setAutoCounts([]); setMarkCounts({}); return; }
    setLoadingCounts(true);
    fetch(`${API}/papers/auto/counts?syllabus_id=${syllabusId}`)
      .then((r) => r.json())
      .then((data: AutoCount[]) => {
        setAutoCounts(data);
        setMarkCounts(Object.fromEntries(data.map((c) => [c.mark_value, 0])));
      })
      .catch(() => {})
      .finally(() => setLoadingCounts(false));
  }, [syllabusId, mode]);

  // ── Chapter-wise helpers ──────────────────────────────────────────────────
  const loadQuestions = useCallback(() => {
    if (!syllabusId) return;
    setLoadingQ(true); setSelected(new Set());
    const p = new URLSearchParams({ syllabus_id: syllabusId });
    if (unitId)    p.set("unit_id",    unitId);
    if (chapterId) p.set("chapter_id", chapterId);
    fetch(`${API}/papers/questions?${p}`)
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data)) setQuestions(data); })
      .catch(() => {})
      .finally(() => setLoadingQ(false));
  }, [syllabusId, unitId, chapterId]);

  useEffect(() => { setQuestions([]); setSelected(new Set()); }, [syllabusId, unitId, chapterId]);

  const totalMarksChapter = questions.filter((q) => selected.has(q.id)).reduce((s, q) => s + (q.mark?.value ?? 1), 0);

  function toggleQuestion(id: number) {
    setSelected((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }
  function toggleAll() {
    setSelected(selected.size === questions.length ? new Set() : new Set(questions.map((q) => q.id)));
  }

  // ── Auto mode helpers ─────────────────────────────────────────────────────
  const totalMarksAuto = autoCounts.reduce((s, c) => s + c.mark_value * (markCounts[c.mark_value] ?? 0), 0);
  const hasAnyAutoCount = autoCounts.some((c) => (markCounts[c.mark_value] ?? 0) > 0);

  // ── Shared paper detail setter ────────────────────────────────────────────
  function setDetail(key: DetailsKey, val: string) { setDetails((d) => ({ ...d, [key]: val })); }

  // ── Generate (chapter-wise) ───────────────────────────────────────────────
  async function handleGenerateChapter() {
    if (selected.size === 0) return;
    if (!details.schoolName.trim() || !details.subject.trim() || !details.className.trim()) {
      setError("Fill in School Name, Subject, and Class before generating."); return;
    }
    setGenerating(true); setError(null);
    try {
      const res = await fetch(`${API}/papers/admin/generate`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question_ids: [...selected],
          school_name:  details.schoolName.trim(),
          exam_title:   details.examTitle.trim()   || "Examination",
          subject:      details.subject.trim(),
          class_name:   details.className.trim(),
          time_allowed: details.timeAllowed.trim() || "3 Hours",
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json() as { question_pdf: string; answer_key_pdf: string };
      const safe = details.subject.replace(/\s+/g, "_");
      downloadBase64Pdf(data.question_pdf,   `${safe}_Question_Paper.pdf`);
      downloadBase64Pdf(data.answer_key_pdf, `${safe}_Answer_Key.pdf`);
    } catch (err: any) {
      setError(err?.message ?? "Generation failed");
    } finally { setGenerating(false); }
  }

  // ── Generate (full exam / auto) ───────────────────────────────────────────
  async function handleGenerateAuto() {
    if (!hasAnyAutoCount) return;
    if (!details.schoolName.trim() || !details.subject.trim() || !details.className.trim()) {
      setError("Fill in School Name, Subject, and Class before generating."); return;
    }
    const markCountsArr = autoCounts
      .filter((c) => (markCounts[c.mark_value] ?? 0) > 0)
      .map((c) => ({ mark_value: c.mark_value, count: markCounts[c.mark_value]! }));

    setGenerating(true); setError(null);
    try {
      const res = await fetch(`${API}/papers/admin/auto-generate`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          syllabus_id:  Number(syllabusId),
          mark_counts:  markCountsArr,
          school_name:  details.schoolName.trim(),
          exam_title:   details.examTitle.trim()   || "Examination",
          subject:      details.subject.trim(),
          class_name:   details.className.trim(),
          time_allowed: details.timeAllowed.trim() || "3 Hours",
        }),
      });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error ?? "Generation failed"); }
      const data = await res.json() as { question_pdf: string; answer_key_pdf: string };
      const safe = details.subject.replace(/\s+/g, "_");
      downloadBase64Pdf(data.question_pdf,   `${safe}_Question_Paper.pdf`);
      downloadBase64Pdf(data.answer_key_pdf, `${safe}_Answer_Key.pdf`);
    } catch (err: any) {
      setError(err?.message ?? "Generation failed");
    } finally { setGenerating(false); }
  }

  const canGenerate = mode === "chapter" ? selected.size > 0 : hasAnyAutoCount;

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

      {/* ── Mode tabs ── */}
      <div className="flex-shrink-0 flex gap-1 bg-gray-800/60 border border-gray-700 rounded-lg p-1 w-fit">
        {([["chapter", "Chapter-wise"], ["auto", "Full Exam"]] as const).map(([m, label]) => (
          <button key={m} onClick={() => { setMode(m); setError(null); }}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-medium transition-colors ${
              mode === m ? "bg-blue-600 text-white" : "text-gray-400 hover:text-white"
            }`}>
            {m === "auto" && <Shuffle size={12} />}
            {label}
          </button>
        ))}
      </div>

      <div className="flex gap-5 flex-1 min-h-0">
        {/* ── Left panel ── */}
        <div className="flex flex-col flex-1 min-h-0 gap-4">

          {/* Syllabus selector (both modes) */}
          <div className="flex-shrink-0 flex gap-3 flex-wrap">
            <select value={syllabusId} onChange={(e) => setSyllabusId(e.target.value)}
              className="bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-1 focus:ring-blue-500">
              <option value="">— Select Syllabus —</option>
              {syllabi.map((s) => <option key={s.id} value={s.id}>{s.container_slug || s.title}</option>)}
            </select>

            {mode === "chapter" && <>
              <select value={unitId} onChange={(e) => setUnitId(e.target.value)} disabled={!syllabusId}
                className="bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-40">
                <option value="">— All Units —</option>
                {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
              <select value={chapterId} onChange={(e) => setChapterId(e.target.value)} disabled={!unitId}
                className="bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-40">
                <option value="">— All Chapters —</option>
                {chapters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <button onClick={loadQuestions} disabled={!syllabusId || loadingQ}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-md font-medium disabled:opacity-40 transition-colors">
                {loadingQ ? "Loading…" : "Load Questions"}
              </button>
            </>}
          </div>

          {/* ── Chapter-wise: question list ── */}
          {mode === "chapter" && (
            <div className="flex-1 min-h-0 bg-gray-900 border border-gray-800 rounded-lg flex flex-col overflow-hidden">
              {questions.length > 0 && (
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-800 bg-gray-800/30 flex-shrink-0">
                  <button onClick={toggleAll} className="flex items-center gap-2 text-xs text-gray-400 hover:text-white transition-colors">
                    {selected.size === questions.length ? <CheckSquare size={14} className="text-blue-400" /> : <Square size={14} />}
                    {selected.size === questions.length ? "Deselect all" : `Select all (${questions.length})`}
                  </button>
                  <span className="text-xs text-gray-500">{selected.size} selected · {totalMarksChapter} marks</span>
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
                        <li key={q.id} onClick={() => toggleQuestion(q.id)}
                          className={`flex items-start gap-3 px-4 py-3 border-b border-gray-800 cursor-pointer transition-colors ${checked ? "bg-blue-950/30" : "hover:bg-gray-800/40"}`}>
                          <div className="mt-0.5 flex-shrink-0">
                            {checked ? <CheckSquare size={15} className="text-blue-400" /> : <Square size={15} className="text-gray-600" />}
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
                          <span className="text-[10px] text-gray-500 flex-shrink-0 mt-0.5">[{q.mark?.value ?? 1}M]</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* ── Full Exam: mark count table ── */}
          {mode === "auto" && (
            <div className="flex-1 min-h-0 bg-gray-900 border border-gray-800 rounded-lg flex flex-col overflow-hidden">
              {!syllabusId ? (
                <p className="text-xs text-gray-600 p-4">Select a syllabus above to see available mark types.</p>
              ) : loadingCounts ? (
                <p className="text-xs text-gray-600 p-4">Loading mark types…</p>
              ) : autoCounts.length === 0 ? (
                <p className="text-xs text-gray-600 p-4">No PAPER-mode questions found for this syllabus.</p>
              ) : (
                <>
                  <div className="px-4 py-2.5 border-b border-gray-800 bg-gray-800/30 grid grid-cols-4 text-[10px] text-gray-500 uppercase tracking-wider font-semibold">
                    <span>Mark Type</span>
                    <span className="text-center">Available</span>
                    <span className="text-center">Count</span>
                    <span className="text-right">Subtotal</span>
                  </div>
                  <div className="flex-1 overflow-y-auto">
                    {autoCounts.map((c) => {
                      const cnt = markCounts[c.mark_value] ?? 0;
                      return (
                        <div key={c.mark_value} className="grid grid-cols-4 items-center px-4 py-3 border-b border-gray-800 gap-2">
                          <span className="text-sm font-semibold text-white">{c.mark_value} Mark{c.mark_value > 1 ? "s" : ""}</span>
                          <span className="text-xs text-gray-500 text-center">{c.available} ques.</span>
                          <div className="flex justify-center">
                            <input
                              type="text" inputMode="numeric" pattern="[0-9]*"
                              value={cnt === 0 ? "" : cnt} placeholder="0"
                              onChange={(e) => {
                                const v = Math.max(0, parseInt(e.target.value.replace(/\D/g, "")) || 0);
                                setMarkCounts((prev) => ({ ...prev, [c.mark_value]: v }));
                              }}
                              className="w-20 bg-gray-800 border border-gray-700 rounded-md px-2 py-1 text-sm text-center text-gray-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </div>
                          <span className="text-sm text-blue-400 font-semibold text-right">
                            {cnt > 0 ? `${cnt * c.mark_value}M` : "—"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="px-4 py-3 border-t border-gray-700 flex justify-between items-center bg-gray-800/30">
                    <span className="text-xs text-gray-500">Total marks</span>
                    <span className="text-lg font-bold text-blue-400">{totalMarksAuto}M</span>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* ── Right: Paper details + Generate ── */}
        <div className="w-72 flex-shrink-0 flex flex-col gap-4">
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-white">Paper Details</h2>
            {PAPER_DETAILS_FIELDS.map(({ key, label, placeholder }) => (
              <div key={key}>
                <label className="block text-[10px] text-gray-500 mb-1 uppercase tracking-wide">{label}</label>
                <input value={details[key]} onChange={(e) => setDetail(key, e.target.value)} placeholder={placeholder}
                  className="w-full bg-gray-800 border border-gray-700 rounded-md px-3 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
            ))}
          </div>

          {/* Summary */}
          {canGenerate && (
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <p className="text-[11px] text-gray-500 mb-2">Summary</p>
              {mode === "chapter" ? <>
                <div className="flex justify-between text-xs text-gray-300 mb-1">
                  <span>Questions selected</span><span className="font-semibold">{selected.size}</span>
                </div>
                <div className="flex justify-between text-xs text-gray-300">
                  <span>Total marks</span><span className="font-semibold text-blue-400">{totalMarksChapter}</span>
                </div>
              </> : <>
                {autoCounts.filter((c) => (markCounts[c.mark_value] ?? 0) > 0).map((c) => (
                  <div key={c.mark_value} className="flex justify-between text-xs text-gray-300 mb-0.5">
                    <span>{markCounts[c.mark_value]} × {c.mark_value}M</span>
                    <span>{markCounts[c.mark_value]! * c.mark_value}M</span>
                  </div>
                ))}
                <div className="flex justify-between text-xs font-semibold text-gray-200 pt-1.5 mt-1 border-t border-gray-700">
                  <span>Total marks</span><span className="text-blue-400">{totalMarksAuto}</span>
                </div>
              </>}
            </div>
          )}

          {error && (
            <div className="bg-red-950 border border-red-800 rounded-lg p-3 flex items-start gap-2">
              <X size={13} className="text-red-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-red-300">{error}</p>
            </div>
          )}

          <button
            onClick={mode === "chapter" ? handleGenerateChapter : handleGenerateAuto}
            disabled={!canGenerate || generating}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {generating
              ? <><Loader2 size={15} className="animate-spin" /> Generating…</>
              : <><Download size={15} /> Generate & Download PDFs</>}
          </button>
          <p className="text-[10px] text-gray-600 text-center">Downloads question paper + answer key</p>
        </div>
      </div>
    </div>
  );
}
