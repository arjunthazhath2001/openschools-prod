"use client";

import { useState, useEffect, useRef } from "react";

const API       = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const inputCls  = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500";
const selectCls = `${inputCls} cursor-pointer [color-scheme:dark]`;

// ─── SearchableSelect ─────────────────────────────────────────────────────────

interface SearchableSelectProps {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  className?: string;
}

function SearchableSelect({ value, onChange, options, placeholder = "Search...", className = "" }: SearchableSelectProps) {
  const [query,  setQuery]  = useState("");
  const [open,   setOpen]   = useState(false);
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
              className={`px-3 py-2 text-xs cursor-pointer hover:bg-gray-700 ${o.value === value ? "text-blue-400" : "text-gray-200"}`}
            >
              {o.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Types ────────────────────────────────────────────────────────────────────

type QuestionMode = "PRACTICE" | "CONTEST" | "PAPER";
type EvalType     = "NUMERIC" | "TEXT";

interface ModeRef { id: number; name: QuestionMode; is_active: boolean; }

interface Syllabus { id: number; title: string; container_slug: string; }

interface Batch {
  id: number; syllabus_id: number; unit_id: number | null; chapter_id: number;
  subtopic_id: number | null; mark_id: number; question_type_id: number | null;
  difficulty_level_id: number; mode_id: number; generated_at: string; is_active: boolean;
  input_tokens: number; output_tokens: number;
  syllabus:         { title: string; container_slug: string };
  unit:             { name: string } | null;
  chapter:          { name: string };
  subtopic:         { name: string } | null;
  mark:             { value: number };
  difficulty_level: { level: string };
  mode:             { name: QuestionMode };
  question_type:    { name: string } | null;
  _count:           { questions: number };
}

interface Question {
  id: number; syllabus_id: number; chapter_id: number; subtopic_id: number;
  generation_batch_id: number; mark_id: number; difficulty_level_id: number;
  mode_id: number; question_text: string; answer_text: string;
  quiz_question: string; quiz_expected_answer: string;
  evaluation_type: EvalType; is_approved: boolean; is_active: boolean;
  chapter:          { name: string };
  subtopic:         { name: string };
  generation_batch: { id: number; generated_at: string };
  mark:             { value: number };
  difficulty_level: { level: string };
  mode:             { name: QuestionMode };
  question_type:    { name: string } | null;
}

type Tab = "modes" | "batches" | "questions" | "stats";

interface SyllabusStat {
  id: number; title: string; container_slug: string;
  syllabus_id: number; total: number; approved: number;
  by_mode: Record<string, number>;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function StatusDot({ active }: { active: boolean }) {
  return <span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${active ? "bg-green-500" : "bg-gray-600"}`} />;
}

function ModeBadge({ mode }: { mode: QuestionMode }) {
  const cls =
    mode === "PRACTICE" ? "bg-blue-900/50 text-blue-300 border-blue-800"  :
    mode === "CONTEST"  ? "bg-orange-900/50 text-orange-300 border-orange-800" :
                          "bg-purple-900/50 text-purple-300 border-purple-800";
  return <span className={`text-xs px-1.5 py-0.5 rounded border font-medium ${cls}`}>{mode}</span>;
}

// ─── ModeRow ──────────────────────────────────────────────────────────────────

interface ModeRowProps {
  m: ModeRef;
  onToggle: (id: number, current: boolean) => void;
  toggling: boolean;
  onEditStart: (id: number, name: QuestionMode) => void;
}

function ModeRow({ m, onToggle, toggling, onEditStart }: ModeRowProps) {
  return (
    <tr className="border-b border-gray-800 hover:bg-gray-800/30 transition-colors">
      <td className="px-4 py-3 text-xs text-gray-500 font-mono">{m.id}</td>
      <td className="px-4 py-3"><ModeBadge mode={m.name} /></td>
      <td className="px-4 py-3"><StatusDot active={m.is_active} /></td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <button onClick={() => onEditStart(m.id, m.name)}
            className="text-xs px-2 py-0.5 text-gray-500 hover:text-gray-300 border border-transparent hover:border-gray-700 rounded transition-colors">
            Edit
          </button>
          <button onClick={() => onToggle(m.id, m.is_active)} disabled={toggling}
            className={`text-xs px-1.5 py-0.5 rounded border transition-colors disabled:opacity-40 ${
              m.is_active ? "border-red-800 text-red-400 hover:bg-red-950" : "border-green-800 text-green-400 hover:bg-green-950"
            }`}>
            {toggling ? "..." : m.is_active ? "Off" : "On"}
          </button>
        </div>
      </td>
    </tr>
  );
}

// ─── BatchRow ─────────────────────────────────────────────────────────────────

interface BatchRowProps {
  b: Batch;
  onToggle: (id: number, current: boolean) => void;
  onCheck:  (id: number, checked: boolean) => void;
  toggling: boolean;
  checked:  boolean;
}

function BatchRow({ b, onToggle, onCheck, toggling, checked }: BatchRowProps) {
  const date = new Date(b.generated_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const totalTokens = b.input_tokens + b.output_tokens;
  return (
    <tr className={`border-b border-gray-800 hover:bg-gray-800/30 transition-colors ${checked ? "bg-red-950/20" : ""}`}>
      <td className="px-3 py-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onCheck(b.id, e.target.checked)}
          className="w-3.5 h-3.5 accent-red-500 cursor-pointer"
        />
      </td>
      <td className="px-4 py-3 text-xs text-gray-500 font-mono">{b.id}</td>
      <td className="px-4 py-3">
        <div className="text-xs text-gray-200 truncate max-w-[160px]">{b.syllabus.title}</div>
        <div className="text-xs text-gray-600 font-mono truncate max-w-[160px]">{b.syllabus.container_slug}</div>
      </td>
      <td className="px-4 py-3 text-xs text-gray-400 truncate max-w-[120px]">{b.chapter.name}</td>
      <td className="px-4 py-3 text-xs text-gray-500 truncate max-w-[100px]">{b.subtopic?.name ?? "—"}</td>
      <td className="px-4 py-3 text-xs text-gray-400">{b.mark.value}m · {b.difficulty_level.level}</td>
      <td className="px-4 py-3"><ModeBadge mode={b.mode.name} /></td>
      <td className="px-4 py-3 text-xs text-gray-400">{b.question_type?.name ?? "—"}</td>
      <td className="px-4 py-3 text-xs text-gray-400 text-center">{b._count.questions}</td>
      <td className="px-4 py-3">
        {totalTokens > 0 ? (
          <div>
            <div className="text-xs text-gray-400 font-mono">{b.input_tokens.toLocaleString()} in</div>
            <div className="text-xs text-gray-500 font-mono">{b.output_tokens.toLocaleString()} out</div>
          </div>
        ) : (
          <span className="text-xs text-gray-700">—</span>
        )}
      </td>
      <td className="px-4 py-3 text-xs text-gray-500">{date}</td>
      <td className="px-4 py-3"><StatusDot active={b.is_active} /></td>
      <td className="px-4 py-3">
        <button onClick={() => onToggle(b.id, b.is_active)} disabled={toggling}
          className={`text-xs px-1.5 py-0.5 rounded border transition-colors disabled:opacity-40 ${
            b.is_active ? "border-red-800 text-red-400 hover:bg-red-950" : "border-green-800 text-green-400 hover:bg-green-950"
          }`}>
          {toggling ? "..." : b.is_active ? "Off" : "On"}
        </button>
      </td>
    </tr>
  );
}

// ─── QuestionRow ──────────────────────────────────────────────────────────────

interface QuestionRowProps {
  q: Question;
  onToggle:  (id: number, current: boolean) => void;
  onApprove: (id: number, current: boolean) => void;
  onReject:  (id: number) => void;
  onCheck:   (id: number, checked: boolean) => void;
  toggling:  boolean;
  approving: boolean;
  rejecting: boolean;
  checked:   boolean;
}

function QuestionRow({ q, onToggle, onApprove, onReject, onCheck, toggling, approving, rejecting, checked }: QuestionRowProps) {
  const [expanded, setExpanded] = useState(false);
  const date = new Date(q.generation_batch.generated_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

  return (
    <>
      <tr
        className={`border-b border-gray-800 hover:bg-gray-800/30 transition-colors cursor-pointer ${checked ? "bg-red-950/20" : ""}`}
        onClick={() => setExpanded((p) => !p)}
      >
        <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => onCheck(q.id, e.target.checked)}
            className="w-3.5 h-3.5 accent-red-500 cursor-pointer"
          />
        </td>
        <td className="px-4 py-3 text-xs text-gray-500 font-mono">{q.id}</td>
        <td className="px-4 py-3 text-xs text-gray-500">#{q.generation_batch.id} · {date}</td>
        <td className="px-4 py-3 text-xs text-gray-400 truncate max-w-[120px]">{q.chapter.name}</td>
        <td className="px-4 py-3 text-xs text-gray-500 truncate max-w-[100px]">{q.subtopic.name}</td>
        <td className="px-4 py-3 text-xs text-gray-400">{q.mark.value}m · {q.difficulty_level.level}</td>
        <td className="px-4 py-3"><ModeBadge mode={q.mode.name} /></td>
        <td className="px-4 py-3 text-xs text-gray-400">{q.question_type?.name ?? "—"}</td>
        <td className="px-4 py-3 text-xs text-gray-500">{q.evaluation_type}</td>
        <td className="px-4 py-3">
          <span className={`text-xs px-1.5 py-0.5 rounded border ${
            q.is_approved ? "border-green-800 text-green-400" : "border-gray-700 text-gray-500"
          }`}>
            {q.is_approved ? "Approved" : "Pending"}
          </span>
        </td>
        <td className="px-4 py-3"><StatusDot active={q.is_active} /></td>
        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-1.5">
            {!q.is_approved && (
              <button onClick={() => onApprove(q.id, q.is_approved)} disabled={approving}
                className="text-xs px-1.5 py-0.5 rounded border border-green-800 text-green-400 hover:bg-green-950 transition-colors disabled:opacity-40">
                {approving ? "..." : "Approve"}
              </button>
            )}
            {q.is_approved && (
              <button onClick={() => onApprove(q.id, q.is_approved)} disabled={approving}
                className="text-xs px-1.5 py-0.5 rounded border border-yellow-800 text-yellow-400 hover:bg-yellow-950 transition-colors disabled:opacity-40">
                {approving ? "..." : "Unapprove"}
              </button>
            )}
            {!q.is_approved && q.is_active && (
              <button onClick={() => onReject(q.id)} disabled={rejecting}
                className="text-xs px-1.5 py-0.5 rounded border border-red-800 text-red-400 hover:bg-red-950 transition-colors disabled:opacity-40">
                {rejecting ? "..." : "Reject"}
              </button>
            )}
            <button onClick={() => onToggle(q.id, q.is_active)} disabled={toggling}
              className={`text-xs px-1.5 py-0.5 rounded border transition-colors disabled:opacity-40 ${
                q.is_active ? "border-red-800 text-red-400 hover:bg-red-950" : "border-green-800 text-green-400 hover:bg-green-950"
              }`}>
              {toggling ? "..." : q.is_active ? "Off" : "On"}
            </button>
          </div>
        </td>
      </tr>
      {expanded && (
        <tr className="border-b border-gray-800 bg-gray-900/60">
          <td colSpan={12} className="px-6 py-4">
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-gray-500 font-medium mb-1 uppercase tracking-widest text-xs">Question</p>
                <p className="text-gray-300 whitespace-pre-wrap">{q.question_text || <span className="text-gray-600 italic">—</span>}</p>
              </div>
              <div>
                <p className="text-gray-500 font-medium mb-1 uppercase tracking-widest text-xs">Answer</p>
                <p className="text-gray-300 whitespace-pre-wrap">{q.answer_text || <span className="text-gray-600 italic">—</span>}</p>
              </div>
              <div>
                <p className="text-gray-500 font-medium mb-1 uppercase tracking-widest text-xs">Quiz Question</p>
                <p className="text-gray-300 whitespace-pre-wrap">{q.quiz_question || <span className="text-gray-600 italic">—</span>}</p>
              </div>
              <div>
                <p className="text-gray-500 font-medium mb-1 uppercase tracking-widest text-xs">Expected Answer</p>
                <p className="text-gray-300 whitespace-pre-wrap">{q.quiz_expected_answer || <span className="text-gray-600 italic">—</span>}</p>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function QuestionsPage() {
  const [tab, setTab] = useState<Tab>("modes");

  // ─── Question Modes ───────────────────────────────────────────────────────
  const [modes,          setModes]          = useState<ModeRef[]>([]);
  const [loadingModes,   setLoadingModes]   = useState(true);
  const [togglingModeId, setTogglingModeId] = useState<number | null>(null);
  const [editingModeId,  setEditingModeId]  = useState<number | null>(null);
  const [editModeVal,    setEditModeVal]    = useState<QuestionMode>("PRACTICE");
  const [savingMode,     setSavingMode]     = useState(false);
  const [showAddMode,    setShowAddMode]    = useState(false);
  const [newModeName,    setNewModeName]    = useState<QuestionMode>("PRACTICE");
  const [addingMode,     setAddingMode]     = useState(false);

  const [syllabi,        setSyllabi]        = useState<Syllabus[]>([]);

  // ─── Batches ──────────────────────────────────────────────────────────────
  const [batches,             setBatches]            = useState<Batch[]>([]);
  const [loadingBatches,      setLoadingBatches]     = useState(false);
  const [togglingBatchId,     setTogglingBatchId]    = useState<number | null>(null);
  const [batchFilterMode,     setBatchFilterMode]    = useState("");
  const [batchFilterSylId,    setBatchFilterSylId]   = useState("");
  const [batchFilterLoaded,   setBatchFilterLoaded]  = useState(false);
  const [selectedBatchIds,    setSelectedBatchIds]   = useState<Set<number>>(new Set());
  const [bulkDeletingBatches, setBulkDeletingBatches] = useState(false);

  // ─── Questions ────────────────────────────────────────────────────────────
  const [questions,        setQuestions]        = useState<Question[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [togglingQId,      setTogglingQId]      = useState<number | null>(null);
  const [approvingQId,     setApprovingQId]     = useState<number | null>(null);
  const [rejectingQId,     setRejectingQId]     = useState<number | null>(null);
  const [selectedQIds,     setSelectedQIds]     = useState<Set<number>>(new Set());
  const [bulkDeleting,     setBulkDeleting]     = useState(false);
  const [qFilterBatchId,   setQFilterBatchId]   = useState("");
  const [qFilterSylId,     setQFilterSylId]     = useState("");
  const [qFilterUnitId,    setQFilterUnitId]    = useState("");
  const [qFilterChapterId, setQFilterChapterId] = useState("");
  const [qFilterUnits,     setQFilterUnits]     = useState<{ id: number; name: string }[]>([]);
  const [qFilterChapters,  setQFilterChapters]  = useState<{ id: number; name: string }[]>([]);
  const [qFilterLoaded,    setQFilterLoaded]    = useState(false);

  const [error, setError] = useState<string | null>(null);

  // ─── Stats ────────────────────────────────────────────────────────────────
  const [statsData,    setStatsData]    = useState<SyllabusStat[]>([]);
  const [loadingStats, setLoadingStats] = useState(false);
  const [statsLoaded,  setStatsLoaded]  = useState(false);

  // ─── Load modes on mount ──────────────────────────────────────────────────
  useEffect(() => {
    fetch(`${API}/questions/modes`)
      .then((r) => r.json()).then(setModes).catch(() => setError("Failed to load modes")).finally(() => setLoadingModes(false));
  }, []);

  // ─── Load syllabi (for batches + questions filters) ──────────────────────
  useEffect(() => {
    if (syllabi.length > 0) return;
    if (tab !== "questions" && tab !== "batches") return;
    fetch(`${API}/academic/syllabi`).then((r) => r.json()).then(setSyllabi).catch(() => {});
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Load stats when tab opens ───────────────────────────────────────────
  useEffect(() => {
    if (tab !== "stats" || statsLoaded) return;
    setStatsLoaded(true);
    setLoadingStats(true);
    fetch(`${API}/questions/stats`)
      .then((r) => r.json()).then(setStatsData).catch(() => setError("Failed to load stats")).finally(() => setLoadingStats(false));
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Load batches when tab opens ─────────────────────────────────────────
  useEffect(() => {
    if (tab !== "batches" || batchFilterLoaded) return;
    setBatchFilterLoaded(true);
    loadBatches();
  }, [tab]);

  useEffect(() => {
    if (!batchFilterLoaded) return;
    loadBatches();
  }, [batchFilterMode, batchFilterSylId]); // eslint-disable-line react-hooks/exhaustive-deps

  function loadBatches() {
    setLoadingBatches(true);
    setSelectedBatchIds(new Set());
    const params = new URLSearchParams();
    if (batchFilterMode)  params.set("mode_id",     batchFilterMode);
    if (batchFilterSylId) params.set("syllabus_id",  batchFilterSylId);
    const qs = params.toString() ? `?${params.toString()}` : "";
    fetch(`${API}/questions/batches${qs}`)
      .then((r) => r.json()).then(setBatches).catch(() => setError("Failed to load batches")).finally(() => setLoadingBatches(false));
  }

  // ─── Load questions when tab opens ───────────────────────────────────────
  useEffect(() => {
    if (tab !== "questions" || qFilterLoaded) return;
    setQFilterLoaded(true);
    loadQuestions();
  }, [tab]);

  // ─── Load units when syllabus filter changes ──────────────────────────────
  useEffect(() => {
    if (!qFilterSylId) { setQFilterUnits([]); setQFilterUnitId(""); setQFilterChapters([]); setQFilterChapterId(""); return; }
    fetch(`${API}/academic/units?syllabus_id=${qFilterSylId}`)
      .then((r) => r.json()).then(setQFilterUnits).catch(() => setQFilterUnits([]));
    setQFilterUnitId(""); setQFilterChapters([]); setQFilterChapterId("");
  }, [qFilterSylId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Load chapters when unit filter changes ───────────────────────────────
  useEffect(() => {
    if (!qFilterUnitId) { setQFilterChapters([]); setQFilterChapterId(""); return; }
    fetch(`${API}/academic/chapters?unit_id=${qFilterUnitId}`)
      .then((r) => r.json()).then(setQFilterChapters).catch(() => setQFilterChapters([]));
    setQFilterChapterId("");
  }, [qFilterUnitId]); // eslint-disable-line react-hooks/exhaustive-deps

  function loadQuestions() {
    setLoadingQuestions(true);
    setSelectedQIds(new Set());
    const params = new URLSearchParams();
    if (qFilterBatchId)   params.set("batch_id",   qFilterBatchId);
    if (qFilterSylId)     params.set("syllabus_id", qFilterSylId);
    if (qFilterUnitId)    params.set("unit_id",     qFilterUnitId);
    if (qFilterChapterId) params.set("chapter_id",  qFilterChapterId);
    const qs = params.toString() ? `?${params.toString()}` : "";
    fetch(`${API}/questions${qs}`)
      .then((r) => r.json()).then(setQuestions).catch(() => setError("Failed to load questions")).finally(() => setLoadingQuestions(false));
  }

  // ─── Mode actions ─────────────────────────────────────────────────────────
  async function toggleMode(id: number, current: boolean) {
    setTogglingModeId(id);
    const res = await fetch(`${API}/questions/modes/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !current }) });
    if (res.ok) setModes((p) => p.map((m) => m.id === id ? { ...m, is_active: !current } : m));
    setTogglingModeId(null);
  }

  async function saveModeEdit(id: number) {
    setSavingMode(true);
    const res = await fetch(`${API}/questions/modes/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: editModeVal }) });
    if (res.ok) { setModes((p) => p.map((m) => m.id === id ? { ...m, name: editModeVal } : m)); setEditingModeId(null); }
    setSavingMode(false);
  }

  async function addMode(e: React.FormEvent) {
    e.preventDefault(); setAddingMode(true); setError(null);
    try {
      const res = await fetch(`${API}/questions/modes`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newModeName }) });
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error((b as any).message ?? `Server error: ${res.status}`); }
      const created = await res.json(); setModes((p) => [...p, created]); setShowAddMode(false);
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAddingMode(false); }
  }

  // ─── Batch actions ────────────────────────────────────────────────────────
  async function toggleBatch(id: number, current: boolean) {
    setTogglingBatchId(id);
    const res = await fetch(`${API}/questions/batches/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !current }) });
    if (res.ok) setBatches((p) => p.map((b) => b.id === id ? { ...b, is_active: !current } : b));
    setTogglingBatchId(null);
  }

  function toggleCheckBatch(id: number, checked: boolean) {
    setSelectedBatchIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id); else next.delete(id);
      return next;
    });
  }

  function toggleSelectAllBatches() {
    if (selectedBatchIds.size === batches.length) {
      setSelectedBatchIds(new Set());
    } else {
      setSelectedBatchIds(new Set(batches.map((b) => b.id)));
    }
  }

  async function bulkDeleteBatches() {
    if (selectedBatchIds.size === 0) return;
    if (!window.confirm(`Delete ${selectedBatchIds.size} batch${selectedBatchIds.size !== 1 ? "es" : ""} and ALL their questions? This cannot be undone.`)) return;
    setBulkDeletingBatches(true);
    const ids = Array.from(selectedBatchIds);
    let failed = 0;
    for (const id of ids) {
      const res = await fetch(`${API}/questions/batches/${id}`, { method: "DELETE" });
      if (res.ok) setBatches((p) => p.filter((b) => b.id !== id));
      else failed++;
    }
    if (failed > 0) setError(`${failed} batch${failed !== 1 ? "es" : ""} failed to delete`);
    setSelectedBatchIds(new Set());
    setBulkDeletingBatches(false);
  }

  // ─── Question actions ─────────────────────────────────────────────────────
  async function toggleQuestion(id: number, current: boolean) {
    setTogglingQId(id);
    const res = await fetch(`${API}/questions/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !current }) });
    if (res.ok) setQuestions((p) => p.map((q) => q.id === id ? { ...q, is_active: !current } : q));
    setTogglingQId(null);
  }

  async function approveQuestion(id: number, current: boolean) {
    setApprovingQId(id);
    const res = await fetch(`${API}/questions/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_approved: !current }) });
    if (res.ok) setQuestions((p) => p.map((q) => q.id === id ? { ...q, is_approved: !current } : q));
    setApprovingQId(null);
  }

  async function rejectQuestion(id: number) {
    setRejectingQId(id);
    const res = await fetch(`${API}/questions/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_approved: false, is_active: false }) });
    if (res.ok) setQuestions((p) => p.map((q) => q.id === id ? { ...q, is_approved: false, is_active: false } : q));
    setRejectingQId(null);
  }

  function toggleCheckQuestion(id: number, checked: boolean) {
    setSelectedQIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id); else next.delete(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selectedQIds.size === questions.length) {
      setSelectedQIds(new Set());
    } else {
      setSelectedQIds(new Set(questions.map((q) => q.id)));
    }
  }

  async function bulkDeleteQuestions() {
    if (selectedQIds.size === 0) return;
    if (!window.confirm(`Delete ${selectedQIds.size} question${selectedQIds.size !== 1 ? "s" : ""}? This cannot be undone.`)) return;
    setBulkDeleting(true);
    const ids = Array.from(selectedQIds);
    let failed = 0;
    for (const id of ids) {
      const res = await fetch(`${API}/questions/${id}`, { method: "DELETE" });
      if (res.ok) setQuestions((p) => p.filter((q) => q.id !== id));
      else failed++;
    }
    if (failed > 0) setError(`${failed} question${failed !== 1 ? "s" : ""} failed to delete`);
    setSelectedQIds(new Set());
    setBulkDeleting(false);
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full gap-4">

      <div className="flex-shrink-0 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Question System</h1>
          <p className="text-sm text-gray-500 mt-1">Manage question modes, generation batches, and questions</p>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between px-4 py-3 bg-red-950 border border-red-800 text-red-400 text-sm rounded-lg flex-shrink-0">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-400 ml-4">✕</button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-gray-800 flex-shrink-0">
        {([
          ["modes",     "Question Modes"],
          ["batches",   "Generation Batches"],
          ["questions", "Questions"],
          ["stats",     "Stats"],
        ] as [Tab, string][]).map(([t, label]) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-5 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t ? "border-blue-500 text-blue-400" : "border-transparent text-gray-500 hover:text-gray-300"
            }`}>
            {label}
          </button>
        ))}
      </div>

      {/* ─── Question Modes Tab ─── */}
      {tab === "modes" && (
        <div className="flex flex-col flex-1 min-h-0 bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 flex-shrink-0">
            <p className="text-xs text-gray-500">{modes.length} mode{modes.length !== 1 ? "s" : ""}</p>
            <button onClick={() => setShowAddMode((p) => !p)}
              className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-md transition-colors">
              {showAddMode ? "Cancel" : "+ Add Mode"}
            </button>
          </div>

          {showAddMode && (
            <form onSubmit={addMode} className="flex items-end gap-3 px-4 py-3 border-b border-gray-800 flex-shrink-0">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Mode</label>
                <select value={newModeName} onChange={(e) => setNewModeName(e.target.value as QuestionMode)} className={selectCls}>
                  <option value="PRACTICE">PRACTICE</option>
                  <option value="CONTEST">CONTEST</option>
                  <option value="PAPER">PAPER</option>
                </select>
              </div>
              <button type="submit" disabled={addingMode}
                className="text-xs px-4 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors">
                {addingMode ? "Adding..." : "Add"}
              </button>
            </form>
          )}

          <div className="flex-1 overflow-y-auto">
            {loadingModes ? <p className="text-xs text-gray-600 p-4">Loading...</p> : modes.length === 0 ? <p className="text-xs text-gray-600 p-4">No modes yet.</p> : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-800 bg-gray-800/30">
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">ID</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Mode</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Status</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {modes.map((m) =>
                    editingModeId === m.id ? (
                      <tr key={m.id} className="border-b border-gray-800">
                        <td className="px-4 py-3 text-xs text-gray-500 font-mono">{m.id}</td>
                        <td className="px-4 py-3" colSpan={2}>
                          <select value={editModeVal} onChange={(e) => setEditModeVal(e.target.value as QuestionMode)} className={selectCls}>
                            <option value="PRACTICE">PRACTICE</option>
                            <option value="CONTEST">CONTEST</option>
                            <option value="PAPER">PAPER</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button onClick={() => saveModeEdit(m.id)} disabled={savingMode}
                              className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded transition-colors">
                              {savingMode ? "..." : "Save"}
                            </button>
                            <button onClick={() => setEditingModeId(null)} className="text-xs px-1 py-1 text-gray-500 hover:text-gray-300 transition-colors">✕</button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      <ModeRow key={m.id} m={m} onToggle={toggleMode} toggling={togglingModeId === m.id}
                        onEditStart={(id, name) => { setEditingModeId(id); setEditModeVal(name); }} />
                    )
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ─── Generation Batches Tab ─── */}
      {tab === "batches" && (
        <div className="flex flex-col flex-1 min-h-0 bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-gray-800 flex-shrink-0">
            <SearchableSelect
              value={batchFilterSylId}
              onChange={setBatchFilterSylId}
              options={syllabi.map((s) => ({ value: s.id.toString(), label: s.title || s.container_slug }))}
              placeholder="Search syllabus..."
              className="w-56"
            />
            <select value={batchFilterMode} onChange={(e) => setBatchFilterMode(e.target.value)} className={selectCls}>
              <option value="">All modes</option>
              {modes.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            <div className="flex items-center gap-2 ml-auto">
              {selectedBatchIds.size > 0 && (
                <button
                  onClick={bulkDeleteBatches}
                  disabled={bulkDeletingBatches}
                  className="text-xs px-3 py-1.5 bg-red-900 hover:bg-red-800 disabled:opacity-40 border border-red-700 text-red-200 rounded-md transition-colors"
                >
                  {bulkDeletingBatches ? "Deleting..." : `Delete ${selectedBatchIds.size} selected`}
                </button>
              )}
              <p className="text-xs text-gray-500">{batches.length} batch{batches.length !== 1 ? "es" : ""}</p>
            </div>
          </div>

          <div className="flex-1 overflow-auto">
            {loadingBatches ? <p className="text-xs text-gray-600 p-4">Loading...</p> : batches.length === 0 ? (
              <p className="text-xs text-gray-600 p-4">No batches yet. Questions are generated automatically by the AI process.</p>
            ) : (
              <table className="w-full min-w-max">
                <thead>
                  <tr className="border-b border-gray-800 bg-gray-800/30">
                    <th className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={batches.length > 0 && selectedBatchIds.size === batches.length}
                        onChange={toggleSelectAllBatches}
                        className="w-3.5 h-3.5 accent-red-500 cursor-pointer"
                        title="Select all"
                      />
                    </th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">ID</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Syllabus</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Chapter</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Subtopic</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Mark · Difficulty</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Mode</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Type</th>
                    <th className="px-4 py-2.5 text-center text-xs font-medium text-gray-500">Qs</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Tokens</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Generated</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Status</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {batches.map((b) => (
                    <BatchRow key={b.id} b={b} onToggle={toggleBatch} onCheck={toggleCheckBatch}
                      toggling={togglingBatchId === b.id} checked={selectedBatchIds.has(b.id)} />
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ─── Questions Tab ─── */}
      {tab === "questions" && (
        <div className="flex flex-col flex-1 min-h-0 bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-gray-800 flex-shrink-0">
            <SearchableSelect
              value={qFilterSylId}
              onChange={setQFilterSylId}
              options={syllabi.map((s) => ({ value: s.id.toString(), label: s.title || s.container_slug }))}
              placeholder="Search syllabus..."
              className="w-56"
            />
            <select value={qFilterUnitId} onChange={(e) => setQFilterUnitId(e.target.value)} disabled={!qFilterSylId} className={`${selectCls} w-36`}>
              <option value="">All units</option>
              {qFilterUnits.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
            <select value={qFilterChapterId} onChange={(e) => setQFilterChapterId(e.target.value)} disabled={!qFilterUnitId} className={`${selectCls} w-44`}>
              <option value="">All chapters</option>
              {qFilterChapters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input value={qFilterBatchId} onChange={(e) => setQFilterBatchId(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") loadQuestions(); }}
              placeholder="Batch ID" className={`${inputCls} w-24`} />
            <button onClick={loadQuestions} className="text-xs px-3 py-1.5 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-200 rounded-md transition-colors">
              Search
            </button>
            <div className="flex items-center gap-2 ml-auto">
              {selectedQIds.size > 0 && (
                <button
                  onClick={bulkDeleteQuestions}
                  disabled={bulkDeleting}
                  className="text-xs px-3 py-1.5 bg-red-900 hover:bg-red-800 disabled:opacity-40 border border-red-700 text-red-200 rounded-md transition-colors"
                >
                  {bulkDeleting ? "Deleting..." : `Delete ${selectedQIds.size} selected`}
                </button>
              )}
              <p className="text-xs text-gray-500">{questions.length} question{questions.length !== 1 ? "s" : ""} · click row to expand</p>
            </div>
          </div>

          <div className="flex-1 overflow-auto">
            {loadingQuestions ? <p className="text-xs text-gray-600 p-4">Loading...</p> : questions.length === 0 ? (
              <p className="text-xs text-gray-600 p-4">No questions yet. Questions are generated automatically by the AI process.</p>
            ) : (
              <table className="w-full min-w-max">
                <thead>
                  <tr className="border-b border-gray-800 bg-gray-800/30">
                    <th className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={questions.length > 0 && selectedQIds.size === questions.length}
                        onChange={toggleSelectAll}
                        className="w-3.5 h-3.5 accent-red-500 cursor-pointer"
                        title="Select all"
                      />
                    </th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">ID</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Batch</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Chapter</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Subtopic</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Mark · Difficulty</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Mode</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Type</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Eval</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Approval</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Status</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {questions.map((q) => (
                    <QuestionRow key={q.id} q={q} onToggle={toggleQuestion} onApprove={approveQuestion} onReject={rejectQuestion} onCheck={toggleCheckQuestion}
                      toggling={togglingQId === q.id} approving={approvingQId === q.id} rejecting={rejectingQId === q.id} checked={selectedQIds.has(q.id)} />
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ─── Stats Tab ─── */}
      {tab === "stats" && (
        <div className="flex flex-col flex-1 min-h-0 bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 flex-shrink-0">
            <p className="text-xs text-gray-500">Questions generated per syllabus (active only)</p>
            <button
              onClick={() => { setStatsLoaded(false); setStatsData([]); setLoadingStats(true);
                fetch(`${API}/questions/stats`).then((r) => r.json()).then(setStatsData).catch(() => setError("Failed to load stats")).finally(() => { setLoadingStats(false); setStatsLoaded(true); }); }}
              className="text-xs px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-md transition-colors"
            >
              Refresh
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loadingStats ? (
              <p className="text-xs text-gray-600 p-4">Loading...</p>
            ) : statsData.length === 0 ? (
              <p className="text-xs text-gray-600 p-4">No questions generated yet.</p>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-800 bg-gray-800/30">
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Syllabus</th>
                    <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-500">Total</th>
                    <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-500">Approved</th>
                    <th className="px-4 py-2.5 text-right text-xs font-medium text-blue-400/70">Practice</th>
                    <th className="px-4 py-2.5 text-right text-xs font-medium text-orange-400/70">Contest</th>
                    <th className="px-4 py-2.5 text-right text-xs font-medium text-purple-400/70">Paper</th>
                  </tr>
                </thead>
                <tbody>
                  {statsData.map((s) => {
                    const approvedPct = s.total > 0 ? Math.round((s.approved / s.total) * 100) : 0;
                    return (
                      <tr key={s.id} className="border-b border-gray-800 hover:bg-gray-800/30 transition-colors">
                        <td className="px-4 py-3">
                          <p className="text-xs text-gray-200">{s.title}</p>
                          <p className="text-xs text-gray-600 font-mono mt-0.5">{s.container_slug}</p>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className="text-sm font-semibold text-white">{s.total.toLocaleString()}</span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className="text-xs text-green-400">{s.approved.toLocaleString()}</span>
                          <span className="text-xs text-gray-600 ml-1">({approvedPct}%)</span>
                        </td>
                        <td className="px-4 py-3 text-right text-xs text-blue-300">{(s.by_mode["PRACTICE"] ?? 0).toLocaleString()}</td>
                        <td className="px-4 py-3 text-right text-xs text-orange-300">{(s.by_mode["CONTEST"] ?? 0).toLocaleString()}</td>
                        <td className="px-4 py-3 text-right text-xs text-purple-300">{(s.by_mode["PAPER"] ?? 0).toLocaleString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t border-gray-700 bg-gray-800/20">
                    <td className="px-4 py-2.5 text-xs font-medium text-gray-400">Total</td>
                    <td className="px-4 py-2.5 text-right text-xs font-semibold text-white">
                      {statsData.reduce((sum, s) => sum + s.total, 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-right text-xs text-green-400">
                      {statsData.reduce((sum, s) => sum + s.approved, 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-right text-xs text-blue-300">
                      {statsData.reduce((sum, s) => sum + (s.by_mode["PRACTICE"] ?? 0), 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-right text-xs text-orange-300">
                      {statsData.reduce((sum, s) => sum + (s.by_mode["CONTEST"] ?? 0), 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-right text-xs text-purple-300">
                      {statsData.reduce((sum, s) => sum + (s.by_mode["PAPER"] ?? 0), 0).toLocaleString()}
                    </td>
                  </tr>
                </tfoot>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
