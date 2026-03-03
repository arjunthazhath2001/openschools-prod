"use client";

import { useState, useEffect, useRef } from "react";

interface Exam { id: number; name: string; is_active: boolean; }

const API      = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const inputCls = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500";

// ─── StatusDot ────────────────────────────────────────────────────────────────

function StatusDot({ active }: { active: boolean }) {
  return <span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${active ? "bg-green-500" : "bg-gray-600"}`} />;
}

// ─── Row ─────────────────────────────────────────────────────────────────────

interface RowProps {
  id: number; name: string; isActive: boolean;
  editingId: string | null; editValue: string; savingEdit: boolean; togglingId: string | null;
  onEditStart: (key: string, name: string) => void;
  onEditChange: (v: string) => void;
  onEditSave: (id: number) => void;
  onEditCancel: () => void;
  onToggle: (id: number, current: boolean) => void;
}

function Row({ id, name, isActive, editingId, editValue, savingEdit, togglingId, onEditStart, onEditChange, onEditSave, onEditCancel, onToggle }: RowProps) {
  const key       = `exam-${id}`;
  const isEditing = editingId === key;

  return (
    <li className="px-3 py-2.5 hover:bg-gray-800/50 transition-colors">
      {isEditing ? (
        <div className="flex items-center gap-1.5">
          <input
            value={editValue}
            onChange={(e) => onEditChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") onEditSave(id); if (e.key === "Escape") onEditCancel(); }}
            className={`${inputCls} flex-1 min-w-0`}
            autoFocus
          />
          <button onClick={() => onEditSave(id)} disabled={savingEdit || !editValue.trim()}
            className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded transition-colors flex-shrink-0">
            {savingEdit ? "..." : "Save"}
          </button>
          <button onClick={onEditCancel}
            className="text-xs px-2 py-1 text-gray-500 hover:text-gray-300 transition-colors flex-shrink-0">✕</button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <StatusDot active={isActive} />
          <span className="text-xs text-gray-600 font-mono flex-shrink-0 w-6 text-right">{id}</span>
          <span className="text-sm text-gray-200 flex-1 truncate">{name}</span>
          <div className="flex items-center gap-1 flex-shrink-0">
            <button onClick={() => onEditStart(key, name)}
              className="text-xs px-2 py-1 text-gray-600 hover:text-gray-300 border border-transparent hover:border-gray-700 rounded transition-colors">
              Edit
            </button>
            <button onClick={() => onToggle(id, isActive)} disabled={togglingId === key}
              className={`text-xs px-2 py-1 rounded border transition-colors disabled:opacity-40 ${
                isActive ? "border-red-800 text-red-400 hover:bg-red-950" : "border-green-800 text-green-400 hover:bg-green-950"
              }`}>
              {togglingId === key ? "..." : isActive ? "Deactivate" : "Activate"}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function CompetitiveExamsPage() {
  const [exams,   setExams]   = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [editingId,  setEditingId]  = useState<string | null>(null);
  const [editValue,  setEditValue]  = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [newExam,    setNewExam]    = useState("");
  const [addingExam, setAddingExam] = useState(false);

  const [searchQuery,  setSearchQuery]  = useState("");

  const fileInputRef                    = useRef<HTMLInputElement>(null);
  const [uploading,    setUploading]    = useState(false);
  const [uploadResult, setUploadResult] = useState<{ inserted: number; skipped: number; skippedRows: number } | null>(null);

  const filteredExams = exams.filter((x) => x.name.toLowerCase().includes(searchQuery.toLowerCase()));

  useEffect(() => {
    fetch(`${API}/competitive-exams`)
      .then((r) => r.json())
      .then(setExams)
      .catch(() => setError("Failed to load exams"))
      .finally(() => setLoading(false));
  }, []);

  async function toggle(id: number, current: boolean) {
    setTogglingId(`exam-${id}`); setError(null);
    try {
      const res = await fetch(`${API}/competitive-exams/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !current }),
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setExams((p) => p.map((x) => x.id === id ? { ...x, is_active: !current } : x));
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setTogglingId(null); }
  }

  async function saveEdit(id: number) {
    const trimmed = editValue.trim();
    if (!trimmed) return;
    setSavingEdit(true); setError(null);
    try {
      const res = await fetch(`${API}/competitive-exams/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setExams((p) => p.map((x) => x.id === id ? { ...x, name: trimmed } : x));
      setEditingId(null);
    } catch (e: any) { setError(e.message ?? "Failed to save"); }
    finally { setSavingEdit(false); }
  }

  async function addExam(e: React.FormEvent) {
    e.preventDefault(); if (!newExam.trim()) return;
    setAddingExam(true); setError(null);
    try {
      const res = await fetch(`${API}/competitive-exams`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newExam.trim() }),
      });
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
        <div>
          <h1 className="text-2xl font-bold text-white">Competitive Exams</h1>
          <p className="text-sm text-gray-500 mt-1">{exams.length} exams · Excel format: single column <span className="font-mono text-gray-400">Exam</span></p>
        </div>
        <div className="flex items-center gap-3">
          {uploadResult && (
            <span className="text-xs text-green-400">
              +{uploadResult.inserted} added, {uploadResult.skipped} already existed
              {uploadResult.skippedRows > 0 && <span className="text-gray-600 ml-1">({uploadResult.skippedRows} rows skipped)</span>}
            </span>
          )}
          <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleBulkUpload} />
          <button onClick={() => { setUploadResult(null); fileInputRef.current?.click(); }} disabled={uploading}
            className="text-sm px-4 py-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 border border-gray-700 text-gray-200 rounded-lg transition-colors">
            {uploading ? "Uploading..." : "Upload Excel"}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between px-4 py-3 bg-red-950 border border-red-800 text-red-400 text-sm rounded-lg flex-shrink-0">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-400 ml-4">✕</button>
        </div>
      )}

      <div className="flex flex-col bg-gray-900 border border-gray-800 rounded-lg overflow-hidden flex-1 min-h-0">
        <div className="px-3 py-2 border-b border-gray-800 flex-shrink-0">
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search exams..."
            className={`${inputCls} w-full`}
          />
        </div>
        <ul className="flex-1 overflow-y-auto divide-y divide-gray-800">
          {loading ? (
            <li className="flex items-center justify-center h-20 text-xs text-gray-600">Loading...</li>
          ) : filteredExams.length === 0 ? (
            <li className="flex items-center justify-center h-20 text-xs text-gray-600">{exams.length === 0 ? "No exams yet." : "No results."}</li>
          ) : filteredExams.map((x) => (
            <Row key={x.id} id={x.id} name={x.name} isActive={x.is_active}
              editingId={editingId} editValue={editValue} savingEdit={savingEdit} togglingId={togglingId}
              onEditStart={(key, name) => { setEditingId(key); setEditValue(name); }}
              onEditChange={setEditValue}
              onEditSave={saveEdit}
              onEditCancel={() => setEditingId(null)}
              onToggle={toggle}
            />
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
