"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Megaphone, CheckSquare, Square, Download, Loader2, X, Copy, Check, ExternalLink, Zap } from "lucide-react";

// ─── SearchableSelect ─────────────────────────────────────────────────────────
const inputCls = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-sm text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-purple-500";

interface SearchableSelectProps {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  className?: string;
}

function SearchableSelect({ value, onChange, options, placeholder = "Search...", className = "" }: SearchableSelectProps) {
  const [query, setQuery] = useState("");
  const [open,  setOpen]  = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);
  const filtered = query
    ? options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()))
    : options;

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <input
        value={open ? query : (selected?.label ?? "")}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => { setQuery(""); setOpen(true); }}
        placeholder={placeholder}
        className={`${inputCls} w-full cursor-text`}
      />
      {open && filtered.length > 0 && (
        <div className="absolute z-50 mt-1 w-full max-h-56 overflow-y-auto bg-gray-800 border border-gray-700 rounded-md shadow-lg">
          {value && (
            <div
              className="px-3 py-2 text-xs text-gray-500 hover:bg-gray-700 cursor-pointer"
              onMouseDown={() => { onChange(""); setQuery(""); setOpen(false); }}
            >
              Clear selection
            </div>
          )}
          {filtered.map((o) => (
            <div
              key={o.value}
              onMouseDown={() => { onChange(o.value); setQuery(""); setOpen(false); }}
              className={`px-3 py-2 text-xs cursor-pointer hover:bg-gray-700 ${o.value === value ? "text-purple-400" : "text-gray-200"}`}
            >
              {o.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://openschools.space";

interface Question {
  id:            number;
  question_text: string;
  answer_text:   string;
  chapter:       { name: string } | null;
  subtopic:      { name: string } | null;
  mark:          { value: number } | null;
  question_type: { name: string } | null;
}

interface Syllabus {
  id:               number;
  container_slug:   string;
  subject?:         { name: string } | null;
  grade?:           { name: string } | null;
  program?:         { name: string } | null;
  specialization?:  { name: string } | null;
  semester?:        { number: number } | null;
  competitive_exam?:{ name: string } | null;
  exam_level?:      { name: string } | null;
  exam_paper?:      { name: string } | null;
}

function deriveSyllabusFields(s: Syllabus): { subject: string; level: string } {
  const subject = s.subject?.name ?? "";
  let level = "";
  if (s.grade) {
    level = s.grade.name;
  } else if (s.program) {
    const parts = [s.program.name];
    if (s.specialization) parts.push(`(${s.specialization.name})`);
    if (s.semester)       parts.push(`— Sem ${s.semester.number}`);
    level = parts.join(" ");
  } else if (s.competitive_exam) {
    const parts = [s.competitive_exam.name];
    if (s.exam_level) parts.push(`— ${s.exam_level.name}`);
    if (s.exam_paper) parts.push(`(${s.exam_paper.name})`);
    level = parts.join(" ");
  }
  return { subject, level };
}
interface Unit     { id: number; name: string }
interface Chapter  { id: number; name: string }

interface PastPaper {
  id:         number;
  token:      string;
  title:      string;
  subject:    string;
  class_name: string;
  created_at: string;
}

interface AutoCount { mark_id: number; mark_value: number; available: number }

function downloadBase64Pdf(b64: string, filename: string) {
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const blob  = new Blob([bytes], { type: "application/pdf" });
  const url   = URL.createObjectURL(blob);
  const a     = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export default function AdminMarketingPaperPage() {
  // ── Filters
  const [syllabi,    setSyllabi]    = useState<Syllabus[]>([]);
  const [units,      setUnits]      = useState<Unit[]>([]);
  const [chapters,   setChapters]   = useState<Chapter[]>([]);
  const [syllabusId, setSyllabusId] = useState("");
  const [unitId,     setUnitId]     = useState("");
  const [chapterId,  setChapterId]  = useState("");

  // ── Questions
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selected,  setSelected]  = useState<Set<number>>(new Set());
  const [loadingQ,  setLoadingQ]  = useState(false);

  // ── Paper details
  const [title,       setTitle]       = useState("");
  const [examTitle,   setExamTitle]   = useState("Practice Paper");
  const [subject,     setSubject]     = useState("");
  const [className,   setClassName]   = useState("");
  const [timeAllowed, setTimeAllowed] = useState("No time limit");

  // ── Generation
  const [generating, setGenerating] = useState(false);
  const [error,      setError]      = useState<string | null>(null);
  const [generated,  setGenerated]  = useState<{ token: string; answerUrl: string } | null>(null);
  const [copied,     setCopied]     = useState(false);

  // ── Past papers
  const [pastPapers, setPastPapers] = useState<PastPaper[]>([]);

  // ── Debug
  const [syllabiFetchError, setSyllabiFetchError] = useState<string | null>(null);

  // ── Tab
  const [tab, setTab] = useState<"manual" | "bymark">("bymark");

  // ── By-mark tab state
  const [bmSyllabusId,  setBmSyllabusId]  = useState("");
  const [bmCounts,      setBmCounts]      = useState<AutoCount[]>([]);
  const [bmLoadingC,    setBmLoadingC]    = useState(false);
  const [bmSubject,     setBmSubject]     = useState("");
  const [bmClassName,   setBmClassName]   = useState("");
  const [bmGenerating,  setBmGenerating]  = useState<number | null>(null); // mark_value being generated
  const [bmError,       setBmError]       = useState<string | null>(null);
  const [bmGenerated,   setBmGenerated]   = useState<{ mark_value: number; token: string; answerUrl: string; count: number } | null>(null);
  const [bmCopied,      setBmCopied]      = useState(false);

  useEffect(() => {
    fetch(`${API}/academic/syllabi`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((data) => { if (Array.isArray(data)) setSyllabi(data); else setSyllabiFetchError(`Unexpected response: ${JSON.stringify(data).slice(0, 100)}`); })
      .catch((err) => setSyllabiFetchError(String(err)));
    fetch(`${API}/papers/marketing/list`)
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data)) setPastPapers(data); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setUnits([]); setUnitId(""); setChapters([]); setChapterId("");
    if (!syllabusId) return;
    const syl = syllabi.find((s) => String(s.id) === syllabusId);
    if (syl) {
      const { subject: sub, level } = deriveSyllabusFields(syl);
      if (sub)   setSubject(sub);
      if (level) setClassName(level);
    }
    fetch(`${API}/academic/units?syllabus_id=${syllabusId}`).then((r) => r.json()).then(setUnits).catch(() => {});
  }, [syllabusId, syllabi]);

  useEffect(() => {
    setChapters([]); setChapterId("");
    if (!unitId) return;
    fetch(`${API}/academic/chapters?unit_id=${unitId}`).then((r) => r.json()).then(setChapters).catch(() => {});
  }, [unitId]);

  const loadQuestions = useCallback(() => {
    if (!syllabusId) return;
    setLoadingQ(true);
    setSelected(new Set());
    const params = new URLSearchParams({ syllabus_id: syllabusId });
    if (unitId)    params.set("unit_id",    unitId);
    if (chapterId) params.set("chapter_id", chapterId);
    fetch(`${API}/papers/practice-questions?${params}`)
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data)) setQuestions(data); })
      .catch(() => {})
      .finally(() => setLoadingQ(false));
  }, [syllabusId, unitId, chapterId]);

  useEffect(() => { setQuestions([]); setSelected(new Set()); }, [syllabusId, unitId, chapterId]);

  // Load mark counts when syllabus changes in by-mark tab
  useEffect(() => {
    setBmCounts([]); setBmError(null); setBmGenerated(null);
    if (!bmSyllabusId) return;
    // Auto-fill subject/class from syllabus
    const syl = syllabi.find((s) => String(s.id) === bmSyllabusId);
    if (syl) {
      const { subject: sub, level } = deriveSyllabusFields(syl);
      if (sub)   setBmSubject(sub);
      if (level) setBmClassName(level);
    }
    setBmLoadingC(true);
    fetch(`${API}/papers/auto/counts?syllabus_id=${bmSyllabusId}`)
      .then((r) => r.json())
      .then((data: AutoCount[]) => setBmCounts(data))
      .catch(() => setBmError("Failed to load mark counts"))
      .finally(() => setBmLoadingC(false));
  }, [bmSyllabusId, syllabi]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleBmGenerate(markValue: number) {
    setBmError(null); setBmGenerated(null); setBmGenerating(markValue);
    try {
      const subject   = bmSubject   || "Subject";
      const className = bmClassName || "Class";
      const res = await fetch(`${API}/papers/admin/marketing/generate-by-mark`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          syllabus_id:  Number(bmSyllabusId),
          mark_value:   markValue,
          title:        `${subject} — ${className} (${markValue}-Mark Questions)`,
          exam_title:   "Important Questions",
          subject,
          class_name:   className,
          time_allowed: "No time limit",
        }),
      });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error ?? "Generation failed"); }
      const data = await res.json() as { pdf: string; token: string; answer_url: string; question_count: number };
      downloadBase64Pdf(data.pdf, `${subject.replace(/\s+/g, "_")}_${markValue}M_Marketing.pdf`);
      setBmGenerated({ mark_value: markValue, token: data.token, answerUrl: data.answer_url, count: data.question_count });
      fetch(`${API}/papers/marketing/list`).then((r) => r.json()).then(setPastPapers).catch(() => {});
    } catch (err: unknown) {
      setBmError(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setBmGenerating(null);
    }
  }

  async function copyBmUrl(url: string) {
    try { await navigator.clipboard.writeText(url); setBmCopied(true); setTimeout(() => setBmCopied(false), 2000); } catch { /* ignore */ }
  }

  const totalMarks = questions
    .filter((q) => selected.has(q.id))
    .reduce((s, q) => s + (q.mark?.value ?? 1), 0);

  function toggleQuestion(id: number) {
    setSelected((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  function toggleAll() {
    setSelected(selected.size === questions.length ? new Set() : new Set(questions.map((q) => q.id)));
  }

  async function handleGenerate() {
    if (selected.size === 0) return;
    if (!title.trim() || !subject.trim() || !className.trim()) {
      setError("Fill in Title, Subject, and Class / Level before generating."); return;
    }
    setGenerating(true); setError(null); setGenerated(null);
    try {
      const res = await fetch(`${API}/papers/marketing/generate`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question_ids: [...selected],
          title:        title.trim(),
          exam_title:   examTitle.trim() || "Practice Paper",
          subject:      subject.trim(),
          class_name:   className.trim(),
          time_allowed: timeAllowed.trim() || "No time limit",
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json() as { pdf: string; token: string; answer_url: string };
      downloadBase64Pdf(data.pdf, `${subject.replace(/\s+/g, "_")}_Marketing_Paper.pdf`);
      setGenerated({ token: data.token, answerUrl: data.answer_url });
      // Refresh past papers list
      fetch(`${API}/papers/marketing/list`).then((r) => r.json()).then(setPastPapers).catch(() => {});
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setGenerating(false);
    }
  }

  async function copyUrl(url: string) {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
  }

  return (
    <div className="flex flex-col h-full gap-5">
      {/* Header */}
      <div className="flex-shrink-0 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Megaphone size={20} className="text-purple-400" />
          <div>
            <h1 className="text-2xl font-bold text-white">Marketing Paper</h1>
            <p className="text-sm text-gray-500 mt-0.5">Generate shareable papers that drive students to the practice page</p>
          </div>
        </div>
        {/* Tab switcher */}
        <div className="flex gap-1 p-1 bg-gray-900 border border-gray-800 rounded-lg">
          {([["bymark", Zap, "By Mark Type"], ["manual", CheckSquare, "Manual Select"]] as const).map(([t, Icon, label]) => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors ${tab === t ? "bg-purple-600 text-white" : "text-gray-400 hover:text-white"}`}>
              <Icon size={12} />{label}
            </button>
          ))}
        </div>
      </div>

      {/* ── By Mark Type tab ───────────────────────────────────────────────────── */}
      {tab === "bymark" && (
        <div className="flex gap-5 flex-1 min-h-0">
          {/* Left: syllabus + mark table */}
          <div className="flex flex-col flex-1 min-h-0 gap-4">
            <div className="flex-shrink-0 flex items-center gap-3 flex-wrap">
              <SearchableSelect
                value={bmSyllabusId}
                onChange={setBmSyllabusId}
                options={syllabi.map((s) => ({ value: String(s.id), label: s.container_slug }))}
                placeholder="Search syllabus…"
                className="w-72"
              />
              {bmSyllabusId && bmSubject && (
                <span className="text-xs text-gray-500">{bmSubject} · {bmClassName}</span>
              )}
            </div>

            {syllabiFetchError && <p className="text-[11px] text-red-400">{syllabiFetchError}</p>}

            <div className="flex-1 min-h-0 bg-gray-900 border border-gray-800 rounded-lg flex flex-col overflow-hidden">
              {!bmSyllabusId ? (
                <p className="text-xs text-gray-600 p-5">Select a syllabus to see available mark types.</p>
              ) : bmLoadingC ? (
                <div className="flex items-center gap-2 p-5 text-xs text-gray-600"><Loader2 size={13} className="animate-spin" /> Loading…</div>
              ) : bmCounts.length === 0 ? (
                <p className="text-xs text-gray-600 p-5">No PAPER-mode questions found for this syllabus.</p>
              ) : (
                <>
                  <div className="grid grid-cols-3 px-5 py-2 text-[10px] uppercase tracking-wider font-semibold text-gray-600 border-b border-gray-800 bg-gray-800/40">
                    <span>Mark Type</span>
                    <span className="text-center">Questions</span>
                    <span className="text-right">Action</span>
                  </div>
                  {bmCounts.map((c) => (
                    <div key={c.mark_value} className="grid grid-cols-3 items-center px-5 py-3 gap-2 border-b border-gray-800">
                      <span className="text-sm font-semibold text-gray-200">{c.mark_value} Mark{c.mark_value > 1 ? "s" : ""}</span>
                      <span className="text-sm text-center text-purple-400 font-semibold">{c.available}</span>
                      <div className="flex justify-end">
                        <button
                          onClick={() => handleBmGenerate(c.mark_value)}
                          disabled={bmGenerating !== null}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-md disabled:opacity-40 transition-colors"
                        >
                          {bmGenerating === c.mark_value
                            ? <><Loader2 size={11} className="animate-spin" /> Generating…</>
                            : <><Download size={11} /> Generate PDF</>}
                        </button>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>

            {/* Error */}
            {bmError && (
              <div className="flex-shrink-0 bg-red-950 border border-red-800 rounded-lg p-3 flex items-start gap-2">
                <X size={13} className="text-red-400 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-red-300">{bmError}</p>
              </div>
            )}

            {/* Success */}
            {bmGenerated && (
              <div className="flex-shrink-0 bg-purple-950/40 border border-purple-800/50 rounded-lg p-4 flex flex-col gap-2">
                <p className="text-xs font-semibold text-purple-300">
                  Generated! {bmGenerated.count} questions · {bmGenerated.mark_value}-mark PDF downloaded.
                </p>
                <p className="text-[10px] text-gray-400">Share this link — students see answers without signing in:</p>
                <div className="flex gap-1">
                  <input readOnly value={bmGenerated.answerUrl}
                    className="flex-1 min-w-0 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-[10px] text-gray-300" />
                  <button onClick={() => copyBmUrl(bmGenerated!.answerUrl)}
                    className="p-1.5 bg-gray-700 hover:bg-gray-600 rounded transition-colors" title="Copy URL">
                    {bmCopied ? <Check size={12} className="text-green-400" /> : <Copy size={12} className="text-gray-300" />}
                  </button>
                  <a href={bmGenerated.answerUrl} target="_blank" rel="noreferrer"
                    className="p-1.5 bg-gray-700 hover:bg-gray-600 rounded transition-colors" title="Open">
                    <ExternalLink size={12} className="text-gray-300" />
                  </a>
                </div>
              </div>
            )}

            {/* Past papers */}
            {pastPapers.length > 0 && (
              <div className="flex-shrink-0 bg-gray-900 border border-gray-800 rounded-lg p-4">
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Past Marketing Papers</h3>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {pastPapers.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-200 truncate">{p.title}</p>
                        <p className="text-[10px] text-gray-600">{p.subject} · {p.class_name} · {new Date(p.created_at).toLocaleDateString()}</p>
                      </div>
                      <div className="flex gap-1 flex-shrink-0">
                        <a href={`${APP_URL}/practice/paper/${p.token}`} target="_blank" rel="noreferrer"
                          className="p-1.5 rounded bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition-colors" title="Open answer page">
                          <ExternalLink size={12} />
                        </a>
                        <button onClick={() => copyUrl(`${APP_URL}/practice/paper/${p.token}`)}
                          className="p-1.5 rounded bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition-colors" title="Copy answer URL">
                          <Copy size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: info panel */}
          <div className="w-72 flex-shrink-0 flex flex-col gap-4">
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 space-y-3">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2"><Zap size={14} className="text-purple-400" /> How it works</h2>
              <ul className="text-xs text-gray-400 space-y-2">
                <li>1. Select a syllabus above.</li>
                <li>2. The table shows how many questions exist per mark type.</li>
                <li>3. Click <strong className="text-white">Generate PDF</strong> for any mark type — all questions of that type are included automatically.</li>
                <li>4. The PDF downloads immediately. Each question has a link to its answer on the practice page.</li>
                <li>5. Share the <strong className="text-white">answer URL</strong> on Reddit, WhatsApp, etc. to drive traffic.</li>
              </ul>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 text-[11px] text-gray-500 leading-relaxed">
              <p className="font-semibold text-gray-400 mb-1">Tip</p>
              For CBSE Class 12 Economics with 200 questions, you&apos;ll generate 4 PDFs — one per mark type. Each PDF only contains questions of that mark value.
            </div>
          </div>
        </div>
      )}

      {/* ── Manual tab ─────────────────────────────────────────────────────────── */}
      {tab === "manual" && (
      <div className="flex gap-5 flex-1 min-h-0">
        {/* Left: Question browser */}
        <div className="flex flex-col flex-1 min-h-0 gap-4">
          {/* Filters */}
          <div className="flex-shrink-0 flex gap-3 flex-wrap">
            <SearchableSelect
              value={syllabusId}
              onChange={setSyllabusId}
              options={syllabi.map((s) => ({ value: String(s.id), label: s.container_slug }))}
              placeholder="Search syllabus…"
              className="w-64"
            />
            <select
              value={unitId} onChange={(e) => setUnitId(e.target.value)} disabled={!syllabusId}
              className="bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-1 focus:ring-purple-500 disabled:opacity-40"
            >
              <option value="">— All Units —</option>
              {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
            <select
              value={chapterId} onChange={(e) => setChapterId(e.target.value)} disabled={!unitId}
              className="bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-1 focus:ring-purple-500 disabled:opacity-40"
            >
              <option value="">— All Chapters —</option>
              {chapters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button
              onClick={loadQuestions} disabled={!syllabusId || loadingQ}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-md font-medium disabled:opacity-40 transition-colors"
            >
              {loadingQ ? "Loading…" : "Load Questions"}
            </button>
          </div>

          {/* Syllabi fetch error */}
          {syllabiFetchError && (
            <p className="text-[11px] text-red-400 flex-shrink-0">
              Could not load syllabi — <code className="font-mono">{syllabiFetchError}</code>
              {" · "}<span className="text-gray-500">API: {API}</span>
            </p>
          )}

          {/* Note */}
          <p className="text-[11px] text-gray-600 flex-shrink-0">
            Showing <span className="text-purple-400">PRACTICE mode</span> questions — these appear on the practice page and in your marketing PDF.
          </p>

          {/* Question list */}
          <div className="flex-1 min-h-0 bg-gray-900 border border-gray-800 rounded-lg flex flex-col overflow-hidden">
            {questions.length > 0 && (
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-800 bg-gray-800/30 flex-shrink-0">
                <button onClick={toggleAll} className="flex items-center gap-2 text-xs text-gray-400 hover:text-white transition-colors">
                  {selected.size === questions.length
                    ? <CheckSquare size={14} className="text-purple-400" />
                    : <Square size={14} />}
                  {selected.size === questions.length ? "Deselect all" : `Select all (${questions.length})`}
                </button>
                <span className="text-xs text-gray-500">{selected.size} selected · {totalMarks} marks</span>
              </div>
            )}
            <div className="flex-1 overflow-y-auto">
              {!syllabusId ? (
                <p className="text-xs text-gray-600 p-4">Select a syllabus and click "Load Questions".</p>
              ) : loadingQ ? (
                <p className="text-xs text-gray-600 p-4">Loading questions…</p>
              ) : questions.length === 0 ? (
                <p className="text-xs text-gray-600 p-4">No PRACTICE-mode questions found. Generate and approve practice questions first.</p>
              ) : (
                <ul>
                  {questions.map((q) => {
                    const checked = selected.has(q.id);
                    return (
                      <li
                        key={q.id}
                        onClick={() => toggleQuestion(q.id)}
                        className={`flex items-start gap-3 px-4 py-3 border-b border-gray-800 cursor-pointer transition-colors ${checked ? "bg-purple-950/30" : "hover:bg-gray-800/40"}`}
                      >
                        <div className="mt-0.5 flex-shrink-0">
                          {checked
                            ? <CheckSquare size={15} className="text-purple-400" />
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
                        <span className="text-[10px] text-gray-500 flex-shrink-0 mt-0.5">[{q.mark?.value ?? 1}M]</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Past papers */}
          {pastPapers.length > 0 && (
            <div className="flex-shrink-0 bg-gray-900 border border-gray-800 rounded-lg p-4">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Past Marketing Papers</h3>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {pastPapers.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-200 truncate">{p.title}</p>
                      <p className="text-[10px] text-gray-600">{p.subject} · {p.class_name} · {new Date(p.created_at).toLocaleDateString()}</p>
                    </div>
                    <div className="flex gap-1 flex-shrink-0">
                      <a
                        href={`${APP_URL}/practice/paper/${p.token}`}
                        target="_blank" rel="noreferrer"
                        className="p-1.5 rounded bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition-colors"
                        title="Open answer page"
                      >
                        <ExternalLink size={12} />
                      </a>
                      <button
                        onClick={() => copyUrl(`${APP_URL}/practice/paper/${p.token}`)}
                        className="p-1.5 rounded bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition-colors"
                        title="Copy answer URL"
                      >
                        <Copy size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Details + Generate */}
        <div className="w-72 flex-shrink-0 flex flex-col gap-4">
          <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-white">Paper Details</h2>
            {[
              { label: "Paper Title",   value: title,       set: setTitle,       placeholder: "e.g. CBSE Physics Chap 1-3" },
              { label: "Exam Title",    value: examTitle,   set: setExamTitle,   placeholder: "e.g. Practice Paper" },
              { label: "Subject",        value: subject,     set: setSubject,     placeholder: "e.g. Physics" },
              { label: "Class / Level", value: className,   set: setClassName,   placeholder: "e.g. Class 12 / Sem 3 / JEE" },
              { label: "Time Allowed",  value: timeAllowed, set: setTimeAllowed, placeholder: "e.g. No time limit" },
            ].map(({ label, value, set, placeholder }) => (
              <div key={label}>
                <label className="block text-[10px] text-gray-500 mb-1 uppercase tracking-wide">{label}</label>
                <input
                  value={value} onChange={(e) => set(e.target.value)} placeholder={placeholder}
                  className="w-full bg-gray-800 border border-gray-700 rounded-md px-3 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-purple-500"
                />
              </div>
            ))}
          </div>

          {selected.size > 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <p className="text-[11px] text-gray-500 mb-2">Summary</p>
              <div className="flex justify-between text-xs text-gray-300 mb-1">
                <span>Questions selected</span><span className="font-semibold">{selected.size}</span>
              </div>
              <div className="flex justify-between text-xs text-gray-300">
                <span>Total marks</span><span className="font-semibold text-purple-400">{totalMarks}</span>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-950 border border-red-800 rounded-lg p-3 flex items-start gap-2">
              <X size={13} className="text-red-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-red-300">{error}</p>
            </div>
          )}

          {generated && (
            <div className="bg-purple-950/40 border border-purple-800/50 rounded-lg p-4 flex flex-col gap-2">
              <p className="text-xs font-semibold text-purple-300">Paper generated!</p>
              <p className="text-[10px] text-gray-400">Share this URL — students see answers without signing in:</p>
              <div className="flex gap-1">
                <input
                  readOnly value={generated.answerUrl}
                  className="flex-1 min-w-0 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-[10px] text-gray-300"
                />
                <button
                  onClick={() => copyUrl(generated.answerUrl)}
                  className="p-1.5 bg-gray-700 hover:bg-gray-600 rounded transition-colors"
                  title="Copy URL"
                >
                  {copied ? <Check size={12} className="text-green-400" /> : <Copy size={12} className="text-gray-300" />}
                </button>
              </div>
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={selected.size === 0 || generating}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {generating
              ? <><Loader2 size={15} className="animate-spin" /> Generating…</>
              : <><Download size={15} /> Generate & Download PDF</>}
          </button>
          <p className="text-[10px] text-gray-600 text-center">
            PDF has the answer URL embedded · students click it to view answers on the practice page
          </p>
        </div>
      </div>
      )}
    </div>
  );
}
