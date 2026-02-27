"use client";

import { useState, useEffect, useRef } from "react";

interface Subject       { id: number; name: string;  is_active: boolean; }
interface Difficulty    { id: number; level: string; }
interface MasterMark    { id: number; value: number; is_active: boolean; }

const API      = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const inputCls = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500";

type Tab = "subjects" | "difficulty" | "marks";

// ─── StatusDot ────────────────────────────────────────────────────────────────

function StatusDot({ active }: { active: boolean }) {
  return <span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${active ? "bg-green-500" : "bg-gray-600"}`} />;
}

// ─── SubjectRow ───────────────────────────────────────────────────────────────

interface SubjectRowProps {
  item: Subject;
  editingId: string | null; editValue: string; savingEdit: boolean; togglingId: string | null;
  onEditStart: (key: string, name: string) => void;
  onEditChange: (v: string) => void;
  onEditSave: (id: number) => void;
  onEditCancel: () => void;
  onToggle: (id: number, current: boolean) => void;
}

function SubjectRow({ item, editingId, editValue, savingEdit, togglingId, onEditStart, onEditChange, onEditSave, onEditCancel, onToggle }: SubjectRowProps) {
  const key       = `subj-${item.id}`;
  const isEditing = editingId === key;
  return (
    <li className="px-3 py-2.5 hover:bg-gray-800/50 transition-colors">
      {isEditing ? (
        <div className="flex items-center gap-1.5">
          <input value={editValue} onChange={(e) => onEditChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") onEditSave(item.id); if (e.key === "Escape") onEditCancel(); }}
            className={`${inputCls} flex-1 min-w-0`} autoFocus />
          <button onClick={() => onEditSave(item.id)} disabled={savingEdit || !editValue.trim()}
            className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded transition-colors flex-shrink-0">
            {savingEdit ? "..." : "Save"}
          </button>
          <button onClick={onEditCancel} className="text-xs px-2 py-1 text-gray-500 hover:text-gray-300 transition-colors flex-shrink-0">✕</button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <StatusDot active={item.is_active} />
          <span className="text-xs text-gray-600 font-mono flex-shrink-0 w-6 text-right">{item.id}</span>
          <span className="text-sm text-gray-200 flex-1 truncate">{item.name}</span>
          <div className="flex items-center gap-1 flex-shrink-0">
            <button onClick={() => onEditStart(key, item.name)}
              className="text-xs px-2 py-1 text-gray-600 hover:text-gray-300 border border-transparent hover:border-gray-700 rounded transition-colors">
              Edit
            </button>
            <button onClick={() => onToggle(item.id, item.is_active)} disabled={togglingId === key}
              className={`text-xs px-2 py-1 rounded border transition-colors disabled:opacity-40 ${
                item.is_active ? "border-red-800 text-red-400 hover:bg-red-950" : "border-green-800 text-green-400 hover:bg-green-950"
              }`}>
              {togglingId === key ? "..." : item.is_active ? "Deactivate" : "Activate"}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

// ─── DifficultyRow ────────────────────────────────────────────────────────────

interface DifficultyRowProps {
  item: Difficulty;
  editingId: string | null; editValue: string; savingEdit: boolean;
  onEditStart: (key: string, level: string) => void;
  onEditChange: (v: string) => void;
  onEditSave: (id: number) => void;
  onEditCancel: () => void;
}

function DifficultyRow({ item, editingId, editValue, savingEdit, onEditStart, onEditChange, onEditSave, onEditCancel }: DifficultyRowProps) {
  const key       = `diff-${item.id}`;
  const isEditing = editingId === key;
  return (
    <li className="px-3 py-2.5 hover:bg-gray-800/50 transition-colors">
      {isEditing ? (
        <div className="flex items-center gap-1.5">
          <input value={editValue} onChange={(e) => onEditChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") onEditSave(item.id); if (e.key === "Escape") onEditCancel(); }}
            className={`${inputCls} flex-1 min-w-0`} autoFocus />
          <button onClick={() => onEditSave(item.id)} disabled={savingEdit || !editValue.trim()}
            className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded transition-colors flex-shrink-0">
            {savingEdit ? "..." : "Save"}
          </button>
          <button onClick={onEditCancel} className="text-xs px-2 py-1 text-gray-500 hover:text-gray-300 transition-colors flex-shrink-0">✕</button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-600 font-mono flex-shrink-0 w-6 text-right">{item.id}</span>
          <span className="text-sm text-gray-200 flex-1 truncate capitalize">{item.level}</span>
          <button onClick={() => onEditStart(key, item.level)}
            className="text-xs px-2 py-1 text-gray-600 hover:text-gray-300 border border-transparent hover:border-gray-700 rounded transition-colors flex-shrink-0">
            Edit
          </button>
        </div>
      )}
    </li>
  );
}

// ─── MarkRow ──────────────────────────────────────────────────────────────────

interface MarkRowProps {
  item: MasterMark;
  editingId: string | null; editValue: string; savingEdit: boolean; togglingId: string | null;
  onEditStart: (key: string, value: string) => void;
  onEditChange: (v: string) => void;
  onEditSave: (id: number) => void;
  onEditCancel: () => void;
  onToggle: (id: number, current: boolean) => void;
}

function MarkRow({ item, editingId, editValue, savingEdit, togglingId, onEditStart, onEditChange, onEditSave, onEditCancel, onToggle }: MarkRowProps) {
  const key       = `mark-${item.id}`;
  const isEditing = editingId === key;
  return (
    <li className="px-3 py-2.5 hover:bg-gray-800/50 transition-colors">
      {isEditing ? (
        <div className="flex items-center gap-1.5">
          <input type="number" value={editValue} onChange={(e) => onEditChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") onEditSave(item.id); if (e.key === "Escape") onEditCancel(); }}
            className={`${inputCls} flex-1 min-w-0`} autoFocus min={1} />
          <button onClick={() => onEditSave(item.id)} disabled={savingEdit || !editValue.trim()}
            className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded transition-colors flex-shrink-0">
            {savingEdit ? "..." : "Save"}
          </button>
          <button onClick={onEditCancel} className="text-xs px-2 py-1 text-gray-500 hover:text-gray-300 transition-colors flex-shrink-0">✕</button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <StatusDot active={item.is_active} />
          <span className="text-xs text-gray-600 font-mono flex-shrink-0 w-6 text-right">{item.id}</span>
          <span className="text-sm text-gray-200 flex-1">{item.value} marks</span>
          <div className="flex items-center gap-1 flex-shrink-0">
            <button onClick={() => onEditStart(key, String(item.value))}
              className="text-xs px-2 py-1 text-gray-600 hover:text-gray-300 border border-transparent hover:border-gray-700 rounded transition-colors">
              Edit
            </button>
            <button onClick={() => onToggle(item.id, item.is_active)} disabled={togglingId === key}
              className={`text-xs px-2 py-1 rounded border transition-colors disabled:opacity-40 ${
                item.is_active ? "border-red-800 text-red-400 hover:bg-red-950" : "border-green-800 text-green-400 hover:bg-green-950"
              }`}>
              {togglingId === key ? "..." : item.is_active ? "Deactivate" : "Activate"}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AcademicStructurePage() {
  const [tab, setTab] = useState<Tab>("subjects");

  // Subjects
  const [subjects,    setSubjects]    = useState<Subject[]>([]);
  const [loadingSub,  setLoadingSub]  = useState(true);

  // Difficulty Levels
  const [difficulties, setDifficulties] = useState<Difficulty[]>([]);
  const [loadingDiff,  setLoadingDiff]  = useState(true);

  // Master Marks
  const [marks,       setMarks]       = useState<MasterMark[]>([]);
  const [loadingMark, setLoadingMark] = useState(true);

  // Shared edit state
  const [editingId,  setEditingId]  = useState<string | null>(null);
  const [editValue,  setEditValue]  = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Subject search
  const [subjectSearch, setSubjectSearch] = useState("");

  // Add forms
  const [newSubject,    setNewSubject]    = useState("");
  const [addingSubject, setAddingSubject] = useState(false);
  const [newDifficulty, setNewDifficulty] = useState("");
  const [addingDiff,    setAddingDiff]    = useState(false);
  const [newMark,       setNewMark]       = useState("");
  const [addingMark,    setAddingMark]    = useState(false);

  // Upload
  const fileInputRef                    = useRef<HTMLInputElement>(null);
  const [uploading,    setUploading]    = useState(false);
  const [uploadResult, setUploadResult] = useState<{ inserted: number; skipped: number; skippedRows: number } | null>(null);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API}/academic/subjects`)
      .then((r) => r.json()).then(setSubjects).catch(() => setError("Failed to load subjects")).finally(() => setLoadingSub(false));
    fetch(`${API}/academic/difficulty-levels`)
      .then((r) => r.json()).then(setDifficulties).catch(() => {}).finally(() => setLoadingDiff(false));
    fetch(`${API}/academic/master-marks`)
      .then((r) => r.json()).then(setMarks).catch(() => {}).finally(() => setLoadingMark(false));
  }, []);

  // ─── Subject actions ──────────────────────────────────────────────────────
  async function toggleSubject(id: number, current: boolean) {
    const key = `subj-${id}`;
    setTogglingId(key); setError(null);
    try {
      const res = await fetch(`${API}/academic/subjects/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !current }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setSubjects((p) => p.map((x) => x.id === id ? { ...x, is_active: !current } : x));
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setTogglingId(null); }
  }

  async function saveSubjectEdit(id: number) {
    const trimmed = editValue.trim(); if (!trimmed) return;
    setSavingEdit(true); setError(null);
    try {
      const res = await fetch(`${API}/academic/subjects/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: trimmed }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setSubjects((p) => p.map((x) => x.id === id ? { ...x, name: trimmed } : x));
      setEditingId(null);
    } catch (e: any) { setError(e.message ?? "Failed to save"); }
    finally { setSavingEdit(false); }
  }

  async function addSubject(e: React.FormEvent) {
    e.preventDefault(); if (!newSubject.trim()) return;
    setAddingSubject(true); setError(null);
    try {
      const res = await fetch(`${API}/academic/subjects`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newSubject.trim() }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      setSubjects((p) => [...p, created]); setNewSubject("");
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAddingSubject(false); }
  }

  async function handleSubjectUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true); setError(null); setUploadResult(null);
    try {
      const form = new FormData(); form.append("file", file);
      const res = await fetch(`${API}/academic/subjects/bulk-upload`, { method: "POST", body: form });
      if (!res.ok) { const body = await res.json().catch(() => ({})); throw new Error(body.message ?? `Server error: ${res.status}`); }
      const data = await res.json(); setUploadResult(data.stats);
      const refreshed = await fetch(`${API}/academic/subjects`).then((r) => r.json());
      setSubjects(refreshed);
    } catch (e: any) { setError(e.message ?? "Upload failed"); }
    finally { setUploading(false); e.target.value = ""; }
  }

  // ─── Difficulty actions ───────────────────────────────────────────────────
  async function saveDifficultyEdit(id: number) {
    const trimmed = editValue.trim(); if (!trimmed) return;
    setSavingEdit(true); setError(null);
    try {
      const res = await fetch(`${API}/academic/difficulty-levels/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ level: trimmed }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setDifficulties((p) => p.map((x) => x.id === id ? { ...x, level: trimmed } : x));
      setEditingId(null);
    } catch (e: any) { setError(e.message ?? "Failed to save"); }
    finally { setSavingEdit(false); }
  }

  async function addDifficulty(e: React.FormEvent) {
    e.preventDefault(); if (!newDifficulty.trim()) return;
    setAddingDiff(true); setError(null);
    try {
      const res = await fetch(`${API}/academic/difficulty-levels`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ level: newDifficulty.trim() }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      setDifficulties((p) => [...p, created]); setNewDifficulty("");
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAddingDiff(false); }
  }

  // ─── Master Mark actions ──────────────────────────────────────────────────
  async function toggleMark(id: number, current: boolean) {
    const key = `mark-${id}`;
    setTogglingId(key); setError(null);
    try {
      const res = await fetch(`${API}/academic/master-marks/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !current }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setMarks((p) => p.map((x) => x.id === id ? { ...x, is_active: !current } : x));
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setTogglingId(null); }
  }

  async function saveMarkEdit(id: number) {
    const trimmed = editValue.trim(); if (!trimmed) return;
    const value = Number(trimmed); if (isNaN(value) || value < 1) return;
    setSavingEdit(true); setError(null);
    try {
      const res = await fetch(`${API}/academic/master-marks/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ value }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setMarks((p) => p.map((x) => x.id === id ? { ...x, value } : x));
      setEditingId(null);
    } catch (e: any) { setError(e.message ?? "Failed to save"); }
    finally { setSavingEdit(false); }
  }

  async function addMark(e: React.FormEvent) {
    e.preventDefault(); if (!newMark.trim()) return;
    const value = Number(newMark); if (isNaN(value) || value < 1) return;
    setAddingMark(true); setError(null);
    try {
      const res = await fetch(`${API}/academic/master-marks`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ value }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      setMarks((p) => [...p, created]); setNewMark("");
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAddingMark(false); }
  }

  // ─── Edit helpers (shared) ────────────────────────────────────────────────
  function onEditSave(id: number) {
    if (editingId?.startsWith("subj-"))  saveSubjectEdit(id);
    if (editingId?.startsWith("diff-"))  saveDifficultyEdit(id);
    if (editingId?.startsWith("mark-"))  saveMarkEdit(id);
  }

  const TABS: { id: Tab; label: string }[] = [
    { id: "subjects",   label: "Subjects"           },
    { id: "difficulty", label: "Difficulty Levels"  },
    { id: "marks",      label: "Master Marks"       },
  ];

  return (
    <div className="flex flex-col h-full gap-4">

      {/* Header */}
      <div className="flex-shrink-0 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Academic Structure</h1>
          <p className="text-sm text-gray-500 mt-1">Subjects · Difficulty Levels · Master Marks</p>
        </div>
        {tab === "subjects" && (
          <div className="flex items-center gap-3">
            {uploadResult && (
              <span className="text-xs text-green-400">
                +{uploadResult.inserted} added, {uploadResult.skipped} already existed
                {uploadResult.skippedRows > 0 && <span className="text-gray-600 ml-1">({uploadResult.skippedRows} rows skipped)</span>}
              </span>
            )}
            <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleSubjectUpload} />
            <button onClick={() => { setUploadResult(null); fileInputRef.current?.click(); }} disabled={uploading}
              className="text-sm px-4 py-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 border border-gray-700 text-gray-200 rounded-lg transition-colors">
              {uploading ? "Uploading..." : "Upload Excel"}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center justify-between px-4 py-3 bg-red-950 border border-red-800 text-red-400 text-sm rounded-lg flex-shrink-0">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-400 ml-4">✕</button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-gray-800 flex-shrink-0">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => { setTab(t.id); setEditingId(null); setError(null); }}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t.id ? "border-blue-500 text-blue-400" : "border-transparent text-gray-500 hover:text-gray-300"
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Subjects tab ── */}
      {tab === "subjects" && (
        <div className="flex flex-col bg-gray-900 border border-gray-800 rounded-lg overflow-hidden flex-1 min-h-0">
          <div className="px-3 pt-3 pb-2 border-b border-gray-800 flex-shrink-0">
            <input
              value={subjectSearch}
              onChange={(e) => setSubjectSearch(e.target.value)}
              placeholder="Search subjects..."
              className={`${inputCls} w-full`}
            />
          </div>
          <ul className="flex-1 overflow-y-auto divide-y divide-gray-800">
            {loadingSub ? (
              <li className="flex items-center justify-center h-20 text-xs text-gray-600">Loading...</li>
            ) : subjects.length === 0 ? (
              <li className="flex items-center justify-center h-20 text-xs text-gray-600">No subjects yet.</li>
            ) : subjects.filter((x) => x.name.toLowerCase().includes(subjectSearch.toLowerCase())).length === 0 ? (
              <li className="flex items-center justify-center h-20 text-xs text-gray-600">No results for "{subjectSearch}"</li>
            ) : subjects.filter((x) => x.name.toLowerCase().includes(subjectSearch.toLowerCase())).map((x) => (
              <SubjectRow key={x.id} item={x}
                editingId={editingId} editValue={editValue} savingEdit={savingEdit} togglingId={togglingId}
                onEditStart={(k, n) => { setEditingId(k); setEditValue(n); }}
                onEditChange={setEditValue}
                onEditSave={onEditSave}
                onEditCancel={() => setEditingId(null)}
                onToggle={toggleSubject}
              />
            ))}
          </ul>
          <div className="border-t border-gray-800 p-3 flex-shrink-0">
            <form onSubmit={addSubject} className="flex gap-2">
              <input value={newSubject} onChange={(e) => setNewSubject(e.target.value)}
                placeholder="Subject name (e.g. Physics)" className={`${inputCls} w-full`} />
              <button type="submit" disabled={addingSubject || !newSubject.trim()}
                className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">
                {addingSubject ? "..." : "Add"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── Difficulty Levels tab ── */}
      {tab === "difficulty" && (
        <div className="flex flex-col bg-gray-900 border border-gray-800 rounded-lg overflow-hidden flex-1 min-h-0">
          <ul className="flex-1 overflow-y-auto divide-y divide-gray-800">
            {loadingDiff ? (
              <li className="flex items-center justify-center h-20 text-xs text-gray-600">Loading...</li>
            ) : difficulties.length === 0 ? (
              <li className="flex items-center justify-center h-20 text-xs text-gray-600">No difficulty levels yet.</li>
            ) : difficulties.map((x) => (
              <DifficultyRow key={x.id} item={x}
                editingId={editingId} editValue={editValue} savingEdit={savingEdit}
                onEditStart={(k, v) => { setEditingId(k); setEditValue(v); }}
                onEditChange={setEditValue}
                onEditSave={onEditSave}
                onEditCancel={() => setEditingId(null)}
              />
            ))}
          </ul>
          <div className="border-t border-gray-800 p-3 flex-shrink-0">
            <form onSubmit={addDifficulty} className="flex gap-2">
              <input value={newDifficulty} onChange={(e) => setNewDifficulty(e.target.value)}
                placeholder="Level (e.g. Easy, Medium, Hard)" className={`${inputCls} w-full`} />
              <button type="submit" disabled={addingDiff || !newDifficulty.trim()}
                className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">
                {addingDiff ? "..." : "Add"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── Master Marks tab ── */}
      {tab === "marks" && (
        <div className="flex flex-col bg-gray-900 border border-gray-800 rounded-lg overflow-hidden flex-1 min-h-0">
          <ul className="flex-1 overflow-y-auto divide-y divide-gray-800">
            {loadingMark ? (
              <li className="flex items-center justify-center h-20 text-xs text-gray-600">Loading...</li>
            ) : marks.length === 0 ? (
              <li className="flex items-center justify-center h-20 text-xs text-gray-600">No marks yet.</li>
            ) : marks.map((x) => (
              <MarkRow key={x.id} item={x}
                editingId={editingId} editValue={editValue} savingEdit={savingEdit} togglingId={togglingId}
                onEditStart={(k, v) => { setEditingId(k); setEditValue(v); }}
                onEditChange={setEditValue}
                onEditSave={onEditSave}
                onEditCancel={() => setEditingId(null)}
                onToggle={toggleMark}
              />
            ))}
          </ul>
          <div className="border-t border-gray-800 p-3 flex-shrink-0">
            <form onSubmit={addMark} className="flex gap-2">
              <input type="number" value={newMark} onChange={(e) => setNewMark(e.target.value)}
                placeholder="Mark value (e.g. 100)" className={`${inputCls} w-full`} min={1} />
              <button type="submit" disabled={addingMark || !newMark.trim()}
                className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">
                {addingMark ? "..." : "Add"}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
