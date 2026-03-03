"use client";

import { useState, useEffect, useRef } from "react";

interface Exam  { id: number; name: string; is_active: boolean; }
interface Level { id: number; name: string; is_active: boolean; competitive_exam: { id: number; name: string }; }
interface Paper { id: number; name: string; is_active: boolean; competitive_exam: { id: number; name: string }; exam_level: { id: number; name: string } | null; }

const API      = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const inputCls = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500";
const selectCls = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 focus:outline-none focus:ring-1 focus:ring-blue-500";

// ─── Shared helpers ───────────────────────────────────────────────────────────
function StatusDot({ active }: { active: boolean }) {
  return <span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${active ? "bg-green-500" : "bg-gray-600"}`} />;
}

// ─── ExamRow ──────────────────────────────────────────────────────────────────
interface ExamRowProps {
  id: number; name: string; isActive: boolean;
  editingId: string | null; editValue: string; savingEdit: boolean; togglingId: string | null;
  onEditStart: (key: string, name: string) => void;
  onEditChange: (v: string) => void;
  onEditSave: (id: number) => void;
  onEditCancel: () => void;
  onToggle: (id: number, current: boolean) => void;
}

function ExamRow({ id, name, isActive, editingId, editValue, savingEdit, togglingId, onEditStart, onEditChange, onEditSave, onEditCancel, onToggle }: ExamRowProps) {
  const key       = `exam-${id}`;
  const isEditing = editingId === key;
  return (
    <li className="px-3 py-2.5 hover:bg-gray-800/50 transition-colors">
      {isEditing ? (
        <div className="flex items-center gap-1.5">
          <input value={editValue} onChange={(e) => onEditChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") onEditSave(id); if (e.key === "Escape") onEditCancel(); }}
            className={`${inputCls} flex-1 min-w-0`} autoFocus />
          <button onClick={() => onEditSave(id)} disabled={savingEdit || !editValue.trim()}
            className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded transition-colors flex-shrink-0">
            {savingEdit ? "..." : "Save"}
          </button>
          <button onClick={onEditCancel} className="text-xs px-2 py-1 text-gray-500 hover:text-gray-300 transition-colors flex-shrink-0">✕</button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <StatusDot active={isActive} />
          <span className="text-xs text-gray-600 font-mono flex-shrink-0 w-6 text-right">{id}</span>
          <span className="text-sm text-gray-200 flex-1 truncate">{name}</span>
          <div className="flex items-center gap-1 flex-shrink-0">
            <button onClick={() => onEditStart(key, name)}
              className="text-xs px-2 py-1 text-gray-600 hover:text-gray-300 border border-transparent hover:border-gray-700 rounded transition-colors">Edit</button>
            <button onClick={() => onToggle(id, isActive)} disabled={togglingId === key}
              className={`text-xs px-2 py-1 rounded border transition-colors disabled:opacity-40 ${isActive ? "border-red-800 text-red-400 hover:bg-red-950" : "border-green-800 text-green-400 hover:bg-green-950"}`}>
              {togglingId === key ? "..." : isActive ? "Deactivate" : "Activate"}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

// ─── LevelRow ────────────────────────────────────────────────────────────────
interface LevelRowProps {
  id: number; name: string; isActive: boolean; examName: string;
  editingId: string | null; editValue: string; savingEdit: boolean; togglingId: string | null;
  onEditStart: (key: string, name: string) => void;
  onEditChange: (v: string) => void;
  onEditSave: (id: number) => void;
  onEditCancel: () => void;
  onToggle: (id: number, current: boolean) => void;
}

function LevelRow({ id, name, isActive, examName, editingId, editValue, savingEdit, togglingId, onEditStart, onEditChange, onEditSave, onEditCancel, onToggle }: LevelRowProps) {
  const key       = `level-${id}`;
  const isEditing = editingId === key;
  return (
    <li className="px-3 py-2.5 hover:bg-gray-800/50 transition-colors">
      {isEditing ? (
        <div className="flex items-center gap-1.5">
          <input value={editValue} onChange={(e) => onEditChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") onEditSave(id); if (e.key === "Escape") onEditCancel(); }}
            className={`${inputCls} flex-1 min-w-0`} autoFocus />
          <button onClick={() => onEditSave(id)} disabled={savingEdit || !editValue.trim()}
            className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded transition-colors flex-shrink-0">
            {savingEdit ? "..." : "Save"}
          </button>
          <button onClick={onEditCancel} className="text-xs px-2 py-1 text-gray-500 hover:text-gray-300 transition-colors flex-shrink-0">✕</button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <StatusDot active={isActive} />
          <span className="text-xs text-gray-600 font-mono flex-shrink-0 w-6 text-right">{id}</span>
          <span className="text-xs text-gray-500 flex-shrink-0 max-w-[120px] truncate">{examName}</span>
          <span className="text-sm text-gray-200 flex-1 truncate">{name}</span>
          <div className="flex items-center gap-1 flex-shrink-0">
            <button onClick={() => onEditStart(key, name)}
              className="text-xs px-2 py-1 text-gray-600 hover:text-gray-300 border border-transparent hover:border-gray-700 rounded transition-colors">Edit</button>
            <button onClick={() => onToggle(id, isActive)} disabled={togglingId === key}
              className={`text-xs px-2 py-1 rounded border transition-colors disabled:opacity-40 ${isActive ? "border-red-800 text-red-400 hover:bg-red-950" : "border-green-800 text-green-400 hover:bg-green-950"}`}>
              {togglingId === key ? "..." : isActive ? "Deactivate" : "Activate"}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

// ─── PaperRow ────────────────────────────────────────────────────────────────
interface PaperRowProps {
  id: number; name: string; isActive: boolean; examName: string; levelName: string | null;
  editingId: string | null; editValue: string; savingEdit: boolean; togglingId: string | null;
  onEditStart: (key: string, name: string) => void;
  onEditChange: (v: string) => void;
  onEditSave: (id: number) => void;
  onEditCancel: () => void;
  onToggle: (id: number, current: boolean) => void;
}

function PaperRow({ id, name, isActive, examName, levelName, editingId, editValue, savingEdit, togglingId, onEditStart, onEditChange, onEditSave, onEditCancel, onToggle }: PaperRowProps) {
  const key       = `paper-${id}`;
  const isEditing = editingId === key;
  return (
    <li className="px-3 py-2.5 hover:bg-gray-800/50 transition-colors">
      {isEditing ? (
        <div className="flex items-center gap-1.5">
          <input value={editValue} onChange={(e) => onEditChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") onEditSave(id); if (e.key === "Escape") onEditCancel(); }}
            className={`${inputCls} flex-1 min-w-0`} autoFocus />
          <button onClick={() => onEditSave(id)} disabled={savingEdit || !editValue.trim()}
            className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded transition-colors flex-shrink-0">
            {savingEdit ? "..." : "Save"}
          </button>
          <button onClick={onEditCancel} className="text-xs px-2 py-1 text-gray-500 hover:text-gray-300 transition-colors flex-shrink-0">✕</button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <StatusDot active={isActive} />
          <span className="text-xs text-gray-600 font-mono flex-shrink-0 w-6 text-right">{id}</span>
          <span className="text-xs text-gray-500 flex-shrink-0 max-w-[100px] truncate">{examName}</span>
          {levelName && <span className="text-xs text-gray-600 flex-shrink-0 max-w-[90px] truncate">{levelName}</span>}
          <span className="text-sm text-gray-200 flex-1 truncate">{name}</span>
          <div className="flex items-center gap-1 flex-shrink-0">
            <button onClick={() => onEditStart(key, name)}
              className="text-xs px-2 py-1 text-gray-600 hover:text-gray-300 border border-transparent hover:border-gray-700 rounded transition-colors">Edit</button>
            <button onClick={() => onToggle(id, isActive)} disabled={togglingId === key}
              className={`text-xs px-2 py-1 rounded border transition-colors disabled:opacity-40 ${isActive ? "border-red-800 text-red-400 hover:bg-red-950" : "border-green-800 text-green-400 hover:bg-green-950"}`}>
              {togglingId === key ? "..." : isActive ? "Deactivate" : "Activate"}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

// ─── ExamsTab ─────────────────────────────────────────────────────────────────
function ExamsTab() {
  const [exams,        setExams]        = useState<Exam[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState<string | null>(null);
  const [togglingId,   setTogglingId]   = useState<string | null>(null);
  const [editingId,    setEditingId]    = useState<string | null>(null);
  const [editValue,    setEditValue]    = useState("");
  const [savingEdit,   setSavingEdit]   = useState(false);
  const [newExam,      setNewExam]      = useState("");
  const [addingExam,   setAddingExam]   = useState(false);
  const [searchQuery,  setSearchQuery]  = useState("");
  const [uploading,    setUploading]    = useState(false);
  const [uploadResult, setUploadResult] = useState<{ inserted: number; skipped: number; skippedRows: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredExams = exams.filter((x) => x.name.toLowerCase().includes(searchQuery.toLowerCase()));

  useEffect(() => {
    fetch(`${API}/competitive-exams`)
      .then((r) => r.json()).then(setExams)
      .catch(() => setError("Failed to load exams"))
      .finally(() => setLoading(false));
  }, []);

  async function toggle(id: number, current: boolean) {
    setTogglingId(`exam-${id}`); setError(null);
    try {
      const res = await fetch(`${API}/competitive-exams/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !current }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setExams((p) => p.map((x) => x.id === id ? { ...x, is_active: !current } : x));
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setTogglingId(null); }
  }

  async function saveEdit(id: number) {
    const trimmed = editValue.trim(); if (!trimmed) return;
    setSavingEdit(true); setError(null);
    try {
      const res = await fetch(`${API}/competitive-exams/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: trimmed }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setExams((p) => p.map((x) => x.id === id ? { ...x, name: trimmed } : x));
      setEditingId(null);
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setSavingEdit(false); }
  }

  async function addExam(e: React.FormEvent) {
    e.preventDefault(); if (!newExam.trim()) return;
    setAddingExam(true); setError(null);
    try {
      const res = await fetch(`${API}/competitive-exams`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newExam.trim() }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      setExams((p) => [...p, created]); setNewExam("");
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAddingExam(false); }
  }

  async function handleBulkUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true); setError(null); setUploadResult(null);
    try {
      const form = new FormData(); form.append("file", file);
      const res = await fetch(`${API}/competitive-exams/bulk-upload`, { method: "POST", body: form });
      if (!res.ok) { const body = await res.json().catch(() => ({})); throw new Error(body.message ?? `Server error: ${res.status}`); }
      const data = await res.json(); setUploadResult(data.stats);
      fetch(`${API}/competitive-exams`).then((r) => r.json()).then(setExams);
    } catch (e: any) { setError(e.message ?? "Upload failed"); }
    finally { setUploading(false); e.target.value = ""; }
  }

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex-shrink-0 flex items-end justify-between">
        <p className="text-sm text-gray-500">{exams.length} exams · Excel: column <span className="font-mono text-gray-400">Exam</span></p>
        <div className="flex items-center gap-3">
          {uploadResult && <span className="text-xs text-green-400">+{uploadResult.inserted} added, {uploadResult.skipped} existed{uploadResult.skippedRows > 0 && <span className="text-gray-600 ml-1">({uploadResult.skippedRows} skipped)</span>}</span>}
          <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleBulkUpload} />
          <button onClick={() => { setUploadResult(null); fileInputRef.current?.click(); }} disabled={uploading}
            className="text-sm px-4 py-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 border border-gray-700 text-gray-200 rounded-lg transition-colors">
            {uploading ? "Uploading..." : "Upload Excel"}
          </button>
        </div>
      </div>
      {error && <div className="flex items-center justify-between px-4 py-3 bg-red-950 border border-red-800 text-red-400 text-sm rounded-lg flex-shrink-0"><span>{error}</span><button onClick={() => setError(null)} className="text-red-600 hover:text-red-400 ml-4">✕</button></div>}
      <div className="flex flex-col bg-gray-900 border border-gray-800 rounded-lg overflow-hidden flex-1 min-h-0">
        <div className="px-3 py-2 border-b border-gray-800 flex-shrink-0">
          <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search exams..." className={`${inputCls} w-full`} />
        </div>
        <ul className="flex-1 overflow-y-auto divide-y divide-gray-800">
          {loading ? <li className="flex items-center justify-center h-20 text-xs text-gray-600">Loading...</li>
          : filteredExams.length === 0 ? <li className="flex items-center justify-center h-20 text-xs text-gray-600">{exams.length === 0 ? "No exams yet." : "No results."}</li>
          : filteredExams.map((x) => (
            <ExamRow key={x.id} id={x.id} name={x.name} isActive={x.is_active}
              editingId={editingId} editValue={editValue} savingEdit={savingEdit} togglingId={togglingId}
              onEditStart={(key, name) => { setEditingId(key); setEditValue(name); }}
              onEditChange={setEditValue} onEditSave={saveEdit} onEditCancel={() => setEditingId(null)} onToggle={toggle} />
          ))}
        </ul>
        <div className="border-t border-gray-800 p-3 flex-shrink-0">
          <form onSubmit={addExam} className="flex gap-2">
            <input value={newExam} onChange={(e) => setNewExam(e.target.value)} placeholder="Exam name (e.g. JEE Advanced)" className={`${inputCls} w-full`} />
            <button type="submit" disabled={addingExam || !newExam.trim()}
              className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">
              {addingExam ? "..." : "Add"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

// ─── LevelsTab ────────────────────────────────────────────────────────────────
function LevelsTab({ exams }: { exams: Exam[] }) {
  const [levels,       setLevels]       = useState<Level[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState<string | null>(null);
  const [togglingId,   setTogglingId]   = useState<string | null>(null);
  const [editingId,    setEditingId]    = useState<string | null>(null);
  const [editValue,    setEditValue]    = useState("");
  const [savingEdit,   setSavingEdit]   = useState(false);
  const [searchQuery,  setSearchQuery]  = useState("");
  const [newExamId,    setNewExamId]    = useState("");
  const [newName,      setNewName]      = useState("");
  const [adding,       setAdding]       = useState(false);
  const [uploading,    setUploading]    = useState(false);
  const [uploadResult, setUploadResult] = useState<{ inserted: number; skipped: number; skippedRows: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = levels.filter((x) =>
    x.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    x.competitive_exam.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    fetch(`${API}/competitive-exams/levels`)
      .then((r) => r.json()).then(setLevels)
      .catch(() => setError("Failed to load levels"))
      .finally(() => setLoading(false));
  }, []);

  async function toggle(id: number, current: boolean) {
    setTogglingId(`level-${id}`); setError(null);
    try {
      const res = await fetch(`${API}/competitive-exams/levels/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !current }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setLevels((p) => p.map((x) => x.id === id ? { ...x, is_active: !current } : x));
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setTogglingId(null); }
  }

  async function saveEdit(id: number) {
    const trimmed = editValue.trim(); if (!trimmed) return;
    setSavingEdit(true); setError(null);
    try {
      const res = await fetch(`${API}/competitive-exams/levels/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: trimmed }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setLevels((p) => p.map((x) => x.id === id ? { ...x, name: trimmed } : x));
      setEditingId(null);
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setSavingEdit(false); }
  }

  async function addLevel(e: React.FormEvent) {
    e.preventDefault(); if (!newExamId || !newName.trim()) return;
    setAdding(true); setError(null);
    try {
      const res = await fetch(`${API}/competitive-exams/levels`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ competitive_exam_id: Number(newExamId), name: newName.trim() }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      const exam = exams.find((e) => e.id === Number(newExamId));
      setLevels((p) => [...p, { ...created, competitive_exam: { id: Number(newExamId), name: exam?.name ?? "" } }]);
      setNewName("");
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAdding(false); }
  }

  async function handleBulkUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true); setError(null); setUploadResult(null);
    try {
      const form = new FormData(); form.append("file", file);
      const res = await fetch(`${API}/competitive-exams/levels/bulk-upload`, { method: "POST", body: form });
      if (!res.ok) { const body = await res.json().catch(() => ({})); throw new Error(body.message ?? `Server error: ${res.status}`); }
      const data = await res.json(); setUploadResult(data.stats);
      fetch(`${API}/competitive-exams/levels`).then((r) => r.json()).then(setLevels);
    } catch (e: any) { setError(e.message ?? "Upload failed"); }
    finally { setUploading(false); e.target.value = ""; }
  }

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex-shrink-0 flex items-end justify-between">
        <p className="text-sm text-gray-500">{levels.length} levels · Excel: columns <span className="font-mono text-gray-400">Exam, Level</span></p>
        <div className="flex items-center gap-3">
          {uploadResult && <span className="text-xs text-green-400">+{uploadResult.inserted} added, {uploadResult.skipped} existed{uploadResult.skippedRows > 0 && <span className="text-gray-600 ml-1">({uploadResult.skippedRows} skipped)</span>}</span>}
          <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleBulkUpload} />
          <button onClick={() => { setUploadResult(null); fileInputRef.current?.click(); }} disabled={uploading}
            className="text-sm px-4 py-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 border border-gray-700 text-gray-200 rounded-lg transition-colors">
            {uploading ? "Uploading..." : "Upload Excel"}
          </button>
        </div>
      </div>
      {error && <div className="flex items-center justify-between px-4 py-3 bg-red-950 border border-red-800 text-red-400 text-sm rounded-lg flex-shrink-0"><span>{error}</span><button onClick={() => setError(null)} className="text-red-600 hover:text-red-400 ml-4">✕</button></div>}
      <div className="flex flex-col bg-gray-900 border border-gray-800 rounded-lg overflow-hidden flex-1 min-h-0">
        <div className="px-3 py-2 border-b border-gray-800 flex-shrink-0">
          <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search levels..." className={`${inputCls} w-full`} />
        </div>
        <ul className="flex-1 overflow-y-auto divide-y divide-gray-800">
          {loading ? <li className="flex items-center justify-center h-20 text-xs text-gray-600">Loading...</li>
          : filtered.length === 0 ? <li className="flex items-center justify-center h-20 text-xs text-gray-600">{levels.length === 0 ? "No levels yet." : "No results."}</li>
          : filtered.map((x) => (
            <LevelRow key={x.id} id={x.id} name={x.name} isActive={x.is_active} examName={x.competitive_exam.name}
              editingId={editingId} editValue={editValue} savingEdit={savingEdit} togglingId={togglingId}
              onEditStart={(key, name) => { setEditingId(key); setEditValue(name); }}
              onEditChange={setEditValue} onEditSave={saveEdit} onEditCancel={() => setEditingId(null)} onToggle={toggle} />
          ))}
        </ul>
        <div className="border-t border-gray-800 p-3 flex-shrink-0">
          <form onSubmit={addLevel} className="flex gap-2">
            <select value={newExamId} onChange={(e) => setNewExamId(e.target.value)} className={`${selectCls} w-40 flex-shrink-0`}>
              <option value="">Select exam</option>
              {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.name}</option>)}
            </select>
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Level name (e.g. Prelims)" className={`${inputCls} flex-1`} />
            <button type="submit" disabled={adding || !newExamId || !newName.trim()}
              className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">
              {adding ? "..." : "Add"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

// ─── PapersTab ────────────────────────────────────────────────────────────────
function PapersTab({ exams }: { exams: Exam[] }) {
  const [papers,       setPapers]       = useState<Paper[]>([]);
  const [allLevels,    setAllLevels]    = useState<Level[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState<string | null>(null);
  const [togglingId,   setTogglingId]   = useState<string | null>(null);
  const [editingId,    setEditingId]    = useState<string | null>(null);
  const [editValue,    setEditValue]    = useState("");
  const [savingEdit,   setSavingEdit]   = useState(false);
  const [searchQuery,  setSearchQuery]  = useState("");
  const [newExamId,    setNewExamId]    = useState("");
  const [newLevelId,   setNewLevelId]   = useState("");
  const [newName,      setNewName]      = useState("");
  const [adding,       setAdding]       = useState(false);
  const [uploading,    setUploading]    = useState(false);
  const [uploadResult, setUploadResult] = useState<{ inserted: number; skipped: number; skippedRows: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const levelsForExam = newExamId
    ? allLevels.filter((l) => l.competitive_exam.id === Number(newExamId))
    : [];

  const filtered = papers.filter((x) =>
    x.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    x.competitive_exam.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (x.exam_level?.name ?? "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    Promise.all([
      fetch(`${API}/competitive-exams/papers`).then((r) => r.json()),
      fetch(`${API}/competitive-exams/levels`).then((r) => r.json()),
    ]).then(([p, l]) => { setPapers(p); setAllLevels(l); })
      .catch(() => setError("Failed to load papers"))
      .finally(() => setLoading(false));
  }, []);

  async function toggle(id: number, current: boolean) {
    setTogglingId(`paper-${id}`); setError(null);
    try {
      const res = await fetch(`${API}/competitive-exams/papers/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !current }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setPapers((p) => p.map((x) => x.id === id ? { ...x, is_active: !current } : x));
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setTogglingId(null); }
  }

  async function saveEdit(id: number) {
    const trimmed = editValue.trim(); if (!trimmed) return;
    setSavingEdit(true); setError(null);
    try {
      const res = await fetch(`${API}/competitive-exams/papers/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: trimmed }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setPapers((p) => p.map((x) => x.id === id ? { ...x, name: trimmed } : x));
      setEditingId(null);
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setSavingEdit(false); }
  }

  async function addPaper(e: React.FormEvent) {
    e.preventDefault(); if (!newExamId || !newName.trim()) return;
    setAdding(true); setError(null);
    try {
      const body: any = { competitive_exam_id: Number(newExamId), name: newName.trim() };
      if (newLevelId) body.exam_level_id = Number(newLevelId);
      const res = await fetch(`${API}/competitive-exams/papers`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      const exam  = exams.find((ex) => ex.id === Number(newExamId));
      const level = newLevelId ? allLevels.find((l) => l.id === Number(newLevelId)) : undefined;
      setPapers((p) => [...p, { ...created, competitive_exam: { id: Number(newExamId), name: exam?.name ?? "" }, exam_level: level ? { id: level.id, name: level.name } : null }]);
      setNewName("");
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAdding(false); }
  }

  async function handleBulkUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true); setError(null); setUploadResult(null);
    try {
      const form = new FormData(); form.append("file", file);
      const res = await fetch(`${API}/competitive-exams/papers/bulk-upload`, { method: "POST", body: form });
      if (!res.ok) { const body = await res.json().catch(() => ({})); throw new Error(body.message ?? `Server error: ${res.status}`); }
      const data = await res.json(); setUploadResult(data.stats);
      Promise.all([
        fetch(`${API}/competitive-exams/papers`).then((r) => r.json()),
        fetch(`${API}/competitive-exams/levels`).then((r) => r.json()),
      ]).then(([p, l]) => { setPapers(p); setAllLevels(l); });
    } catch (e: any) { setError(e.message ?? "Upload failed"); }
    finally { setUploading(false); e.target.value = ""; }
  }

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex-shrink-0 flex items-end justify-between">
        <p className="text-sm text-gray-500">{papers.length} papers · Excel: columns <span className="font-mono text-gray-400">Exam, Level (optional), Paper</span></p>
        <div className="flex items-center gap-3">
          {uploadResult && <span className="text-xs text-green-400">+{uploadResult.inserted} added, {uploadResult.skipped} existed{uploadResult.skippedRows > 0 && <span className="text-gray-600 ml-1">({uploadResult.skippedRows} skipped)</span>}</span>}
          <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleBulkUpload} />
          <button onClick={() => { setUploadResult(null); fileInputRef.current?.click(); }} disabled={uploading}
            className="text-sm px-4 py-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 border border-gray-700 text-gray-200 rounded-lg transition-colors">
            {uploading ? "Uploading..." : "Upload Excel"}
          </button>
        </div>
      </div>
      {error && <div className="flex items-center justify-between px-4 py-3 bg-red-950 border border-red-800 text-red-400 text-sm rounded-lg flex-shrink-0"><span>{error}</span><button onClick={() => setError(null)} className="text-red-600 hover:text-red-400 ml-4">✕</button></div>}
      <div className="flex flex-col bg-gray-900 border border-gray-800 rounded-lg overflow-hidden flex-1 min-h-0">
        <div className="px-3 py-2 border-b border-gray-800 flex-shrink-0">
          <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search papers..." className={`${inputCls} w-full`} />
        </div>
        <ul className="flex-1 overflow-y-auto divide-y divide-gray-800">
          {loading ? <li className="flex items-center justify-center h-20 text-xs text-gray-600">Loading...</li>
          : filtered.length === 0 ? <li className="flex items-center justify-center h-20 text-xs text-gray-600">{papers.length === 0 ? "No papers yet." : "No results."}</li>
          : filtered.map((x) => (
            <PaperRow key={x.id} id={x.id} name={x.name} isActive={x.is_active} examName={x.competitive_exam.name} levelName={x.exam_level?.name ?? null}
              editingId={editingId} editValue={editValue} savingEdit={savingEdit} togglingId={togglingId}
              onEditStart={(key, name) => { setEditingId(key); setEditValue(name); }}
              onEditChange={setEditValue} onEditSave={saveEdit} onEditCancel={() => setEditingId(null)} onToggle={toggle} />
          ))}
        </ul>
        <div className="border-t border-gray-800 p-3 flex-shrink-0">
          <form onSubmit={addPaper} className="flex gap-2">
            <select value={newExamId} onChange={(e) => { setNewExamId(e.target.value); setNewLevelId(""); }} className={`${selectCls} w-36 flex-shrink-0`}>
              <option value="">Exam</option>
              {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.name}</option>)}
            </select>
            <select value={newLevelId} onChange={(e) => setNewLevelId(e.target.value)} className={`${selectCls} w-36 flex-shrink-0`} disabled={!newExamId || levelsForExam.length === 0}>
              <option value="">Level (optional)</option>
              {levelsForExam.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Paper name (e.g. Paper 1)" className={`${inputCls} flex-1`} />
            <button type="submit" disabled={adding || !newExamId || !newName.trim()}
              className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">
              {adding ? "..." : "Add"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
type Tab = "exams" | "levels" | "papers";

export default function CompetitiveExamsPage() {
  const [tab,   setTab]   = useState<Tab>("exams");
  const [exams, setExams] = useState<Exam[]>([]);

  // Load exams once so LevelsTab and PapersTab can use them for dropdowns
  useEffect(() => {
    fetch(`${API}/competitive-exams`).then((r) => r.json()).then(setExams).catch(() => {});
  }, []);

  const tabCls = (t: Tab) =>
    `px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === t ? "border-blue-500 text-white" : "border-transparent text-gray-500 hover:text-gray-300"}`;

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex-shrink-0">
        <h1 className="text-2xl font-bold text-white">Competitive Exams</h1>
      </div>
      <div className="flex border-b border-gray-800 flex-shrink-0">
        <button className={tabCls("exams")}   onClick={() => setTab("exams")}>Exams</button>
        <button className={tabCls("levels")}  onClick={() => setTab("levels")}>Levels</button>
        <button className={tabCls("papers")}  onClick={() => setTab("papers")}>Papers</button>
      </div>
      <div className="flex-1 min-h-0">
        {tab === "exams"  && <ExamsTab />}
        {tab === "levels" && <LevelsTab exams={exams} />}
        {tab === "papers" && <PapersTab exams={exams} />}
      </div>
    </div>
  );
}
