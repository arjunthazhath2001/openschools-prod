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

interface QuestionType {
  id: number; syllabus_id: number; name: string; is_active: boolean;
  syllabus: { title: string; container_slug: string };
}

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

type Tab = "modes" | "types" | "batches" | "questions";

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

// ─── TypeRow ──────────────────────────────────────────────────────────────────

interface TypeRowProps {
  t: QuestionType;
  onToggle:   (id: number, current: boolean) => void;
  toggling:   boolean;
  onEditStart:(id: number, name: string) => void;
}

function TypeRow({ t, onToggle, toggling, onEditStart }: TypeRowProps) {
  return (
    <tr className="border-b border-gray-800 hover:bg-gray-800/30 transition-colors">
      <td className="px-4 py-3 text-xs text-gray-500 font-mono">{t.id}</td>
      <td className="px-4 py-3">
        <div className="text-xs text-gray-300 truncate max-w-[200px]">{t.syllabus.title}</div>
        <div className="text-xs text-gray-600 font-mono truncate max-w-[200px]">{t.syllabus.container_slug}</div>
      </td>
      <td className="px-4 py-3 text-xs text-gray-200">{t.name}</td>
      <td className="px-4 py-3"><StatusDot active={t.is_active} /></td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <button onClick={() => onEditStart(t.id, t.name)}
            className="text-xs px-2 py-0.5 text-gray-500 hover:text-gray-300 border border-transparent hover:border-gray-700 rounded transition-colors">
            Edit
          </button>
          <button onClick={() => onToggle(t.id, t.is_active)} disabled={toggling}
            className={`text-xs px-1.5 py-0.5 rounded border transition-colors disabled:opacity-40 ${
              t.is_active ? "border-red-800 text-red-400 hover:bg-red-950" : "border-green-800 text-green-400 hover:bg-green-950"
            }`}>
            {toggling ? "..." : t.is_active ? "Off" : "On"}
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
  toggling: boolean;
}

function BatchRow({ b, onToggle, toggling }: BatchRowProps) {
  const date = new Date(b.generated_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const totalTokens = b.input_tokens + b.output_tokens;
  return (
    <tr className="border-b border-gray-800 hover:bg-gray-800/30 transition-colors">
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
  toggling:  boolean;
  approving: boolean;
  rejecting: boolean;
}

function QuestionRow({ q, onToggle, onApprove, onReject, toggling, approving, rejecting }: QuestionRowProps) {
  const [expanded, setExpanded] = useState(false);
  const date = new Date(q.generation_batch.generated_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

  return (
    <>
      <tr
        className="border-b border-gray-800 hover:bg-gray-800/30 transition-colors cursor-pointer"
        onClick={() => setExpanded((p) => !p)}
      >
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
          <td colSpan={11} className="px-6 py-4">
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

  // ─── Question Types ───────────────────────────────────────────────────────
  const [types,          setTypes]          = useState<QuestionType[]>([]);
  const [syllabi,        setSyllabi]        = useState<Syllabus[]>([]);
  const [loadingTypes,   setLoadingTypes]   = useState(false);
  const [typesLoaded,    setTypesLoaded]    = useState(false);
  const [togglingTypeId, setTogglingTypeId] = useState<number | null>(null);
  const [editingTypeId,  setEditingTypeId]  = useState<number | null>(null);
  const [editTypeVal,    setEditTypeVal]    = useState("");
  const [savingType,     setSavingType]     = useState(false);
  const [typeFilterSyl,  setTypeFilterSyl]  = useState("");
  const [showAddType,    setShowAddType]    = useState(false);
  const [newTypeSylId,   setNewTypeSylId]   = useState("");
  const [newTypeName,    setNewTypeName]    = useState("");
  const [addingType,     setAddingType]     = useState(false);
  const typeUploadRef                        = useRef<HTMLInputElement>(null);
  const [uploadingTypes, setUploadingTypes] = useState(false);
  const [typeUploadRes,  setTypeUploadRes]  = useState<any | null>(null);

  // ─── Batches ──────────────────────────────────────────────────────────────
  const [batches,           setBatches]          = useState<Batch[]>([]);
  const [loadingBatches,    setLoadingBatches]   = useState(false);
  const [togglingBatchId,   setTogglingBatchId]  = useState<number | null>(null);
  const [batchFilterMode,   setBatchFilterMode]  = useState("");
  const [batchFilterLoaded, setBatchFilterLoaded] = useState(false);

  // ─── Questions ────────────────────────────────────────────────────────────
  const [questions,        setQuestions]        = useState<Question[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [togglingQId,      setTogglingQId]      = useState<number | null>(null);
  const [approvingQId,     setApprovingQId]     = useState<number | null>(null);
  const [rejectingQId,     setRejectingQId]     = useState<number | null>(null);
  const [qFilterBatchId,   setQFilterBatchId]   = useState("");
  const [qFilterSylId,     setQFilterSylId]     = useState("");
  const [qFilterUnitId,    setQFilterUnitId]    = useState("");
  const [qFilterChapterId, setQFilterChapterId] = useState("");
  const [qFilterUnits,     setQFilterUnits]     = useState<{ id: number; name: string }[]>([]);
  const [qFilterChapters,  setQFilterChapters]  = useState<{ id: number; name: string }[]>([]);
  const [qFilterLoaded,    setQFilterLoaded]    = useState(false);

  const [error, setError] = useState<string | null>(null);

  // ─── Load modes on mount ──────────────────────────────────────────────────
  useEffect(() => {
    fetch(`${API}/questions/modes`)
      .then((r) => r.json()).then(setModes).catch(() => setError("Failed to load modes")).finally(() => setLoadingModes(false));
  }, []);

  // ─── Load syllabi (shared by types + questions tabs) ─────────────────────
  useEffect(() => {
    if (syllabi.length > 0) return;
    if (tab !== "types" && tab !== "questions") return;
    fetch(`${API}/academic/syllabi`).then((r) => r.json()).then(setSyllabi).catch(() => {});
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Load types when tab opens ────────────────────────────────────────────
  useEffect(() => {
    if (tab !== "types" || typesLoaded) return;
    setTypesLoaded(true);
    setLoadingTypes(true);
    fetch(`${API}/questions/types`)
      .then((r) => r.json()).then(setTypes)
      .catch(() => setError("Failed to load types"))
      .finally(() => setLoadingTypes(false));
  }, [tab]);

  // ─── Reload types on syllabus filter change ──────────────────────────────
  useEffect(() => {
    if (!typesLoaded) return;
    setLoadingTypes(true);
    const qs = typeFilterSyl ? `?syllabus_id=${typeFilterSyl}` : "";
    fetch(`${API}/questions/types${qs}`)
      .then((r) => r.json()).then(setTypes).catch(() => setError("Failed to load types")).finally(() => setLoadingTypes(false));
  }, [typeFilterSyl]);

  // ─── Load batches when tab opens ─────────────────────────────────────────
  useEffect(() => {
    if (tab !== "batches" || batchFilterLoaded) return;
    setBatchFilterLoaded(true);
    loadBatches();
  }, [tab]);

  useEffect(() => {
    if (!batchFilterLoaded) return;
    loadBatches();
  }, [batchFilterMode]);

  function loadBatches() {
    setLoadingBatches(true);
    const qs = batchFilterMode ? `?mode_id=${batchFilterMode}` : "";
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

  // ─── Type actions ─────────────────────────────────────────────────────────
  async function toggleType(id: number, current: boolean) {
    setTogglingTypeId(id);
    const res = await fetch(`${API}/questions/types/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !current }) });
    if (res.ok) setTypes((p) => p.map((t) => t.id === id ? { ...t, is_active: !current } : t));
    setTogglingTypeId(null);
  }

  async function saveTypeEdit(id: number) {
    const trimmed = editTypeVal.trim(); if (!trimmed) return;
    setSavingType(true);
    const res = await fetch(`${API}/questions/types/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: trimmed }) });
    if (res.ok) { setTypes((p) => p.map((t) => t.id === id ? { ...t, name: trimmed } : t)); setEditingTypeId(null); }
    setSavingType(false);
  }

  async function addType(e: React.FormEvent) {
    e.preventDefault(); if (!newTypeSylId || !newTypeName.trim()) return;
    setAddingType(true); setError(null);
    try {
      const res = await fetch(`${API}/questions/types`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ syllabus_id: Number(newTypeSylId), name: newTypeName.trim() }) });
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error((b as any).message ?? `Server error: ${res.status}`); }
      const created = await res.json(); setTypes((p) => [...p, created]); setNewTypeName(""); setShowAddType(false);
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAddingType(false); }
  }

  async function handleTypesBulkUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setUploadingTypes(true); setError(null); setTypeUploadRes(null);
    try {
      const form = new FormData(); form.append("file", file);
      const res = await fetch(`${API}/questions/types/bulk-upload`, { method: "POST", body: form });
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error((b as any).message ?? `Server error: ${res.status}`); }
      const data = await res.json(); setTypeUploadRes(data.stats);
      // Refresh types
      const qs = typeFilterSyl ? `?syllabus_id=${typeFilterSyl}` : "";
      const refreshed = await fetch(`${API}/questions/types${qs}`).then((r) => r.json());
      setTypes(refreshed);
    } catch (e: any) { setError(e.message ?? "Upload failed"); }
    finally { setUploadingTypes(false); e.target.value = ""; }
  }

  // ─── Batch actions ────────────────────────────────────────────────────────
  async function toggleBatch(id: number, current: boolean) {
    setTogglingBatchId(id);
    const res = await fetch(`${API}/questions/batches/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !current }) });
    if (res.ok) setBatches((p) => p.map((b) => b.id === id ? { ...b, is_active: !current } : b));
    setTogglingBatchId(null);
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

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full gap-4">

      <div className="flex-shrink-0 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Question System</h1>
          <p className="text-sm text-gray-500 mt-1">Manage question modes, types, generation batches, and questions</p>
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
          ["types",     "Question Types"],
          ["batches",   "Generation Batches"],
          ["questions", "Questions"],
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

      {/* ─── Question Types Tab ─── */}
      {tab === "types" && (
        <div className="flex flex-col flex-1 min-h-0 bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 flex-shrink-0">
            <div className="flex items-center gap-3">
              <select value={typeFilterSyl} onChange={(e) => setTypeFilterSyl(e.target.value)} className={selectCls}>
                <option value="">All syllabi</option>
                {syllabi.map((s) => <option key={s.id} value={s.id}>{s.title || s.container_slug}</option>)}
              </select>
              <p className="text-xs text-gray-500">{types.length} type{types.length !== 1 ? "s" : ""}</p>
            </div>
            <div className="flex items-center gap-2">
              {typeUploadRes && (
                <span className="text-xs text-green-400">
                  +{typeUploadRes.inserted} added, {typeUploadRes.skipped} already existed
                  {typeUploadRes.skippedRows > 0 && <span className="text-yellow-500 ml-1">({typeUploadRes.skippedRows} rows skipped)</span>}
                </span>
              )}
              <input ref={typeUploadRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleTypesBulkUpload} />
              <button onClick={() => { setTypeUploadRes(null); typeUploadRef.current?.click(); }} disabled={uploadingTypes}
                className="text-xs px-3 py-1.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 border border-gray-700 text-gray-200 rounded-md transition-colors">
                {uploadingTypes ? "Uploading..." : "Upload Excel"}
              </button>
              <button onClick={() => setShowAddType((p) => !p)}
                className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-md transition-colors">
                {showAddType ? "Cancel" : "+ Add Type"}
              </button>
            </div>
          </div>

          {showAddType && (
            <form onSubmit={addType} className="flex items-end gap-3 px-4 py-3 border-b border-gray-800 flex-shrink-0">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Syllabus</label>
                <select value={newTypeSylId} onChange={(e) => setNewTypeSylId(e.target.value)} className={`${selectCls} w-64`} required>
                  <option value="">Select syllabus</option>
                  {syllabi.map((s) => <option key={s.id} value={s.id}>{s.title || s.container_slug}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Type name</label>
                <input value={newTypeName} onChange={(e) => setNewTypeName(e.target.value)} placeholder="e.g. Numerical" className={`${inputCls} w-40`} required />
              </div>
              <button type="submit" disabled={addingType || !newTypeSylId || !newTypeName.trim()}
                className="text-xs px-4 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors">
                {addingType ? "Adding..." : "Add"}
              </button>
            </form>
          )}

          <div className="flex-1 overflow-y-auto">
            {loadingTypes ? <p className="text-xs text-gray-600 p-4">Loading...</p> : types.length === 0 ? (
              <p className="text-xs text-gray-600 p-4">No types yet. Add one or upload an Excel sheet with columns <span className="font-mono">syllabus_id | name</span>.</p>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-800 bg-gray-800/30">
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">ID</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Syllabus</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Type Name</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Status</th>
                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {types.map((t) =>
                    editingTypeId === t.id ? (
                      <tr key={t.id} className="border-b border-gray-800">
                        <td className="px-4 py-3 text-xs text-gray-500 font-mono">{t.id}</td>
                        <td className="px-4 py-3 text-xs text-gray-500">{t.syllabus.title || t.syllabus.container_slug}</td>
                        <td className="px-4 py-3" colSpan={2}>
                          <input value={editTypeVal} onChange={(e) => setEditTypeVal(e.target.value)}
                            onKeyDown={(e) => { if (e.key === "Enter") saveTypeEdit(t.id); if (e.key === "Escape") setEditingTypeId(null); }}
                            className={`${inputCls} w-40`} autoFocus />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button onClick={() => saveTypeEdit(t.id)} disabled={savingType || !editTypeVal.trim()}
                              className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded transition-colors">
                              {savingType ? "..." : "Save"}
                            </button>
                            <button onClick={() => setEditingTypeId(null)} className="text-xs px-1 py-1 text-gray-500 hover:text-gray-300 transition-colors">✕</button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      <TypeRow key={t.id} t={t} onToggle={toggleType} toggling={togglingTypeId === t.id}
                        onEditStart={(id, name) => { setEditingTypeId(id); setEditTypeVal(name); }} />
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
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 flex-shrink-0">
            <div className="flex items-center gap-3">
              <select value={batchFilterMode} onChange={(e) => setBatchFilterMode(e.target.value)} className={selectCls}>
                <option value="">All modes</option>
                {modes.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <p className="text-xs text-gray-500">{batches.length} batch{batches.length !== 1 ? "es" : ""}</p>
          </div>

          <div className="flex-1 overflow-auto">
            {loadingBatches ? <p className="text-xs text-gray-600 p-4">Loading...</p> : batches.length === 0 ? (
              <p className="text-xs text-gray-600 p-4">No batches yet. Questions are generated automatically by the AI process.</p>
            ) : (
              <table className="w-full min-w-max">
                <thead>
                  <tr className="border-b border-gray-800 bg-gray-800/30">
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
                    <BatchRow key={b.id} b={b} onToggle={toggleBatch} toggling={togglingBatchId === b.id} />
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
            <p className="text-xs text-gray-500 ml-auto">{questions.length} question{questions.length !== 1 ? "s" : ""} · click row to expand</p>
          </div>

          <div className="flex-1 overflow-auto">
            {loadingQuestions ? <p className="text-xs text-gray-600 p-4">Loading...</p> : questions.length === 0 ? (
              <p className="text-xs text-gray-600 p-4">No questions yet. Questions are generated automatically by the AI process.</p>
            ) : (
              <table className="w-full min-w-max">
                <thead>
                  <tr className="border-b border-gray-800 bg-gray-800/30">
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
                    <QuestionRow key={q.id} q={q} onToggle={toggleQuestion} onApprove={approveQuestion} onReject={rejectQuestion}
                      toggling={togglingQId === q.id} approving={approvingQId === q.id} rejecting={rejectingQId === q.id} />
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
