"use client";

import { useState, useEffect, useRef } from "react";

interface University     { id: number; name: string; is_active: boolean; }
interface Program        { id: number; name: string; is_active: boolean; }
interface Specialization { id: number; name: string; program_id: number; is_active: boolean; program: { name: string }; }
interface Semester       { id: number; number: number; is_active: boolean; }

interface BulkStats {
  programs:        { inserted: number; skipped: number };
  specializations: { inserted: number; skipped: number };
  skippedRows:     number;
}

interface UnivBulkStats {
  inserted: number; skipped: number; skippedRows: number;
}

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

const inputCls  = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500";
const selectCls = `${inputCls} cursor-pointer [color-scheme:dark]`;

// ─── StatusDot ────────────────────────────────────────────────────────────────

function StatusDot({ active }: { active: boolean }) {
  return <span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${active ? "bg-green-500" : "bg-gray-600"}`} />;
}

// ─── Row ─────────────────────────────────────────────────────────────────────

type RowType = "university" | "program" | "specialization" | "semester";

interface RowProps {
  type: RowType;
  id: number; name: string; isActive: boolean; sub?: string; isSelected?: boolean;
  editingId: string | null; editValue: string; savingEdit: boolean; togglingId: string | null;
  onEditStart: (key: string, name: string) => void;
  onEditChange: (v: string) => void;
  onEditSave: (type: RowType, id: number) => void;
  onEditCancel: () => void;
  onToggle: (type: RowType, id: number, current: boolean) => void;
  onClick?: () => void;
}

function Row({ type, id, name, isActive, sub, isSelected, editingId, editValue, savingEdit, togglingId, onEditStart, onEditChange, onEditSave, onEditCancel, onToggle, onClick }: RowProps) {
  const key       = `${type}-${id}`;
  const isEditing = editingId === key;

  return (
    <li
      onClick={!isEditing && onClick ? onClick : undefined}
      className={`px-3 py-2.5 transition-colors ${onClick && !isEditing ? "cursor-pointer" : ""} ${isSelected ? "bg-blue-950 border-l-2 border-blue-500" : "hover:bg-gray-800/50"}`}
    >
      {isEditing ? (
        <div className="flex items-center gap-1.5">
          <input
            value={editValue}
            onChange={(e) => onEditChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") onEditSave(type, id); if (e.key === "Escape") onEditCancel(); }}
            className={`${inputCls} flex-1 min-w-0`}
            autoFocus
          />
          <button onClick={() => onEditSave(type, id)} disabled={savingEdit || !editValue.trim()}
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
          <div className="flex-1 min-w-0">
            <span className="text-sm text-gray-200 truncate block">{name}</span>
            {sub && <span className="text-xs text-gray-600 truncate block">{sub}</span>}
          </div>
          <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => onEditStart(key, name)}
              className="text-xs px-2 py-1 text-gray-600 hover:text-gray-300 border border-transparent hover:border-gray-700 rounded transition-colors">
              Edit
            </button>
            <button onClick={() => onToggle(type, id, isActive)} disabled={togglingId === key}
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

// ─── Column ───────────────────────────────────────────────────────────────────

function Column({ title, count, loading, children, footer, searchBar }: {
  title: string; count: number; loading: boolean;
  children: React.ReactNode; footer?: React.ReactNode; searchBar?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-800 flex-shrink-0">
        <h2 className="text-sm font-semibold text-white">{title}</h2>
        <p className="text-xs text-gray-600 mt-0.5">{count} total</p>
      </div>
      {searchBar && <div className="px-3 py-2 border-b border-gray-800 flex-shrink-0">{searchBar}</div>}
      <ul className="flex-1 overflow-y-auto divide-y divide-gray-800">
        {loading ? (
          <li className="flex items-center justify-center h-20 text-xs text-gray-600">Loading...</li>
        ) : count === 0 ? (
          <li className="flex items-center justify-center h-20 text-xs text-gray-600">None yet.</li>
        ) : children}
      </ul>
      {footer && <div className="border-t border-gray-800 p-3 flex-shrink-0">{footer}</div>}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function HigherEducationPage() {
  const [activeTab, setActiveTab] = useState<"lookup" | "programs">("lookup");

  const [universities, setUniversities] = useState<University[]>([]);
  const [semesters,    setSemesters]    = useState<Semester[]>([]);
  const [loadingLookup, setLoadingLookup] = useState(true);

  const [programs,           setPrograms]           = useState<Program[]>([]);
  const [specializations,    setSpecializations]    = useState<Specialization[]>([]);
  const [selectedProgram,    setSelectedProgram]    = useState<Program | null>(null);
  const [loadingPrograms,    setLoadingPrograms]    = useState(true);
  const [loadingSpecs,       setLoadingSpecs]       = useState(false);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [editingId,  setEditingId]  = useState<string | null>(null);
  const [editValue,  setEditValue]  = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [newUniversity,    setNewUniversity]    = useState("");
  const [newSemester,      setNewSemester]      = useState<number | "">("");
  const [addingUniversity, setAddingUniversity] = useState(false);
  const [addingSemester,   setAddingSemester]   = useState(false);

  const [newProgram,         setNewProgram]         = useState("");
  const [newSpec,            setNewSpec]            = useState("");
  const [newSpecProgramId,   setNewSpecProgramId]   = useState<number | "">("");
  const [addingProgram,      setAddingProgram]      = useState(false);
  const [addingSpec,         setAddingSpec]         = useState(false);

  const fileInputRef                          = useRef<HTMLInputElement>(null);
  const [uploading,       setUploading]       = useState(false);
  const [uploadResult,    setUploadResult]    = useState<BulkStats | null>(null);

  const univFileInputRef                          = useRef<HTMLInputElement>(null);
  const [univUploading,    setUnivUploading]      = useState(false);
  const [univUploadResult, setUnivUploadResult]   = useState<UnivBulkStats | null>(null);

  const [univSearch, setUnivSearch] = useState("");

  const [error, setError] = useState<string | null>(null);

  const filteredUniversities = universities.filter((u) => u.name.toLowerCase().includes(univSearch.toLowerCase()));

  // Load lookup tab data
  useEffect(() => {
    if (activeTab !== "lookup") return;
    Promise.all([
      fetch(`${API}/higher-education/universities`).then((r) => r.json()),
      fetch(`${API}/higher-education/semesters`).then((r) => r.json()),
    ])
      .then(([uni, sem]) => { setUniversities(uni); setSemesters(sem); })
      .catch(() => setError("Failed to load data"))
      .finally(() => setLoadingLookup(false));
  }, [activeTab]);

  // Load programs tab data
  useEffect(() => {
    if (activeTab !== "programs") return;
    fetch(`${API}/higher-education/programs`)
      .then((r) => r.json())
      .then(setPrograms)
      .catch(() => setError("Failed to load programs"))
      .finally(() => setLoadingPrograms(false));
  }, [activeTab]);

  // Load specializations when a program is selected
  useEffect(() => {
    if (activeTab !== "programs") return;
    if (!selectedProgram) { setSpecializations([]); return; }
    setLoadingSpecs(true);
    fetch(`${API}/higher-education/specializations?program_id=${selectedProgram.id}`)
      .then((r) => r.json())
      .then(setSpecializations)
      .catch(() => setError("Failed to load specializations"))
      .finally(() => setLoadingSpecs(false));
  }, [selectedProgram, activeTab]);

  // ─── Helpers ───────────────────────────────────────────────────────────────

  function pathFor(type: RowType) {
    return type === "university" ? "universities"
      : type === "program" ? "programs"
      : type === "specialization" ? "specializations"
      : "semesters";
  }

  async function toggle(type: RowType, id: number, current: boolean) {
    setTogglingId(`${type}-${id}`); setError(null);
    try {
      const res = await fetch(`${API}/higher-education/${pathFor(type)}/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !current }),
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const next = !current;
      if (type === "university")    setUniversities((p) => p.map((x) => x.id === id ? { ...x, is_active: next } : x));
      else if (type === "semester") setSemesters((p) => p.map((x) => x.id === id ? { ...x, is_active: next } : x));
      else if (type === "program")  setPrograms((p) => p.map((x) => x.id === id ? { ...x, is_active: next } : x));
      else                          setSpecializations((p) => p.map((x) => x.id === id ? { ...x, is_active: next } : x));
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setTogglingId(null); }
  }

  async function saveEdit(type: RowType, id: number) {
    const trimmed = editValue.trim();
    if (!trimmed) return;
    setSavingEdit(true); setError(null);
    const body = type === "semester"
      ? { number: Number(trimmed) }
      : { name: trimmed };
    try {
      const res = await fetch(`${API}/higher-education/${pathFor(type)}/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      if (type === "university")    setUniversities((p) => p.map((x) => x.id === id ? { ...x, name: trimmed } : x));
      else if (type === "semester") setSemesters((p) => p.map((x) => x.id === id ? { ...x, number: Number(trimmed) } : x));
      else if (type === "program")  setPrograms((p) => p.map((x) => x.id === id ? { ...x, name: trimmed } : x));
      else                          setSpecializations((p) => p.map((x) => x.id === id ? { ...x, name: trimmed } : x));
      setEditingId(null);
    } catch (e: any) { setError(e.message ?? "Failed to save"); }
    finally { setSavingEdit(false); }
  }

  async function addUniversity(e: React.FormEvent) {
    e.preventDefault(); if (!newUniversity.trim()) return;
    setAddingUniversity(true); setError(null);
    try {
      const res = await fetch(`${API}/higher-education/universities`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newUniversity.trim() }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      setUniversities((p) => [...p, created]); setNewUniversity("");
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAddingUniversity(false); }
  }

  async function addSemester(e: React.FormEvent) {
    e.preventDefault(); if (!newSemester) return;
    setAddingSemester(true); setError(null);
    try {
      const res = await fetch(`${API}/higher-education/semesters`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ number: newSemester }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      setSemesters((p) => [...p, created].sort((a, b) => a.number - b.number)); setNewSemester("");
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAddingSemester(false); }
  }

  async function addProgram(e: React.FormEvent) {
    e.preventDefault(); if (!newProgram.trim()) return;
    setAddingProgram(true); setError(null);
    try {
      const res = await fetch(`${API}/higher-education/programs`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newProgram.trim() }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      setPrograms((p) => [...p, created]); setNewProgram("");
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAddingProgram(false); }
  }

  async function addSpec(e: React.FormEvent) {
    e.preventDefault();
    const programId = newSpecProgramId || selectedProgram?.id;
    if (!newSpec.trim() || !programId) return;
    setAddingSpec(true); setError(null);
    try {
      const res = await fetch(`${API}/higher-education/specializations`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newSpec.trim(), program_id: programId }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      if (selectedProgram && created.program_id === selectedProgram.id) {
        setSpecializations((p) => [...p, created]);
      }
      setNewSpec("");
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAddingSpec(false); }
  }

  async function handleBulkUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true); setError(null); setUploadResult(null);
    try {
      const form = new FormData(); form.append("file", file);
      const res = await fetch(`${API}/higher-education/bulk-upload`, { method: "POST", body: form });
      if (!res.ok) { const body = await res.json().catch(() => ({})); throw new Error(body.message ?? `Server error: ${res.status}`); }
      const data = await res.json(); setUploadResult(data.stats);
      // Reload programs and specializations
      fetch(`${API}/higher-education/programs`).then((r) => r.json()).then(setPrograms);
      if (selectedProgram) {
        fetch(`${API}/higher-education/specializations?program_id=${selectedProgram.id}`).then((r) => r.json()).then(setSpecializations);
      }
    } catch (e: any) { setError(e.message ?? "Upload failed"); }
    finally { setUploading(false); e.target.value = ""; }
  }

  async function handleUnivBulkUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setUnivUploading(true); setError(null); setUnivUploadResult(null);
    try {
      const form = new FormData(); form.append("file", file);
      const res = await fetch(`${API}/higher-education/universities/bulk-upload`, { method: "POST", body: form });
      if (!res.ok) { const body = await res.json().catch(() => ({})); throw new Error(body.message ?? `Server error: ${res.status}`); }
      const data = await res.json(); setUnivUploadResult(data.stats);
      fetch(`${API}/higher-education/universities`).then((r) => r.json()).then(setUniversities);
    } catch (e: any) { setError(e.message ?? "Upload failed"); }
    finally { setUnivUploading(false); e.target.value = ""; }
  }

  const rowProps = {
    editingId, editValue, savingEdit, togglingId,
    onEditStart: (key: string, name: string) => { setEditingId(key); setEditValue(name); },
    onEditChange: setEditValue,
    onEditSave: saveEdit,
    onEditCancel: () => setEditingId(null),
    onToggle: toggle,
  };

  return (
    <div className="flex flex-col h-full gap-4">

      <div className="flex-shrink-0">
        <h1 className="text-2xl font-bold text-white">Higher Education</h1>
        <p className="text-sm text-gray-500 mt-1">Manage universities, programs, specializations, and semesters</p>
      </div>

      {error && (
        <div className="flex items-center justify-between px-4 py-3 bg-red-950 border border-red-800 text-red-400 text-sm rounded-lg flex-shrink-0">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-400 ml-4">✕</button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-800 flex-shrink-0">
        {(["lookup", "programs"] as const).map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === tab ? "border-blue-500 text-white" : "border-transparent text-gray-500 hover:text-gray-300"}`}>
            {tab === "lookup" ? "Universities & Semesters" : "Programs & Specializations"}
          </button>
        ))}
      </div>

      {/* Universities & Semesters Tab */}
      {activeTab === "lookup" && (
        <div className="flex flex-col gap-3 flex-1 min-h-0">

          {/* University bulk upload bar */}
          <div className="flex items-center gap-3 flex-shrink-0">
            <p className="text-xs text-gray-600">Excel format: one column — <span className="text-gray-500 font-mono">university</span></p>
            <div className="ml-auto flex items-center gap-3">
              {univUploadResult && (
                <span className="text-xs text-green-400">
                  +{univUploadResult.inserted} universities added
                  {univUploadResult.skipped > 0 && <span className="text-gray-600 ml-1">({univUploadResult.skipped} already existed)</span>}
                  {univUploadResult.skippedRows > 0 && <span className="text-gray-600 ml-1">({univUploadResult.skippedRows} rows skipped)</span>}
                </span>
              )}
              <input ref={univFileInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleUnivBulkUpload} />
              <button onClick={() => { setUnivUploadResult(null); univFileInputRef.current?.click(); }} disabled={univUploading}
                className="text-sm px-4 py-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 border border-gray-700 text-gray-200 rounded-lg transition-colors">
                {univUploading ? "Uploading..." : "Upload Excel"}
              </button>
            </div>
          </div>

        <div className="grid grid-cols-2 gap-4 flex-1 min-h-0">
          <Column title="Affiliated Universities" count={universities.length} loading={loadingLookup}
            searchBar={
              <input value={univSearch} onChange={(e) => setUnivSearch(e.target.value)}
                placeholder="Search universities..." className={`${inputCls} w-full`} />
            }
            footer={
              <form onSubmit={addUniversity} className="flex gap-2">
                <input value={newUniversity} onChange={(e) => setNewUniversity(e.target.value)} placeholder="University name" className={`${inputCls} w-full`} />
                <button type="submit" disabled={addingUniversity || !newUniversity.trim()} className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">
                  {addingUniversity ? "..." : "Add"}
                </button>
              </form>
            }>
            {filteredUniversities.length === 0 ? (
              <li className="flex items-center justify-center h-20 text-xs text-gray-600">No results.</li>
            ) : filteredUniversities.map((x) => <Row key={x.id} type="university" id={x.id} name={x.name} isActive={x.is_active} {...rowProps} />)}
          </Column>

          <Column title="Semesters" count={semesters.length} loading={loadingLookup}
            footer={
              <form onSubmit={addSemester} className="flex gap-2">
                <input type="number" min={1} max={12} value={newSemester} onChange={(e) => setNewSemester(e.target.value ? Number(e.target.value) : "")} placeholder="Semester number (1–12)" className={`${inputCls} w-full`} />
                <button type="submit" disabled={addingSemester || !newSemester} className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">
                  {addingSemester ? "..." : "Add"}
                </button>
              </form>
            }>
            {semesters.map((x) => <Row key={x.id} type="semester" id={x.id} name={String(x.number)} isActive={x.is_active} {...rowProps} />)}
          </Column>
        </div>
        </div>
      )}

      {/* Programs & Specializations Tab */}
      {activeTab === "programs" && (
        <div className="flex flex-col gap-3 flex-1 min-h-0">

          {/* Bulk upload bar */}
          <div className="flex items-center gap-3 flex-shrink-0">
            <p className="text-xs text-gray-600">Excel format: two columns — <span className="text-gray-500 font-mono">program</span>, <span className="text-gray-500 font-mono">specialization</span></p>
            <div className="ml-auto flex items-center gap-3">
              {uploadResult && (
                <span className="text-xs text-green-400">
                  +{uploadResult.programs.inserted} programs, +{uploadResult.specializations.inserted} specializations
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

          <div className="grid grid-cols-2 gap-4 flex-1 min-h-0">
            {/* Programs column */}
            <Column title="Programs" count={programs.length} loading={loadingPrograms}
              footer={
                <form onSubmit={addProgram} className="flex gap-2">
                  <input value={newProgram} onChange={(e) => setNewProgram(e.target.value)} placeholder="Program name (e.g. B.Tech)" className={`${inputCls} w-full`} />
                  <button type="submit" disabled={addingProgram || !newProgram.trim()} className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">
                    {addingProgram ? "..." : "Add"}
                  </button>
                </form>
              }>
              {programs.map((x) => (
                <Row key={x.id} type="program" id={x.id} name={x.name} isActive={x.is_active}
                  isSelected={selectedProgram?.id === x.id}
                  onClick={() => setSelectedProgram(selectedProgram?.id === x.id ? null : x)}
                  {...rowProps} />
              ))}
            </Column>

            {/* Specializations column */}
            <Column
              title={selectedProgram ? `Specializations — ${selectedProgram.name}` : "Specializations"}
              count={specializations.length}
              loading={loadingSpecs}
              footer={selectedProgram ? (
                <form onSubmit={addSpec} className="flex gap-2">
                  <input value={newSpec} onChange={(e) => setNewSpec(e.target.value)} placeholder={`New specialization under ${selectedProgram.name}`} className={`${inputCls} w-full`} />
                  <button type="submit" disabled={addingSpec || !newSpec.trim()} className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">
                    {addingSpec ? "..." : "Add"}
                  </button>
                </form>
              ) : undefined}>
              {!selectedProgram ? (
                <li className="flex items-center justify-center h-24 text-gray-700 text-xs">Click a program on the left to see its specializations</li>
              ) : loadingSpecs ? (
                <li className="flex items-center justify-center h-20 text-xs text-gray-600">Loading...</li>
              ) : specializations.length === 0 ? (
                <li className="flex items-center justify-center h-20 text-xs text-gray-600">No specializations yet.</li>
              ) : specializations.map((x) => (
                <Row key={x.id} type="specialization" id={x.id} name={x.name} isActive={x.is_active} {...rowProps} />
              ))}
            </Column>
          </div>
        </div>
      )}

    </div>
  );
}
