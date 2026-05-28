"use client";

// Syllabi Admin Page — the central management screen for the OpenSchools content hierarchy.
//
// Layout: three-panel design
//   Left panel  — paginated list of all syllabi with search + filter controls
//   Middle panel — unit/chapter/subtopic tree for the selected syllabus
//   Right panel  — tabbed detail editor (Content, Marks, Prompt, Question Types, SEO)
//
// Content hierarchy (all managed from this page):
//   Syllabus → Units → Chapters → Subtopics
//   Syllabus → Allowed Marks (which mark values are available for questions)
//   Syllabus → Question Types (MCQ, True/False, etc.)
//   Syllabus → Prompt Rules (system prompt injected into AI question generation)
//   Syllabus → SEO fields (meta_title, meta_description, content)
//
// The page also handles the "create syllabus" form, which requires selecting
// an institution type (School/University/CompExam) and then cascading dropdowns
// for the appropriate sub-fields (Board+Grade vs University+Program+Semester, etc.).

import { useState, useEffect, useRef } from "react";

// Fall back to the local dev API if the env var isn't set at build time
const API      = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
// Shared Tailwind class strings for consistent dark-theme form inputs
const inputCls  = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500";
const selectCls = `${inputCls} cursor-pointer [color-scheme:dark]`;

// ─── Types ────────────────────────────────────────────────────────────────────

interface Institution       { id: number; name: string; }
interface Country           { id: number; name: string; }
interface State             { id: number; name: string; country_id: number; }
interface Board             { id: number; name: string; }
interface Grade             { id: number; name: string; }
interface University        { id: number; name: string; }
interface Program           { id: number; name: string; }
interface Specialization    { id: number; name: string; program_id: number; }
interface Semester          { id: number; number: number; }
interface CompExam          { id: number; name: string; }
interface Subject           { id: number; name: string; }
interface Language          { id: number; name: string; code: string; }
interface MasterMark        { id: number; value: number; is_active: boolean; }

interface Syllabus {
  id: number;
  institution_id: number;
  country_id: number;
  subject_id: number;
  container_slug: string;
  is_active: boolean;
  has_exam_tracks: boolean;
  has_cb_questions: boolean;
  title: string;
  meta_title: string;
  meta_description: string;
  content: string;
  supermemory_api_key: string | null;
  institution: { name: string };
  country: { name: string };
  subject: { name: string };
}

interface AllowedMark    { id: number; syllabus_id: number; mark_id: number; is_active: boolean; mark: { value: number }; }
interface QuestionType   { id: number; name: string; is_active: boolean; }
interface Unit           { id: number; syllabus_id: number; name: string; is_active: boolean; }
interface Chapter        { id: number; unit_id: number; name: string; is_active: boolean; }
interface Subtopic       { id: number; chapter_id: number; name: string; is_active: boolean; }
interface SyllabusPrompt { id: number; syllabus_id: number; prompt_rules: string; is_active: boolean; }
interface SyllabusConfig { id: number; syllabus_id: number; key: string; value: string; }

type RightTab = "content" | "marks" | "prompt" | "types" | "seo";

// ─── StatusDot ────────────────────────────────────────────────────────────────

// Tiny colored indicator dot — green when active, gray when inactive.
// Used throughout the admin UI next to syllabi, units, chapters, and subtopics.
function StatusDot({ active }: { active: boolean }) {
  return <span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${active ? "bg-green-500" : "bg-gray-600"}`} />;
}

// ─── SyllabusRow ──────────────────────────────────────────────────────────────
// A single row in the left-panel syllabus list.  Defined at module level (not
// inside the parent) to prevent React from unmounting/remounting on every render,
// which would cause input focus loss when typing in search/filter fields.

interface SyllabusRowProps {
  s: Syllabus; isSelected: boolean;
  togglingId: string | null;
  onSelect:  () => void;
  onToggle:  (id: number, current: boolean) => void;
  onDelete:  (id: number, title: string) => void;
  deletingId: number | null;
}

function SyllabusRow({ s, isSelected, togglingId, onSelect, onToggle, onDelete, deletingId }: SyllabusRowProps) {
  const key = `syl-${s.id}`;
  const [copied, setCopied] = useState(false);
  function copyPracticeLink(e: React.MouseEvent) {
    e.stopPropagation();
    navigator.clipboard.writeText(`https://openschools.space/practice?syllabus=${s.id}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  return (
    <li
      onClick={onSelect}
      className={`px-3 py-2.5 cursor-pointer transition-colors border-l-2 ${
        isSelected ? "border-blue-500 bg-blue-950/30" : "border-transparent hover:bg-gray-800/50"
      }`}
    >
      <div className="flex items-center gap-2">
        <StatusDot active={s.is_active} />
        <span className="text-xs text-gray-600 font-mono flex-shrink-0 w-6 text-right">{s.id}</span>
        <div className="flex-1 min-w-0">
          <div className="text-sm text-gray-200 truncate">{s.title || s.container_slug}</div>
          <div className="text-xs text-gray-600 truncate font-mono">{s.container_slug}</div>
          <div className="text-xs text-gray-500 mt-0.5">
            <span className="text-blue-400/70">{s.institution.name}</span>
            <span className="mx-1">·</span>
            {s.country.name}
            <span className="mx-1">·</span>
            {s.subject.name}
          </div>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onToggle(s.id, s.is_active); }}
          disabled={togglingId === key}
          className={`text-xs px-1.5 py-0.5 rounded border transition-colors disabled:opacity-40 flex-shrink-0 ${
            s.is_active ? "border-red-800 text-red-400 hover:bg-red-950" : "border-green-800 text-green-400 hover:bg-green-950"
          }`}
        >
          {togglingId === key ? "..." : s.is_active ? "Off" : "On"}
        </button>
        <button
          onClick={copyPracticeLink}
          className="text-xs px-1.5 py-0.5 rounded border border-gray-700 text-gray-500 hover:border-blue-700 hover:text-blue-400 hover:bg-blue-950 transition-colors flex-shrink-0"
          title="Copy practice link"
        >
          {copied ? "✓" : "Link"}
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(s.id, s.title || s.container_slug); }}
          disabled={deletingId === s.id}
          className="text-xs px-1.5 py-0.5 rounded border border-gray-700 text-gray-500 hover:border-red-800 hover:text-red-400 hover:bg-red-950 transition-colors disabled:opacity-40 flex-shrink-0"
          title="Delete syllabus permanently"
        >
          {deletingId === s.id ? "..." : "Del"}
        </button>
      </div>
    </li>
  );
}

// ─── UnitTree ─────────────────────────────────────────────────────────────────
// Collapsible row for a single unit.  Chapters are loaded lazily on first expand
// (not fetched upfront) to keep the initial page load fast for syllabi with many units.

interface UnitTreeProps {
  unit: Unit;
  editingId: string | null; editValue: string; savingEdit: boolean;
  onEditStart: (key: string, name: string) => void;
  onEditChange: (v: string) => void;
  onEditSave: () => void;
  onEditCancel: () => void;
  onToggle: (id: number, current: boolean) => void;
  toggling: boolean;
  onDelete: (id: number) => Promise<void>;
}

function UnitTree({ unit, editingId, editValue, savingEdit, onEditStart, onEditChange, onEditSave, onEditCancel, onToggle, toggling, onDelete }: UnitTreeProps) {
  const [open,          setOpen]          = useState(false);
  const [chapters,      setChapters]      = useState<Chapter[]>([]);
  const [loadingCh,     setLoadingCh]     = useState(false);
  const [newChapter,    setNewChapter]    = useState("");
  const [addingCh,      setAddingCh]      = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting,      setDeleting]      = useState(false);
  const key       = `unit-${unit.id}`;
  const isEditing = editingId === key;

  function expand() {
    if (!open && chapters.length === 0) {
      setLoadingCh(true);
      fetch(`${API}/academic/chapters?unit_id=${unit.id}`)
        .then((r) => r.json()).then(setChapters).finally(() => setLoadingCh(false));
    }
    setOpen((p) => !p);
  }

  async function addChapter(e: React.FormEvent) {
    e.preventDefault(); if (!newChapter.trim()) return;
    setAddingCh(true);
    try {
      const res = await fetch(`${API}/academic/chapters`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ unit_id: unit.id, name: newChapter.trim() }) });
      if (res.ok) { const created = await res.json(); setChapters((p) => [...p, created]); setNewChapter(""); }
    } finally { setAddingCh(false); }
  }

  return (
    <div className="border border-gray-800 rounded-md overflow-hidden">
      {isEditing ? (
        <div className="flex items-center gap-1.5 px-3 py-2">
          <input value={editValue} onChange={(e) => onEditChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") onEditSave(); if (e.key === "Escape") onEditCancel(); }}
            className={`${inputCls} flex-1 min-w-0`} autoFocus />
          <button onClick={onEditSave} disabled={savingEdit || !editValue.trim()}
            className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded transition-colors">
            {savingEdit ? "..." : "Save"}
          </button>
          <button onClick={onEditCancel} className="text-xs px-2 py-1 text-gray-500 hover:text-gray-300 transition-colors">✕</button>
        </div>
      ) : (
        <div className="flex items-center gap-2 px-3 py-2 bg-gray-800/30 cursor-pointer select-none" onClick={expand}>
          <span className="text-gray-600 text-xs w-3">{open ? "▼" : "▶"}</span>
          <StatusDot active={unit.is_active} />
          <span className="text-xs text-gray-600 font-mono w-5 text-right flex-shrink-0">{unit.id}</span>
          <span className="text-sm text-gray-200 flex-1 truncate font-medium">{unit.name}</span>
          <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => onEditStart(key, unit.name)}
              className="text-xs px-2 py-0.5 text-gray-600 hover:text-gray-300 border border-transparent hover:border-gray-700 rounded transition-colors">
              Edit
            </button>
            <button onClick={() => onToggle(unit.id, unit.is_active)} disabled={toggling}
              className={`text-xs px-1.5 py-0.5 rounded border transition-colors disabled:opacity-40 ${
                unit.is_active ? "border-red-800 text-red-400 hover:bg-red-950" : "border-green-800 text-green-400 hover:bg-green-950"
              }`}>
              {toggling ? "..." : unit.is_active ? "Off" : "On"}
            </button>
            {confirmDelete ? (
              <>
                <span className="text-xs text-red-400 ml-1">Delete?</span>
                <button
                  onClick={async () => { setDeleting(true); await onDelete(unit.id); setDeleting(false); setConfirmDelete(false); }}
                  disabled={deleting}
                  className="text-xs px-1.5 py-0.5 rounded border border-red-700 text-red-400 hover:bg-red-950 transition-colors disabled:opacity-40">
                  {deleting ? "..." : "Yes"}
                </button>
                <button onClick={() => setConfirmDelete(false)}
                  className="text-xs px-1.5 py-0.5 text-gray-500 hover:text-gray-300 transition-colors">
                  No
                </button>
              </>
            ) : (
              <button onClick={() => setConfirmDelete(true)}
                className="text-xs px-1.5 py-0.5 text-gray-700 hover:text-red-400 border border-transparent hover:border-red-900 rounded transition-colors">
                Del
              </button>
            )}
          </div>
        </div>
      )}

      {open && (
        <div className="pl-4 pb-2 border-t border-gray-800">
          {loadingCh ? (
            <p className="text-xs text-gray-600 py-2 px-2">Loading chapters...</p>
          ) : chapters.length === 0 ? (
            <p className="text-xs text-gray-600 py-2 px-2">No chapters yet.</p>
          ) : (
            <div className="mt-1 space-y-1">
              {chapters.map((ch) => <ChapterTree key={ch.id} chapter={ch} />)}
            </div>
          )}
          <form onSubmit={addChapter} className="flex gap-1.5 mt-2 px-2">
            <input value={newChapter} onChange={(e) => setNewChapter(e.target.value)}
              placeholder="New chapter" className={`${inputCls} flex-1`} />
            <button type="submit" disabled={addingCh || !newChapter.trim()}
              className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded transition-colors">
              {addingCh ? "..." : "+"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

// ─── ChapterTree ──────────────────────────────────────────────────────────────
// Collapsible row for a single chapter within a unit.  Subtopics are also loaded
// lazily on first expand.  All edits (name, active toggle) use optimistic local
// state so the UI responds instantly without waiting for the API round-trip.

function ChapterTree({ chapter }: { chapter: Chapter }) {
  // Chapter display state (self-contained so edits/toggles reflect immediately)
  const [displayName, setDisplayName] = useState(chapter.name);
  const [isActive,    setIsActive]    = useState(chapter.is_active);
  const [toggling,    setToggling]    = useState(false);
  const [editing,     setEditing]     = useState(false);
  const [editVal,     setEditVal]     = useState(chapter.name);
  const [saving,      setSaving]      = useState(false);

  // Expand / subtopics
  const [open,       setOpen]       = useState(false);
  const [subtopics,  setSubtopics]  = useState<Subtopic[]>([]);
  const [loadingSt,  setLoadingSt]  = useState(false);
  const [newSt,      setNewSt]      = useState("");
  const [addingSt,   setAddingSt]   = useState(false);

  // Subtopic inline edit/toggle state
  const [editingStId,  setEditingStId]  = useState<number | null>(null);
  const [editStVal,    setEditStVal]    = useState("");
  const [savingSt,     setSavingSt]     = useState(false);
  const [togglingStId, setTogglingStId] = useState<number | null>(null);

  async function toggleChapter() {
    setToggling(true);
    const res = await fetch(`${API}/academic/chapters/${chapter.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !isActive }),
    });
    if (res.ok) {
      setIsActive((p) => !p);
      // Collapse and clear subtopics — the backend may have cascade-toggled them,
      // so we force a fresh fetch from the server on the next expand.
      setOpen(false);
      setSubtopics([]);
    }
    setToggling(false);
  }

  async function saveChapterEdit() {
    const trimmed = editVal.trim(); if (!trimmed) return;
    setSaving(true);
    const res = await fetch(`${API}/academic/chapters/${chapter.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: trimmed }),
    });
    if (res.ok) { setDisplayName(trimmed); setEditing(false); }
    setSaving(false);
  }

  function expand() {
    if (!open && subtopics.length === 0) {
      setLoadingSt(true);
      fetch(`${API}/academic/subtopics?chapter_id=${chapter.id}`)
        .then((r) => r.json()).then(setSubtopics).finally(() => setLoadingSt(false));
    }
    setOpen((p) => !p);
  }

  async function addSubtopic(e: React.FormEvent) {
    e.preventDefault(); if (!newSt.trim()) return;
    setAddingSt(true);
    const res = await fetch(`${API}/academic/subtopics`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chapter_id: chapter.id, name: newSt.trim() }),
    });
    if (res.ok) { const created = await res.json(); setSubtopics((p) => [...p, created]); setNewSt(""); }
    setAddingSt(false);
  }

  async function toggleSubtopic(id: number, current: boolean) {
    setTogglingStId(id);
    const res = await fetch(`${API}/academic/subtopics/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !current }),
    });
    if (res.ok) setSubtopics((p) => p.map((x) => x.id === id ? { ...x, is_active: !current } : x));
    setTogglingStId(null);
  }

  async function saveSubtopicEdit(id: number) {
    const trimmed = editStVal.trim(); if (!trimmed) return;
    setSavingSt(true);
    const res = await fetch(`${API}/academic/subtopics/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: trimmed }),
    });
    if (res.ok) { setSubtopics((p) => p.map((x) => x.id === id ? { ...x, name: trimmed } : x)); setEditingStId(null); }
    setSavingSt(false);
  }

  return (
    <div className="border border-gray-800/50 rounded overflow-hidden">
      {editing ? (
        <div className="flex items-center gap-1.5 px-2 py-1.5">
          <input value={editVal} onChange={(e) => setEditVal(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") saveChapterEdit(); if (e.key === "Escape") setEditing(false); }}
            className={`${inputCls} flex-1 min-w-0`} autoFocus />
          <button onClick={saveChapterEdit} disabled={saving || !editVal.trim()}
            className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded transition-colors">
            {saving ? "..." : "Save"}
          </button>
          <button onClick={() => setEditing(false)} className="text-xs px-1 py-1 text-gray-500 hover:text-gray-300 transition-colors">✕</button>
        </div>
      ) : (
        <div className="flex items-center gap-2 px-2 py-1.5 cursor-pointer select-none hover:bg-gray-800/30" onClick={expand}>
          <span className="text-gray-600 text-xs w-3">{open ? "▼" : "▶"}</span>
          <StatusDot active={isActive} />
          <span className="text-xs text-gray-600 font-mono w-5 text-right flex-shrink-0">{chapter.id}</span>
          <span className="text-xs text-gray-300 flex-1 truncate">{displayName}</span>
          <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => { setEditing(true); setEditVal(displayName); }}
              className="text-xs px-1.5 py-0.5 text-gray-600 hover:text-gray-300 border border-transparent hover:border-gray-700 rounded transition-colors">
              Edit
            </button>
            <button onClick={toggleChapter} disabled={toggling}
              className={`text-xs px-1.5 py-0.5 rounded border transition-colors disabled:opacity-40 ${
                isActive ? "border-red-800 text-red-400 hover:bg-red-950" : "border-green-800 text-green-400 hover:bg-green-950"
              }`}>
              {toggling ? "..." : isActive ? "Off" : "On"}
            </button>
          </div>
        </div>
      )}

      {open && (
        <div className="pl-4 border-t border-gray-800/50 pb-1">
          {loadingSt ? (
            <p className="text-xs text-gray-600 py-1 px-1">Loading...</p>
          ) : subtopics.length === 0 ? (
            <p className="text-xs text-gray-600 py-1 px-1">No subtopics.</p>
          ) : subtopics.map((st) => (
            <div key={st.id}>
              {editingStId === st.id ? (
                <div className="flex items-center gap-1 py-1 px-1">
                  <input value={editStVal} onChange={(e) => setEditStVal(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") saveSubtopicEdit(st.id); if (e.key === "Escape") setEditingStId(null); }}
                    className={`${inputCls} flex-1 min-w-0`} autoFocus />
                  <button onClick={() => saveSubtopicEdit(st.id)} disabled={savingSt || !editStVal.trim()}
                    className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded transition-colors">
                    {savingSt ? "..." : "Save"}
                  </button>
                  <button onClick={() => setEditingStId(null)} className="text-xs px-1 py-1 text-gray-500 hover:text-gray-300 transition-colors">✕</button>
                </div>
              ) : (
                <div className="flex items-center gap-2 py-1 px-1">
                  <StatusDot active={st.is_active} />
                  <span className="text-xs text-gray-600 font-mono w-5 text-right flex-shrink-0">{st.id}</span>
                  <span className="text-xs text-gray-400 flex-1 truncate">{st.name}</span>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button onClick={() => { setEditingStId(st.id); setEditStVal(st.name); }}
                      className="text-xs px-1.5 py-0.5 text-gray-600 hover:text-gray-300 border border-transparent hover:border-gray-700 rounded transition-colors">
                      Edit
                    </button>
                    <button onClick={() => toggleSubtopic(st.id, st.is_active)} disabled={togglingStId === st.id}
                      className={`text-xs px-1.5 py-0.5 rounded border transition-colors disabled:opacity-40 ${
                        st.is_active ? "border-red-800 text-red-400 hover:bg-red-950" : "border-green-800 text-green-400 hover:bg-green-950"
                      }`}>
                      {togglingStId === st.id ? "..." : st.is_active ? "Off" : "On"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
          <form onSubmit={addSubtopic} className="flex gap-1 mt-1 pr-1">
            <input value={newSt} onChange={(e) => setNewSt(e.target.value)}
              placeholder="New subtopic" className={`${inputCls} flex-1`} />
            <button type="submit" disabled={addingSt || !newSt.trim()}
              className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded transition-colors">
              {addingSt ? "..." : "+"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function SyllabiPage() {
  // Lookup data
  const [institutions,     setInstitutions]     = useState<Institution[]>([]);
  const [countries,        setCountries]        = useState<Country[]>([]);
  const [states,           setStates]           = useState<State[]>([]);
  const [boards,           setBoards]           = useState<Board[]>([]);
  const [grades,           setGrades]           = useState<Grade[]>([]);
  const [universities,     setUniversities]     = useState<University[]>([]);
  const [programs,         setPrograms]         = useState<Program[]>([]);
  const [specializations,  setSpecializations]  = useState<Specialization[]>([]);
  const [semesters,        setSemesters]        = useState<Semester[]>([]);
  const [compExams,        setCompExams]        = useState<CompExam[]>([]);
  const [subjects,         setSubjects]         = useState<Subject[]>([]);
  const [masterMarks,      setMasterMarks]      = useState<MasterMark[]>([]);
  const [languages,        setLanguages]        = useState<Language[]>([]);

  // Syllabi list
  const [syllabi,        setSyllabi]        = useState<Syllabus[]>([]);
  const [loading,        setLoading]        = useState(true);
  const [filterInstId,   setFilterInstId]   = useState("");
  const [searchQuery,    setSearchQuery]    = useState("");
  const [selectedSyl,   setSelectedSyl]    = useState<Syllabus | null>(null);

  // Right panel
  const [rightTab,       setRightTab]       = useState<RightTab>("content");

  // Content tree
  const [units,          setUnits]          = useState<Unit[]>([]);
  const [loadingUnits,   setLoadingUnits]   = useState(false);
  const [contentCounts,  setContentCounts]  = useState<{ units: number; chapters: number; subtopics: number } | null>(null);
  const [newUnit,        setNewUnit]        = useState("");
  const [addingUnit,     setAddingUnit]     = useState(false);
  const [togglingUnitId,   setTogglingUnitId]   = useState<number | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [deletingAll,      setDeletingAll]      = useState(false);

  // Allowed marks
  const [allowedMarks,    setAllowedMarks]    = useState<AllowedMark[]>([]);
  const [loadingMarks,    setLoadingMarks]    = useState(false);
  const [selectedMarkIds, setSelectedMarkIds] = useState<Set<number>>(new Set());
  const [addingAllowed,   setAddingAllowed]   = useState(false);

  // SEO fields
  const [seoTitle,         setSeoTitle]         = useState("");
  const [seoMetaTitle,     setSeoMetaTitle]     = useState("");
  const [seoMetaDesc,      setSeoMetaDesc]      = useState("");
  const [seoContent,       setSeoContent]       = useState("");
  const [savingSeo,        setSavingSeo]        = useState(false);
  const [seoSaved,         setSeoSaved]         = useState(false);

  // Syllabus prompt
  const [syllabusPrompt,   setSyllabusPrompt]   = useState<SyllabusPrompt | null>(null);
  const [promptRules,      setPromptRules]      = useState("");
  const [savingPrompt,     setSavingPrompt]     = useState(false);
  const [loadingPrompt,    setLoadingPrompt]    = useState(false);

  // Syllabus config
  const [syllabusConfig,   setSyllabusConfig]   = useState<SyllabusConfig[]>([]);
  const [loadingConfig,    setLoadingConfig]    = useState(false);
  const [newCfgKey,        setNewCfgKey]        = useState("");
  const [newCfgValue,      setNewCfgValue]      = useState("");
  const [addingConfig,     setAddingConfig]     = useState(false);

  // ─── Question Types ──────────────────────────────────────────────────────
  const [qTypes,          setQTypes]          = useState<QuestionType[]>([]);
  const [loadingTypes,    setLoadingTypes]    = useState(false);
  const [typesLoaded,     setTypesLoaded]     = useState(false);
  const [togglingTypeId,  setTogglingTypeId]  = useState<number | null>(null);
  const [deletingTypeId,  setDeletingTypeId]  = useState<number | null>(null);
  const [editingTypeId,   setEditingTypeId]   = useState<number | null>(null);
  const [editTypeVal,     setEditTypeVal]     = useState("");
  const [savingType,      setSavingType]      = useState(false);
  const [showAddType,     setShowAddType]     = useState(false);
  const [newTypeName,     setNewTypeName]     = useState("");
  const [addingType,      setAddingType]      = useState(false);
  const typeUploadRef                          = useRef<HTMLInputElement>(null);
  const [uploadingTypes,  setUploadingTypes]  = useState(false);
  const [typeUploadRes,   setTypeUploadRes]   = useState<{ inserted: number; skipped: number } | null>(null);

  // Global question types bulk upload (multi-syllabus)
  const globalTypeUploadRef                              = useRef<HTMLInputElement>(null);
  const [uploadingGlobalTypes,  setUploadingGlobalTypes] = useState(false);
  const [globalTypeUploadRes,   setGlobalTypeUploadRes]  = useState<{ inserted: number; skipped: number } | null>(null);

  // Syllabi bulk upload
  const syllabiInputRef                        = useRef<HTMLInputElement>(null);
  const [uploadingSyllabi,  setUploadingSyllabi]  = useState(false);
  const [syllabusUploadResult, setSyllabusUploadResult] = useState<any | null>(null);
  const [showExcelFormat,  setShowExcelFormat]  = useState(false);

  // Content bulk upload
  const bulkInputRef                         = useRef<HTMLInputElement>(null);
  const [uploadingContent, setUploadingContent] = useState(false);
  const [contentResult,    setContentResult]    = useState<any | null>(null);

  // Shared tree edit state
  const [editingId,  setEditingId]  = useState<string | null>(null);
  const [editValue,  setEditValue]  = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Supermemory key
  const [smKey,         setSmKey]         = useState("");
  const [smKeyVisible,  setSmKeyVisible]  = useState(false);
  const [smKeyConfirm,  setSmKeyConfirm]  = useState(false);
  const [savingSmKey,   setSavingSmKey]   = useState(false);
  const [smKeySaved,    setSmKeySaved]    = useState(false);

  // Add syllabus form
  const [showAddForm,   setShowAddForm]   = useState(false);
  const [togglingId,    setTogglingId]    = useState<string | null>(null);
  const [error,         setError]         = useState<string | null>(null);
  const [deletingId,    setDeletingId]    = useState<number | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: number; title: string } | null>(null);

  // Add syllabus form state
  const [formInstId,  setFormInstId]  = useState("");
  const [formCountry, setFormCountry] = useState("");
  const [formState,   setFormState]   = useState("");
  const [formBoard,   setFormBoard]   = useState("");
  const [formGrade,   setFormGrade]   = useState("");
  const [formUni,     setFormUni]     = useState("");
  const [formProgram, setFormProgram] = useState("");
  const [formSpec,    setFormSpec]    = useState("");
  const [formSem,     setFormSem]     = useState("");
  const [formExam,    setFormExam]    = useState("");
  const [formMedium,  setFormMedium]  = useState("");
  const [formSubject, setFormSubject] = useState("");
  const [submitting,  setSubmitting]  = useState(false);

  // Dynamic states for form
  const [formStates,   setFormStates]   = useState<State[]>([]);
  const [formSpecs,    setFormSpecs]    = useState<Specialization[]>([]);

  const selectedInst = institutions.find((i) => i.id === Number(formInstId));
  const instType     = selectedInst?.name?.toLowerCase() ?? "";
  const isSchool     = instType === "school";
  const isUGPG       = instType === "ug" || instType === "pg";
  const isCompExam   = instType === "competitive exam" || instType === "competitive exams";

  // Load lookup data on mount
  useEffect(() => {
    Promise.all([
      fetch(`${API}/institutions/institutions`).then((r) => r.json()),
      fetch(`${API}/geography/countries`).then((r) => r.json()),
      fetch(`${API}/institutions/boards`).then((r) => r.json()),
      fetch(`${API}/institutions/grades`).then((r) => r.json()),
      fetch(`${API}/higher-education/universities`).then((r) => r.json()),
      fetch(`${API}/higher-education/programs`).then((r) => r.json()),
      fetch(`${API}/higher-education/specializations`).then((r) => r.json()),
      fetch(`${API}/higher-education/semesters`).then((r) => r.json()),
      fetch(`${API}/competitive-exams`).then((r) => r.json()),
      fetch(`${API}/academic/subjects`).then((r) => r.json()),
      fetch(`${API}/academic/master-marks`).then((r) => r.json()),
      fetch(`${API}/languages`).then((r) => r.json()),
    ]).then(([inst, cntry, brd, grd, uni, prog, spec, sem, exam, subj, marks, langs]) => {
      setInstitutions(inst); setCountries(cntry); setBoards(brd); setGrades(grd);
      setUniversities(uni); setPrograms(prog); setSpecializations(spec); setSemesters(sem);
      setCompExams(exam); setSubjects(subj); setMasterMarks(marks); setLanguages(langs);
    }).catch(() => setError("Failed to load lookup data"));
  }, []);

  // Load syllabi
  useEffect(() => {
    setLoading(true);
    const qs = filterInstId ? `?institution_id=${filterInstId}` : "";
    fetch(`${API}/academic/syllabi${qs}`)
      .then((r) => r.json()).then(setSyllabi).catch(() => setError("Failed to load syllabi")).finally(() => setLoading(false));
  }, [filterInstId]);

  // Load states when country changes in form
  useEffect(() => {
    if (!formCountry) { setFormStates([]); setFormState(""); return; }
    fetch(`${API}/geography/states?country_id=${formCountry}`)
      .then((r) => r.json()).then(setFormStates).catch(() => {});
    setFormState("");
  }, [formCountry]);

  // Load specializations when program changes in form
  useEffect(() => {
    if (!formProgram) { setFormSpecs([]); setFormSpec(""); return; }
    const filtered = specializations.filter((s) => s.program_id === Number(formProgram));
    setFormSpecs(filtered);
    setFormSpec("");
  }, [formProgram, specializations]);

  // Load question types when types tab opens
  useEffect(() => {
    if (rightTab !== "types" || !selectedSyl || typesLoaded) return;
    setTypesLoaded(true);
    setLoadingTypes(true);
    fetch(`${API}/questions/types?syllabus_id=${selectedSyl.id}`)
      .then((r) => r.json()).then(setQTypes)
      .catch(() => {})
      .finally(() => setLoadingTypes(false));
  }, [rightTab, selectedSyl, typesLoaded]);

  // ─── Question Type actions ──────────────────────────────────────────────
  async function toggleType(id: number, current: boolean) {
    setTogglingTypeId(id);
    const res = await fetch(`${API}/questions/types/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !current }) });
    if (res.ok) setQTypes((p) => p.map((t) => t.id === id ? { ...t, is_active: !current } : t));
    setTogglingTypeId(null);
  }

  async function deleteType(id: number, name: string) {
    if (!confirm(`Delete question type "${name}"? Any questions using this type will have their type cleared.`)) return;
    setDeletingTypeId(id);
    const res = await fetch(`${API}/questions/types/${id}`, { method: "DELETE" });
    if (res.ok) setQTypes((p) => p.filter((t) => t.id !== id));
    else setError("Failed to delete type");
    setDeletingTypeId(null);
  }

  async function saveTypeEdit(id: number) {
    const trimmed = editTypeVal.trim(); if (!trimmed) return;
    setSavingType(true);
    const res = await fetch(`${API}/questions/types/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: trimmed }) });
    if (res.ok) { setQTypes((p) => p.map((t) => t.id === id ? { ...t, name: trimmed } : t)); setEditingTypeId(null); }
    setSavingType(false);
  }

  async function addType(e: React.FormEvent) {
    e.preventDefault(); if (!newTypeName.trim() || !selectedSyl) return;
    setAddingType(true);
    try {
      const res = await fetch(`${API}/questions/types`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ syllabus_id: selectedSyl.id, name: newTypeName.trim() }) });
      if (!res.ok) throw new Error();
      const created = await res.json(); setQTypes((p) => [...p, created]); setNewTypeName(""); setShowAddType(false);
    } catch { setError("Failed to add type"); }
    finally { setAddingType(false); }
  }

  async function handleTypesBulkUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file || !selectedSyl) return;
    setUploadingTypes(true); setTypeUploadRes(null);
    try {
      const form = new FormData(); form.append("file", file);
      const res = await fetch(`${API}/questions/types/bulk-upload`, { method: "POST", body: form });
      if (!res.ok) throw new Error();
      const data = await res.json(); setTypeUploadRes(data.stats);
      const refreshed = await fetch(`${API}/questions/types?syllabus_id=${selectedSyl.id}`).then((r) => r.json());
      setQTypes(refreshed);
    } catch { setError("Upload failed"); }
    finally { setUploadingTypes(false); e.target.value = ""; }
  }

  async function handleGlobalTypesBulkUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setUploadingGlobalTypes(true); setGlobalTypeUploadRes(null);
    try {
      const form = new FormData(); form.append("file", file);
      const res = await fetch(`${API}/questions/types/bulk-upload`, { method: "POST", body: form });
      if (!res.ok) throw new Error();
      const data = await res.json(); setGlobalTypeUploadRes(data.stats);
      // Refresh types for currently selected syllabus if any
      if (selectedSyl) {
        const refreshed = await fetch(`${API}/questions/types?syllabus_id=${selectedSyl.id}`).then((r) => r.json());
        setQTypes(refreshed);
      }
    } catch { setError("Global types upload failed"); }
    finally { setUploadingGlobalTypes(false); e.target.value = ""; }
  }

  // Sync SEO state when syllabus selected
  useEffect(() => {
    if (!selectedSyl) { setSeoTitle(""); setSeoMetaTitle(""); setSeoMetaDesc(""); setSeoContent(""); return; }
    setSeoTitle(selectedSyl.title ?? "");
    setSeoMetaTitle(selectedSyl.meta_title ?? "");
    setSeoMetaDesc(selectedSyl.meta_description ?? "");
    setSeoContent(selectedSyl.content ?? "");
  }, [selectedSyl?.id]);

  // Load units + marks + prompt + config when syllabus selected
  useEffect(() => {
    if (!selectedSyl) {
      setUnits([]); setAllowedMarks([]); setContentCounts(null);
      setSyllabusPrompt(null); setPromptRules(""); setSyllabusConfig([]);
      setQTypes([]); setTypesLoaded(false); setShowAddType(false);
      setSmKey(""); setSmKeySaved(false); setSmKeyConfirm(false); setSmKeyVisible(false);
      return;
    }
    // Reset types state whenever a (different) syllabus is selected
    setQTypes([]); setTypesLoaded(false); setShowAddType(false);
    setSmKey(selectedSyl.supermemory_api_key ?? ""); setSmKeySaved(false); setSmKeyConfirm(false); setSmKeyVisible(false);
    setLoadingUnits(true);
    fetch(`${API}/academic/units?syllabus_id=${selectedSyl.id}`)
      .then((r) => r.json()).then(setUnits).finally(() => setLoadingUnits(false));
    fetch(`${API}/academic/units/content-counts?syllabus_id=${selectedSyl.id}`)
      .then((r) => r.json()).then(setContentCounts).catch(() => {});
    setLoadingMarks(true);
    fetch(`${API}/academic/syllabus-allowed-marks?syllabus_id=${selectedSyl.id}`)
      .then((r) => r.json()).then(setAllowedMarks).finally(() => setLoadingMarks(false));
    setLoadingPrompt(true);
    fetch(`${API}/academic/syllabus-prompts?syllabus_id=${selectedSyl.id}`)
      .then((r) => r.json()).then((rows: SyllabusPrompt[]) => {
        const p = rows[0] ?? null;
        setSyllabusPrompt(p);
        setPromptRules(p?.prompt_rules ?? "");
      }).finally(() => setLoadingPrompt(false));
    setLoadingConfig(true);
    fetch(`${API}/academic/syllabus-config?syllabus_id=${selectedSyl.id}`)
      .then((r) => r.json()).then(setSyllabusConfig).finally(() => setLoadingConfig(false));
  }, [selectedSyl]);

  // ─── Syllabus actions ─────────────────────────────────────────────────────
  async function toggleSyllabus(id: number, current: boolean) {
    const key = `syl-${id}`;
    setTogglingId(key); setError(null);
    try {
      const res = await fetch(`${API}/academic/syllabi/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !current }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setSyllabi((p) => p.map((x) => x.id === id ? { ...x, is_active: !current } : x));
      if (selectedSyl?.id === id) setSelectedSyl((s) => s ? { ...s, is_active: !current } : s);
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setTogglingId(null); }
  }

  async function toggleExamTracks(id: number, current: boolean) {
    try {
      const res = await fetch(`${API}/academic/syllabi/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ has_exam_tracks: !current }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setSyllabi((p) => p.map((x) => x.id === id ? { ...x, has_exam_tracks: !current } : x));
      if (selectedSyl?.id === id) setSelectedSyl((s) => s ? { ...s, has_exam_tracks: !current } : s);
    } catch (e: any) { setError(e.message ?? "Failed"); }
  }

  async function toggleCbQuestions(id: number, current: boolean) {
    try {
      const res = await fetch(`${API}/academic/syllabi/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ has_cb_questions: !current }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setSyllabi((p) => p.map((x) => x.id === id ? { ...x, has_cb_questions: !current } : x));
      if (selectedSyl?.id === id) setSelectedSyl((s) => s ? { ...s, has_cb_questions: !current } : s);
    } catch (e: any) { setError(e.message ?? "Failed"); }
  }

  async function saveSupermemoryKey() {
    if (!selectedSyl) return;
    setSavingSmKey(true); setError(null);
    try {
      const key = smKey.trim() || null;
      const res = await fetch(`${API}/academic/syllabi/${selectedSyl.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ supermemory_api_key: key }),
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setSyllabi((p) => p.map((x) => x.id === selectedSyl.id ? { ...x, supermemory_api_key: key } : x));
      setSelectedSyl((s) => s ? { ...s, supermemory_api_key: key } : s);
      setSmKeyConfirm(false); setSmKeySaved(true);
      setTimeout(() => setSmKeySaved(false), 2000);
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setSavingSmKey(false); }
  }

  async function saveSeoContent() {
    if (!selectedSyl) return;
    setSavingSeo(true); setError(null);
    try {
      const body = { title: seoTitle.trim(), meta_title: seoMetaTitle.trim(), meta_description: seoMetaDesc.trim(), content: seoContent.trim() };
      const res = await fetch(`${API}/academic/syllabi/${selectedSyl.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setSyllabi((p) => p.map((x) => x.id === selectedSyl.id ? { ...x, ...body } : x));
      setSelectedSyl((s) => s ? { ...s, ...body } : s);
      setSeoSaved(true);
      setTimeout(() => setSeoSaved(false), 2000);
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setSavingSeo(false); }
  }

  async function deleteSyllabus(id: number) {
    setDeletingId(id); setError(null); setDeleteConfirm(null);
    try {
      const res = await fetch(`${API}/academic/syllabi/${id}`, { method: "DELETE" });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.message ?? `Server error: ${res.status}`);
      setSyllabi((p) => p.filter((x) => x.id !== id));
      if (selectedSyl?.id === id) setSelectedSyl(null);
    } catch (e: any) { setError(e.message ?? "Delete failed"); }
    finally { setDeletingId(null); }
  }

  async function submitAddSyllabus(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true); setError(null);
    try {
      const body: Record<string, unknown> = {
        institution_id: Number(formInstId),
        country_id:     Number(formCountry),
        subject_id:     Number(formSubject),
        content:        "",
      };
      if (formState)   body.state_id                 = Number(formState);
      if (formBoard)   body.board_id                 = Number(formBoard);
      if (formGrade)   body.grade_id                 = Number(formGrade);
      if (formUni)     body.affiliated_university_id = Number(formUni);
      if (formProgram) body.program_id               = Number(formProgram);
      if (formSpec)    body.specialization_id        = Number(formSpec);
      if (formSem)     body.semester_id              = Number(formSem);
      if (formExam)    body.competitive_exam_id      = Number(formExam);
      if (formMedium)  body.medium_id                = Number(formMedium);

      const res = await fetch(`${API}/academic/syllabi`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error(b.message ?? `Server error: ${res.status}`); }
      await res.json();
      const qs = filterInstId ? `?institution_id=${filterInstId}` : "";
      const refreshed = await fetch(`${API}/academic/syllabi${qs}`).then((r) => r.json());
      setSyllabi(refreshed);
      setShowAddForm(false);
      resetForm();
    } catch (e: any) { setError(e.message ?? "Failed to create syllabus"); }
    finally { setSubmitting(false); }
  }

  function resetForm() {
    setFormInstId(""); setFormCountry(""); setFormState(""); setFormBoard("");
    setFormGrade(""); setFormUni(""); setFormProgram(""); setFormSpec("");
    setFormSem(""); setFormExam(""); setFormMedium(""); setFormSubject("");
  }

  // ─── Syllabi bulk upload ──────────────────────────────────────────────────
  async function handleSyllabiUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setUploadingSyllabi(true); setError(null); setSyllabusUploadResult(null);
    try {
      const form = new FormData(); form.append("file", file);
      const res = await fetch(`${API}/academic/syllabi/bulk-upload`, { method: "POST", body: form });
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error(b.message ?? `Server error: ${res.status}`); }
      const data = await res.json(); setSyllabusUploadResult(data.stats);
      const qs = filterInstId ? `?institution_id=${filterInstId}` : "";
      const refreshed = await fetch(`${API}/academic/syllabi${qs}`).then((r) => r.json());
      setSyllabi(refreshed);
    } catch (e: any) { setError(e.message ?? "Upload failed"); }
    finally { setUploadingSyllabi(false); e.target.value = ""; }
  }

  // ─── Unit actions ─────────────────────────────────────────────────────────
  async function addUnit(e: React.FormEvent) {
    e.preventDefault(); if (!newUnit.trim() || !selectedSyl) return;
    setAddingUnit(true);
    try {
      const res = await fetch(`${API}/academic/units`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ syllabus_id: selectedSyl.id, name: newUnit.trim() }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      setUnits((p) => [...p, created]); setNewUnit("");
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAddingUnit(false); }
  }

  async function handleDeleteUnit(id: number) {
    try {
      const res = await fetch(`${API}/academic/units/${id}`, { method: "DELETE" });
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error(b.message ?? `Server error: ${res.status}`); }
      setUnits((p) => p.filter((x) => x.id !== id));
      if (selectedSyl) {
        fetch(`${API}/academic/units/content-counts?syllabus_id=${selectedSyl.id}`)
          .then((r) => r.json()).then(setContentCounts).catch(() => {});
      }
    } catch (e: any) { setError(e.message ?? "Failed to delete unit"); }
  }

  async function handleDeleteAllUnits() {
    if (!selectedSyl) return;
    setDeletingAll(true);
    try {
      const res = await fetch(`${API}/academic/units?syllabus_id=${selectedSyl.id}`, { method: "DELETE" });
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error(b.message ?? `Server error: ${res.status}`); }
      setUnits([]);
      setContentCounts(null);
    } catch (e: any) { setError(e.message ?? "Failed to delete all units"); }
    finally { setDeletingAll(false); setConfirmDeleteAll(false); }
  }

  // ─── Tree edit (unit name only — chapter/subtopic edits are self-contained) ─
  async function onEditSave() {
    const trimmed = editValue.trim(); if (!trimmed || !editingId) return;
    setSavingEdit(true);
    try {
      if (editingId.startsWith("unit-")) {
        const id = Number(editingId.replace("unit-", ""));
        const res = await fetch(`${API}/academic/units/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: trimmed }) });
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        setUnits((p) => p.map((x) => x.id === id ? { ...x, name: trimmed } : x));
      }
      setEditingId(null);
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setSavingEdit(false); }
  }

  // ─── Unit toggle ──────────────────────────────────────────────────────────
  async function toggleUnit(id: number, current: boolean) {
    setTogglingUnitId(id);
    try {
      const res = await fetch(`${API}/academic/units/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !current }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setUnits((p) => p.map((x) => x.id === id ? { ...x, is_active: !current } : x));
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setTogglingUnitId(null); }
  }

  // ─── Syllabus prompt ──────────────────────────────────────────────────────
  async function savePrompt() {
    if (!selectedSyl || !promptRules.trim()) return;
    setSavingPrompt(true);
    try {
      if (syllabusPrompt) {
        const res = await fetch(`${API}/academic/syllabus-prompts/${syllabusPrompt.id}`, {
          method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt_rules: promptRules.trim() }),
        });
        if (res.ok) setSyllabusPrompt({ ...syllabusPrompt, prompt_rules: promptRules.trim() });
      } else {
        const res = await fetch(`${API}/academic/syllabus-prompts`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ syllabus_id: selectedSyl.id, prompt_rules: promptRules.trim() }),
        });
        if (res.ok) setSyllabusPrompt(await res.json());
      }
    } finally { setSavingPrompt(false); }
  }

  // ─── Syllabus config ───────────────────────────────────────────────────────
  async function addConfig(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSyl || !newCfgKey.trim() || !newCfgValue.trim()) return;
    setAddingConfig(true);
    try {
      const res = await fetch(`${API}/academic/syllabus-config`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ syllabus_id: selectedSyl.id, key: newCfgKey.trim(), value: newCfgValue.trim() }),
      });
      if (res.ok) { const created = await res.json(); setSyllabusConfig((p) => [...p, created]); setNewCfgKey(""); setNewCfgValue(""); }
    } finally { setAddingConfig(false); }
  }

  async function deleteConfig(id: number) {
    const res = await fetch(`${API}/academic/syllabus-config/${id}`, { method: "DELETE" });
    if (res.ok) setSyllabusConfig((p) => p.filter((c) => c.id !== id));
  }

  // ─── Allowed marks ────────────────────────────────────────────────────────
  async function addAllowedMarks(e: React.FormEvent) {
    e.preventDefault(); if (selectedMarkIds.size === 0 || !selectedSyl) return;
    setAddingAllowed(true); setError(null);
    try {
      const added: AllowedMark[] = [];
      for (const mark_id of Array.from(selectedMarkIds)) {
        const res = await fetch(`${API}/academic/syllabus-allowed-marks`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ syllabus_id: selectedSyl.id, mark_id }) });
        if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error(b.message ?? `Server error: ${res.status}`); }
        added.push(await res.json());
      }
      setAllowedMarks((p) => [...p, ...added]); setSelectedMarkIds(new Set());
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAddingAllowed(false); }
  }

  async function toggleAllowedMark(id: number, current: boolean) {
    const res = await fetch(`${API}/academic/syllabus-allowed-marks/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !current }) });
    if (res.ok) setAllowedMarks((p) => p.map((x) => x.id === id ? { ...x, is_active: !current } : x));
  }

  // ─── Content bulk upload ──────────────────────────────────────────────────
  async function handleContentUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setUploadingContent(true); setContentResult(null); setError(null);
    try {
      const form = new FormData(); form.append("file", file);
      const res = await fetch(`${API}/academic/units/bulk-upload`, { method: "POST", body: form });
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error(b.message ?? `Server error: ${res.status}`); }
      const data = await res.json(); setContentResult(data.stats);
      if (selectedSyl) {
        const refreshed = await fetch(`${API}/academic/units?syllabus_id=${selectedSyl.id}`).then((r) => r.json());
        setUnits(refreshed);
        fetch(`${API}/academic/units/content-counts?syllabus_id=${selectedSyl.id}`)
          .then((r) => r.json()).then(setContentCounts).catch(() => {});
      }
    } catch (e: any) { setError(e.message ?? "Upload failed"); }
    finally { setUploadingContent(false); e.target.value = ""; }
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  const filteredSyllabi = searchQuery.trim()
    ? syllabi.filter((s) => {
        const q = searchQuery.toLowerCase();
        return (
          (s.subject?.name ?? "").toLowerCase().includes(q) ||
          s.container_slug.toLowerCase().includes(q) ||
          s.title.toLowerCase().includes(q)
        );
      })
    : syllabi;

  return (
    <div className="flex flex-col h-full gap-4">

      {/* Delete confirmation modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-gray-900 border border-red-800 rounded-xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="text-base font-bold text-white mb-2">Delete Syllabus?</h3>
            <p className="text-sm text-gray-400 mb-1">
              This will permanently delete <span className="text-white font-medium">{deleteConfirm.title}</span> and <span className="text-red-400 font-medium">all its units, chapters, questions, and related data</span>.
            </p>
            <p className="text-xs text-gray-600 mb-5">This cannot be undone. Blocked if purchases exist.</p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-2 rounded-lg border border-gray-700 text-gray-400 hover:text-white text-sm transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteSyllabus(deleteConfirm.id)}
                className="flex-1 px-4 py-2 rounded-lg bg-red-700 hover:bg-red-600 text-white text-sm font-semibold transition-colors"
              >
                Delete permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex-shrink-0 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Syllabi</h1>
          <p className="text-sm text-gray-500 mt-1">
            {filteredSyllabi.length}{searchQuery ? ` of ${syllabi.length}` : ""} syllab{syllabi.length === 1 ? "us" : "i"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {globalTypeUploadRes && (
            <span className="text-xs text-green-400">
              Types: +{globalTypeUploadRes.inserted} added, {globalTypeUploadRes.skipped} skipped
            </span>
          )}
          <input ref={globalTypeUploadRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleGlobalTypesBulkUpload} />
          <button onClick={() => { setGlobalTypeUploadRes(null); globalTypeUploadRef.current?.click(); }} disabled={uploadingGlobalTypes}
            className="text-xs px-2.5 py-1.5 bg-gray-900 hover:bg-gray-800 disabled:opacity-50 border border-gray-700 text-gray-400 hover:text-gray-200 rounded-md transition-colors">
            {uploadingGlobalTypes ? "Uploading..." : "Upload Question Types"}
          </button>
          {syllabusUploadResult && (
            <span className="text-xs text-green-400">
              +{syllabusUploadResult.inserted} added, {syllabusUploadResult.skipped} already existed
              {syllabusUploadResult.skippedRows > 0 && <span className="text-yellow-500 ml-1">({syllabusUploadResult.skippedRows} rows skipped)</span>}
              {syllabusUploadResult.errors?.length > 0 && <span className="text-red-400 ml-1">— {syllabusUploadResult.errors[0]}</span>}
            </span>
          )}
          <input ref={syllabiInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleSyllabiUpload} />
          <button onClick={() => setShowExcelFormat((p) => !p)}
            className="text-xs px-2.5 py-1.5 bg-gray-900 hover:bg-gray-800 border border-gray-700 text-gray-400 hover:text-gray-200 rounded-md transition-colors">
            {showExcelFormat ? "Hide format" : "Column format"}
          </button>
          <button onClick={() => { setSyllabusUploadResult(null); syllabiInputRef.current?.click(); }} disabled={uploadingSyllabi}
            className="text-sm px-4 py-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 border border-gray-700 text-gray-200 rounded-lg transition-colors">
            {uploadingSyllabi ? "Uploading..." : "Upload Excel"}
          </button>
          <button onClick={() => { setShowAddForm((p) => !p); setError(null); }}
            className="text-sm px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors">
            {showAddForm ? "Cancel" : "+ Add Syllabus"}
          </button>
        </div>
      </div>

      {/* Excel column format reference */}
      {showExcelFormat && (
        <div className="flex-shrink-0 bg-gray-900 border border-gray-800 rounded-lg p-4">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">Excel Column Format — exact case-sensitive column titles</p>
          <div className="grid grid-cols-3 gap-6 text-xs">
            <div>
              <p className="text-gray-300 font-medium mb-2">School</p>
              <p className="text-gray-400 mb-1">Required:</p>
              <p className="font-mono text-gray-200 leading-relaxed">institution<br/>country<br/>board<br/>grade<br/>subject</p>
              <p className="text-gray-400 mt-2 mb-1">Optional:</p>
              <p className="font-mono text-gray-500 leading-relaxed">state<br/>medium<br/>title<br/>meta_title<br/>meta_description</p>
            </div>
            <div>
              <p className="text-gray-300 font-medium mb-2">College (UG / PG)</p>
              <p className="text-gray-400 mb-1">Required:</p>
              <p className="font-mono text-gray-200 leading-relaxed">institution<br/>country<br/>affiliated_university<br/>program<br/>semester<br/>subject</p>
              <p className="text-gray-400 mt-2 mb-1">Optional:</p>
              <p className="font-mono text-gray-500 leading-relaxed">specialization<br/>medium<br/>title<br/>meta_title<br/>meta_description</p>
            </div>
            <div>
              <p className="text-gray-300 font-medium mb-2">Competitive Exam</p>
              <p className="text-gray-400 mb-1">Required:</p>
              <p className="font-mono text-gray-200 leading-relaxed">institution<br/>country<br/>competitive_exam<br/>subject</p>
              <p className="text-gray-400 mt-2 mb-1">Optional:</p>
              <p className="font-mono text-gray-500 leading-relaxed">medium<br/>title<br/>meta_title<br/>meta_description</p>
            </div>
          </div>
          <p className="text-xs text-gray-600 mt-3 border-t border-gray-800 pt-2">
            Content tree upload (in the detail panel) uses separate columns: <span className="font-mono">syllabus_id | unit | chapter | subtopic</span>
          </p>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between px-4 py-3 bg-red-950 border border-red-800 text-red-400 text-sm rounded-lg flex-shrink-0">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-400 ml-4">✕</button>
        </div>
      )}

      {/* Add Syllabus Form */}
      {showAddForm && (
        <form onSubmit={submitAddSyllabus} className="flex-shrink-0 bg-gray-900 border border-gray-800 rounded-lg p-4 space-y-3">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">New Syllabus</p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Institution Type *</label>
              <select value={formInstId} onChange={(e) => setFormInstId(e.target.value)} className={`${selectCls} w-full`} required>
                <option value="">Select institution type</option>
                {institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Country *</label>
              <select value={formCountry} onChange={(e) => setFormCountry(e.target.value)} className={`${selectCls} w-full`} required>
                <option value="">Select country</option>
                {countries.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Subject *</label>
              <select value={formSubject} onChange={(e) => setFormSubject(e.target.value)} className={`${selectCls} w-full`} required>
                <option value="">Select subject</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>

            {/* School fields */}
            {isSchool && (
              <>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Board *</label>
                  <select value={formBoard} onChange={(e) => setFormBoard(e.target.value)} className={`${selectCls} w-full`}>
                    <option value="">Select board</option>
                    {boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">State (if State Board)</label>
                  <select value={formState} onChange={(e) => setFormState(e.target.value)} className={`${selectCls} w-full`}>
                    <option value="">Select state</option>
                    {formStates.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Grade *</label>
                  <select value={formGrade} onChange={(e) => setFormGrade(e.target.value)} className={`${selectCls} w-full`}>
                    <option value="">Select grade</option>
                    {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </div>
              </>
            )}

            {/* UG/PG fields */}
            {isUGPG && (
              <>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">University *</label>
                  <select value={formUni} onChange={(e) => setFormUni(e.target.value)} className={`${selectCls} w-full`}>
                    <option value="">Select university</option>
                    {universities.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Program *</label>
                  <select value={formProgram} onChange={(e) => setFormProgram(e.target.value)} className={`${selectCls} w-full`}>
                    <option value="">Select program</option>
                    {programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Specialization</label>
                  <select value={formSpec} onChange={(e) => setFormSpec(e.target.value)} className={`${selectCls} w-full`}>
                    <option value="">None</option>
                    {formSpecs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Semester *</label>
                  <select value={formSem} onChange={(e) => setFormSem(e.target.value)} className={`${selectCls} w-full`}>
                    <option value="">Select semester</option>
                    {semesters.map((s) => <option key={s.id} value={s.id}>Semester {s.number}</option>)}
                  </select>
                </div>
              </>
            )}

            {/* Competitive exam fields */}
            {isCompExam && (
              <div>
                <label className="block text-xs text-gray-500 mb-1">Competitive Exam *</label>
                <select value={formExam} onChange={(e) => setFormExam(e.target.value)} className={`${selectCls} w-full`}>
                  <option value="">Select exam</option>
                  {compExams.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
              </div>
            )}

            {/* Medium of instruction */}
            <div>
              <label className="block text-xs text-gray-500 mb-1">Medium of Instruction</label>
              <select value={formMedium} onChange={(e) => setFormMedium(e.target.value)} className={`${selectCls} w-full`}>
                <option value="">None (medium-neutral)</option>
                {languages.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => { setShowAddForm(false); resetForm(); }}
              className="text-xs px-3 py-1.5 text-gray-500 hover:text-gray-300 transition-colors">Cancel</button>
            <button type="submit" disabled={submitting || !formInstId || !formCountry || !formSubject}
              className="text-xs px-4 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors">
              {submitting ? "Creating..." : "Create Syllabus"}
            </button>
          </div>
        </form>
      )}

      {/* Main split layout */}
      <div className="flex gap-4 flex-1 min-h-0">

        {/* Left: Syllabi list */}
        <div className="flex flex-col bg-gray-900 border border-gray-800 rounded-lg overflow-hidden w-80 flex-shrink-0">
          <div className="px-3 py-2.5 border-b border-gray-800 flex-shrink-0 space-y-2">
            <select value={filterInstId} onChange={(e) => setFilterInstId(e.target.value)} className={`${selectCls} w-full`}>
              <option value="">All institution types</option>
              {institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
            <input
              type="text"
              placeholder="Search by subject, slug, or title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`${inputCls} w-full`}
            />
          </div>
          <ul className="flex-1 overflow-y-auto divide-y divide-gray-800">
            {loading ? (
              <li className="flex items-center justify-center h-20 text-xs text-gray-600">Loading...</li>
            ) : filteredSyllabi.length === 0 ? (
              <li className="flex items-center justify-center h-20 text-xs text-gray-600">No syllabi yet.</li>
            ) : filteredSyllabi.map((s) => (
              <SyllabusRow key={s.id} s={s}
                isSelected={selectedSyl?.id === s.id}
                togglingId={togglingId}
                onSelect={() => { setSelectedSyl(s); setEditingId(null); setContentResult(null); }}
                onToggle={toggleSyllabus}
                onDelete={(id, title) => setDeleteConfirm({ id, title })}
                deletingId={deletingId}
              />
            ))}
          </ul>
        </div>

        {/* Right: Detail panel */}
        {selectedSyl ? (
          <div className="flex flex-col flex-1 min-w-0 bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
            {/* Header */}
            <div className="px-4 py-3 border-b border-gray-800 flex-shrink-0">
              <div className="flex items-center gap-2 mb-0.5">
                <StatusDot active={selectedSyl.is_active} />
                <span className="text-xs font-mono text-gray-500">{selectedSyl.container_slug}</span>
              </div>
              <p className="text-sm font-medium text-gray-200">{selectedSyl.title}</p>
              <p className="text-xs text-gray-500 mt-0.5">
                {selectedSyl.institution.name} · {selectedSyl.country.name} · {selectedSyl.subject.name}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <button
                  onClick={() => toggleExamTracks(selectedSyl.id, selectedSyl.has_exam_tracks)}
                  className={`flex items-center gap-1.5 text-xs px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                    selectedSyl.has_exam_tracks
                      ? "border-violet-600 bg-violet-950/40 text-violet-300"
                      : "border-gray-700 bg-gray-800/40 text-gray-500 hover:border-gray-600"
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${selectedSyl.has_exam_tracks ? "bg-violet-400" : "bg-gray-600"}`} />
                  Exam Tracks {selectedSyl.has_exam_tracks ? "ON" : "OFF"}
                </button>
                <button
                  onClick={() => toggleCbQuestions(selectedSyl.id, selectedSyl.has_cb_questions)}
                  className={`flex items-center gap-1.5 text-xs px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                    selectedSyl.has_cb_questions
                      ? "border-emerald-600 bg-emerald-950/40 text-emerald-300"
                      : "border-gray-700 bg-gray-800/40 text-gray-500 hover:border-gray-600"
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${selectedSyl.has_cb_questions ? "bg-emerald-400" : "bg-gray-600"}`} />
                  CBQ {selectedSyl.has_cb_questions ? "ON" : "OFF"}
                </button>
                {selectedSyl.has_exam_tracks && (
                  <span className="text-xs text-gray-500">Basic / Standard filter visible to students</span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-2">
                <label className="text-xs text-gray-500 whitespace-nowrap">Supermemory Key</label>
                <div className="flex-1 flex items-center gap-1 bg-gray-800 border border-gray-700 rounded px-2 py-1">
                  <input
                    type={smKeyVisible ? "text" : "password"}
                    value={smKey}
                    onChange={(e) => { setSmKey(e.target.value); setSmKeySaved(false); setSmKeyConfirm(false); }}
                    placeholder={selectedSyl.supermemory_api_key ? "••••••••" : "Not set"}
                    className="flex-1 bg-transparent text-xs text-gray-200 placeholder-gray-600 focus:outline-none font-mono min-w-0"
                  />
                  <button
                    type="button"
                    onClick={() => setSmKeyVisible((v) => !v)}
                    className="text-gray-500 hover:text-gray-300 transition-colors text-xs px-1 flex-shrink-0"
                    title={smKeyVisible ? "Hide" : "Show"}
                  >
                    {smKeyVisible ? "Hide" : "Show"}
                  </button>
                </div>
                {smKeyConfirm ? (
                  <span className="flex items-center gap-1">
                    <span className="text-xs text-amber-400 whitespace-nowrap">Overwrite key?</span>
                    <button onClick={saveSupermemoryKey} disabled={savingSmKey}
                      className="text-xs px-2 py-1 bg-amber-700 hover:bg-amber-600 disabled:opacity-50 text-white rounded transition-colors">
                      {savingSmKey ? "..." : "Yes"}
                    </button>
                    <button onClick={() => setSmKeyConfirm(false)} disabled={savingSmKey}
                      className="text-xs px-2 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors">
                      No
                    </button>
                  </span>
                ) : (
                  <button
                    onClick={() => setSmKeyConfirm(true)}
                    disabled={smKeySaved}
                    className="text-xs px-3 py-1 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 border border-gray-700 text-gray-300 rounded transition-colors whitespace-nowrap"
                  >
                    {smKeySaved ? "Saved ✓" : "Save"}
                  </button>
                )}
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-800 flex-shrink-0">
              {(["content", "marks", "prompt", "types", "seo"] as RightTab[]).map((t) => (
                <button key={t} onClick={() => setRightTab(t)}
                  className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors capitalize ${
                    rightTab === t ? "border-blue-500 text-blue-400" : "border-transparent text-gray-500 hover:text-gray-300"
                  }`}>
                  {t === "content" ? "Content Tree" : t === "marks" ? "Allowed Marks" : t === "prompt" ? "Prompt" : t === "types" ? "Question Types" : "SEO"}
                </button>
              ))}
            </div>

            {/* Content Tree tab */}
            {rightTab === "content" && (
              <div className="flex flex-col flex-1 min-h-0 overflow-y-auto p-4 gap-3">
                {/* Counts summary */}
                {contentCounts && (
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="text-xs px-2 py-0.5 rounded bg-gray-800 border border-gray-700 text-gray-300">
                      <span className="text-white font-semibold">{contentCounts.units}</span> unit{contentCounts.units !== 1 ? "s" : ""}
                    </span>
                    <span className="text-gray-600">·</span>
                    <span className="text-xs px-2 py-0.5 rounded bg-gray-800 border border-gray-700 text-gray-300">
                      <span className="text-white font-semibold">{contentCounts.chapters}</span> chapter{contentCounts.chapters !== 1 ? "s" : ""}
                    </span>
                    <span className="text-gray-600">·</span>
                    <span className="text-xs px-2 py-0.5 rounded bg-gray-800 border border-gray-700 text-gray-300">
                      <span className="text-white font-semibold">{contentCounts.subtopics}</span> subtopic{contentCounts.subtopics !== 1 ? "s" : ""}
                    </span>
                  </div>
                )}
                {/* Bulk upload */}
                <div className="flex items-center justify-between flex-shrink-0">
                  <p className="text-xs text-gray-500">
                    Excel columns: <span className="font-mono text-gray-400">syllabus_id | unit | chapter | subtopic</span>
                  </p>
                  <div className="flex items-center gap-2">
                    {contentResult && (
                      <span className="text-xs text-green-400">
                        +{contentResult.units?.inserted ?? 0} units, +{contentResult.chapters?.inserted ?? 0} chapters, +{contentResult.subtopics?.inserted ?? 0} subtopics
                      </span>
                    )}
                    <input ref={bulkInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleContentUpload} />
                    <button onClick={() => { setContentResult(null); bulkInputRef.current?.click(); }} disabled={uploadingContent}
                      className="text-xs px-3 py-1.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 border border-gray-700 text-gray-200 rounded-md transition-colors">
                      {uploadingContent ? "Uploading..." : "Bulk Upload"}
                    </button>
                    {units.length > 0 && (
                      confirmDeleteAll ? (
                        <span className="flex items-center gap-1">
                          <span className="text-xs text-red-400">Delete all {units.length} units?</span>
                          <button onClick={handleDeleteAllUnits} disabled={deletingAll}
                            className="text-xs px-2 py-1 bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white rounded-md transition-colors">
                            {deletingAll ? "..." : "Yes"}
                          </button>
                          <button onClick={() => setConfirmDeleteAll(false)} disabled={deletingAll}
                            className="text-xs px-2 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-md transition-colors">
                            No
                          </button>
                        </span>
                      ) : (
                        <button onClick={() => setConfirmDeleteAll(true)}
                          className="text-xs px-3 py-1.5 bg-gray-800 hover:bg-red-900 border border-gray-700 hover:border-red-700 text-gray-400 hover:text-red-400 rounded-md transition-colors">
                          Delete All Units
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Units list */}
                {loadingUnits ? (
                  <p className="text-xs text-gray-600">Loading units...</p>
                ) : units.length === 0 ? (
                  <p className="text-xs text-gray-600">No units yet. Add one below or bulk upload.</p>
                ) : (
                  <div className="space-y-2">
                    {units.map((u) => (
                      <UnitTree key={`${u.id}-${u.is_active}`} unit={u}
                        editingId={editingId} editValue={editValue} savingEdit={savingEdit}
                        onEditStart={(k, n) => { setEditingId(k); setEditValue(n); }}
                        onEditChange={setEditValue}
                        onEditSave={onEditSave}
                        onEditCancel={() => setEditingId(null)}
                        onToggle={toggleUnit}
                        toggling={togglingUnitId === u.id}
                        onDelete={handleDeleteUnit}
                      />
                    ))}
                  </div>
                )}

                {/* Add unit */}
                <form onSubmit={addUnit} className="flex gap-2 flex-shrink-0">
                  <input value={newUnit} onChange={(e) => setNewUnit(e.target.value)} placeholder="New unit name" className={`${inputCls} flex-1`} />
                  <button type="submit" disabled={addingUnit || !newUnit.trim()}
                    className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">
                    {addingUnit ? "..." : "Add Unit"}
                  </button>
                </form>
              </div>
            )}

            {/* Prompt tab */}
            {rightTab === "prompt" && (
              <div className="flex flex-col flex-1 min-h-0 overflow-y-auto p-4 gap-6">

                {/* Syllabus Prompt */}
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Prompt Guidelines</p>
                  <p className="text-xs text-gray-600">Rules and guidelines Claude uses when generating questions for this syllabus.</p>
                  {loadingPrompt ? (
                    <p className="text-xs text-gray-600">Loading...</p>
                  ) : (
                    <>
                      <textarea
                        value={promptRules}
                        onChange={(e) => setPromptRules(e.target.value)}
                        placeholder="e.g. Always include at least one formula. Avoid yes/no questions. Questions should test conceptual understanding..."
                        rows={8}
                        className="bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-sm text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none font-mono"
                      />
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-600">{syllabusPrompt ? `Last saved — ID ${syllabusPrompt.id}` : "Not yet saved"}</span>
                        <button onClick={savePrompt} disabled={savingPrompt || !promptRules.trim()}
                          className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors">
                          {savingPrompt ? "Saving..." : syllabusPrompt ? "Update" : "Save"}
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* Syllabus Config KV pairs */}
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Config Key-Value Pairs</p>
                  <p className="text-xs text-gray-600">Additional context injected into the prompt (e.g. target_audience, topic_area, language).</p>
                  {loadingConfig ? (
                    <p className="text-xs text-gray-600">Loading...</p>
                  ) : syllabusConfig.length === 0 ? (
                    <p className="text-xs text-gray-600">No config entries yet.</p>
                  ) : (
                    <ul className="space-y-1">
                      {syllabusConfig.map((c) => (
                        <li key={c.id} className="flex items-center gap-3 px-3 py-2 bg-gray-800/40 rounded-md">
                          <span className="text-xs font-mono text-blue-400 w-36 flex-shrink-0 truncate">{c.key}</span>
                          <span className="text-xs text-gray-300 flex-1 truncate">{c.value}</span>
                          <button onClick={() => deleteConfig(c.id)}
                            className="text-xs px-1.5 py-0.5 rounded border border-red-800 text-red-400 hover:bg-red-950 transition-colors flex-shrink-0">
                            ✕
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <form onSubmit={addConfig} className="flex gap-2 mt-1">
                    <input value={newCfgKey} onChange={(e) => setNewCfgKey(e.target.value)}
                      placeholder="key (e.g. target_audience)"
                      className="bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500 w-40 flex-shrink-0" />
                    <input value={newCfgValue} onChange={(e) => setNewCfgValue(e.target.value)}
                      placeholder="value"
                      className="bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500 flex-1" />
                    <button type="submit" disabled={addingConfig || !newCfgKey.trim() || !newCfgValue.trim()}
                      className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">
                      {addingConfig ? "..." : "Add"}
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* Allowed Marks tab */}
            {rightTab === "marks" && (
              <div className="flex flex-col flex-1 min-h-0 overflow-y-auto p-4 gap-3">
                {loadingMarks ? (
                  <p className="text-xs text-gray-600">Loading...</p>
                ) : allowedMarks.length === 0 ? (
                  <p className="text-xs text-gray-600">No allowed marks yet.</p>
                ) : (
                  <ul className="space-y-1">
                    {allowedMarks.map((m) => (
                      <li key={m.id} className="flex items-center gap-3 px-3 py-2 bg-gray-800/30 rounded-md">
                        <StatusDot active={m.is_active} />
                        <span className="text-xs text-gray-600 font-mono w-5 text-right">{m.id}</span>
                        <span className="text-sm text-gray-200 flex-1">{m.mark.value} marks</span>
                        <button onClick={() => toggleAllowedMark(m.id, m.is_active)}
                          className={`text-xs px-2 py-0.5 rounded border transition-colors ${
                            m.is_active ? "border-red-800 text-red-400 hover:bg-red-950" : "border-green-800 text-green-400 hover:bg-green-950"
                          }`}>
                          {m.is_active ? "Off" : "On"}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {(() => {
                  const available = masterMarks.filter((m) => m.is_active && !allowedMarks.some((am) => am.mark_id === m.id));
                  if (available.length === 0) return null;
                  return (
                    <form onSubmit={addAllowedMarks} className="flex flex-col gap-2 flex-shrink-0 pt-1 border-t border-gray-800">
                      <p className="text-xs text-gray-500">Add marks:</p>
                      <div className="flex flex-wrap gap-2">
                        {available.map((m) => {
                          const checked = selectedMarkIds.has(m.id);
                          return (
                            <label key={m.id}
                              className={`flex items-center gap-1.5 px-2.5 py-1 rounded border cursor-pointer transition-colors text-xs select-none ${
                                checked ? "border-blue-600 bg-blue-950/40 text-blue-300" : "border-gray-700 bg-gray-800/40 text-gray-400 hover:border-gray-600"
                              }`}>
                              <input type="checkbox" checked={checked} className="hidden"
                                onChange={() => setSelectedMarkIds((prev) => {
                                  const next = new Set(prev);
                                  next.has(m.id) ? next.delete(m.id) : next.add(m.id);
                                  return next;
                                })} />
                              {m.value}m
                            </label>
                          );
                        })}
                      </div>
                      <button type="submit" disabled={addingAllowed || selectedMarkIds.size === 0}
                        className="self-start text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors">
                        {addingAllowed ? "Adding..." : `Add ${selectedMarkIds.size > 0 ? selectedMarkIds.size : ""} Mark${selectedMarkIds.size !== 1 ? "s" : ""}`}
                      </button>
                    </form>
                  );
                })()}
              </div>
            )}
            {/* Question Types tab */}
            {rightTab === "types" && (
              <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 flex-shrink-0">
                  <p className="text-xs text-gray-500">{qTypes.length} type{qTypes.length !== 1 ? "s" : ""}</p>
                  <div className="flex items-center gap-2">
                    {typeUploadRes && (
                      <span className="text-xs text-green-400">+{typeUploadRes.inserted} added, {typeUploadRes.skipped} already existed</span>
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
                      <label className="block text-xs text-gray-500 mb-1">Type name</label>
                      <input value={newTypeName} onChange={(e) => setNewTypeName(e.target.value)} placeholder="e.g. Numerical" className={`${inputCls} w-44`} required />
                    </div>
                    <button type="submit" disabled={addingType || !newTypeName.trim()}
                      className="text-xs px-4 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors">
                      {addingType ? "Adding..." : "Add"}
                    </button>
                  </form>
                )}

                <div className="flex-1 overflow-y-auto">
                  {loadingTypes ? <p className="text-xs text-gray-600 p-4">Loading...</p> : qTypes.length === 0 ? (
                    <p className="text-xs text-gray-600 p-4">No question types yet. Add one above or upload an Excel file with a <span className="font-mono">name</span> column.</p>
                  ) : (
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-800 bg-gray-800/30">
                          <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">ID</th>
                          <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Type Name</th>
                          <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Status</th>
                          <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {qTypes.map((t) =>
                          editingTypeId === t.id ? (
                            <tr key={t.id} className="border-b border-gray-800">
                              <td className="px-4 py-3 text-xs text-gray-500 font-mono">{t.id}</td>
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
                            <tr key={t.id} className="border-b border-gray-800 hover:bg-gray-800/30 transition-colors">
                              <td className="px-4 py-3 text-xs text-gray-500 font-mono">{t.id}</td>
                              <td className="px-4 py-3 text-xs text-gray-200">{t.name}</td>
                              <td className="px-4 py-3"><span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${t.is_active ? "bg-green-500" : "bg-gray-600"}`} /></td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <button onClick={() => { setEditingTypeId(t.id); setEditTypeVal(t.name); }}
                                    className="text-xs px-2 py-0.5 text-gray-500 hover:text-gray-300 border border-transparent hover:border-gray-700 rounded transition-colors">
                                    Edit
                                  </button>
                                  <button onClick={() => toggleType(t.id, t.is_active)} disabled={togglingTypeId === t.id}
                                    className={`text-xs px-1.5 py-0.5 rounded border transition-colors disabled:opacity-40 ${
                                      t.is_active ? "border-red-800 text-red-400 hover:bg-red-950" : "border-green-800 text-green-400 hover:bg-green-950"
                                    }`}>
                                    {togglingTypeId === t.id ? "..." : t.is_active ? "Off" : "On"}
                                  </button>
                                  <button onClick={() => deleteType(t.id, t.name)} disabled={deletingTypeId === t.id}
                                    className="text-xs px-1.5 py-0.5 rounded border border-red-900 text-red-500 hover:bg-red-950 transition-colors disabled:opacity-40">
                                    {deletingTypeId === t.id ? "..." : "Del"}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        )}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}
            {/* SEO tab */}
            {rightTab === "seo" && (
              <div className="flex flex-col flex-1 min-h-0 overflow-y-auto p-4 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Page Title</label>
                  <input
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder="e.g. CBSE Class 12 Physics Questions & Study Material"
                    className="bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-sm text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Meta Title</label>
                  <input
                    value={seoMetaTitle}
                    onChange={(e) => setSeoMetaTitle(e.target.value)}
                    placeholder="e.g. CBSE Class 12 Physics Questions | OpenSchools"
                    className="bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-sm text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <span className={`text-xs ${seoMetaTitle.length > 65 ? "text-amber-400" : "text-gray-600"}`}>{seoMetaTitle.length} / 65 chars</span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Meta Description</label>
                  <textarea
                    value={seoMetaDesc}
                    onChange={(e) => setSeoMetaDesc(e.target.value)}
                    placeholder="140–160 chars describing the page for search engines"
                    rows={3}
                    className="bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-sm text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
                  />
                  <span className={`text-xs ${seoMetaDesc.length > 160 ? "text-amber-400" : "text-gray-600"}`}>{seoMetaDesc.length} / 160 chars</span>
                </div>
                <div className="flex flex-col gap-1.5 flex-1">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Page Content (Markdown)</label>
                  <textarea
                    value={seoContent}
                    onChange={(e) => setSeoContent(e.target.value)}
                    placeholder="Full page markdown content (800–1500 words)..."
                    rows={20}
                    className="bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-sm text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-y font-mono"
                  />
                  <span className="text-xs text-gray-600">{seoContent.length} chars</span>
                </div>
                <div className="flex justify-end flex-shrink-0">
                  <button
                    onClick={saveSeoContent}
                    disabled={savingSeo}
                    className="text-xs px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors"
                  >
                    {savingSeo ? "Saving..." : seoSaved ? "Saved ✓" : "Save SEO"}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col flex-1 items-center justify-center bg-gray-900 border border-gray-800 rounded-lg text-gray-600">
            <p className="text-sm">Select a syllabus to view its content</p>
          </div>
        )}
      </div>
    </div>
  );
}
