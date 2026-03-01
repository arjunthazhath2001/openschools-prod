"use client";

import { useState, useEffect, useRef } from "react";

interface Institution { id: number; name: string; is_active: boolean; }
interface Board       { id: number; name: string; is_active: boolean; }
interface Grade       { id: number; name: string; is_active: boolean; }
interface School      { id: number; name: string; board_id: number; district_id: number; is_active: boolean; board: { name: string }; district: { name: string }; }

interface FilterCountry  { id: number; name: string; }
interface FilterState    { id: number; name: string; country_id: number; }
interface FilterDistrict { id: number; name: string; state_id: number; }

interface SchoolUploadStats {
  schools:      { inserted: number; skipped: number };
  skippedRows:  number;
  fuzzyMatches: Array<{ row: number; input: string; matched: string }>;
  errors:       Array<{ row: number; reason: string }>;
}

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

const inputCls  = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500";
const selectCls = `${inputCls} cursor-pointer [color-scheme:dark]`;

// ─── StatusDot ────────────────────────────────────────────────────────────────

function StatusDot({ active }: { active: boolean }) {
  return <span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${active ? "bg-green-500" : "bg-gray-600"}`} />;
}

// ─── Row ─────────────────────────────────────────────────────────────────────
// Must live OUTSIDE the page component so its identity is stable across renders.

interface RowProps {
  type: "institution" | "board" | "grade" | "school";
  id: number; name: string; isActive: boolean; sub?: string;
  editingId: string | null; editValue: string; savingEdit: boolean; togglingId: string | null;
  onEditStart: (key: string, name: string) => void;
  onEditChange: (v: string) => void;
  onEditSave: (type: RowProps["type"], id: number) => void;
  onEditCancel: () => void;
  onToggle: (type: RowProps["type"], id: number, current: boolean) => void;
}

function Row({ type, id, name, isActive, sub, editingId, editValue, savingEdit, togglingId, onEditStart, onEditChange, onEditSave, onEditCancel, onToggle }: RowProps) {
  const key = `${type}-${id}`;
  const isEditing = editingId === key;

  return (
    <li className="px-3 py-2.5 hover:bg-gray-800/50 transition-colors">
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
          <div className="flex items-center gap-1 flex-shrink-0">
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

function Column({ title, count, loading, children, footer }: {
  title: string; count: number; loading: boolean;
  children: React.ReactNode; footer?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-800 flex-shrink-0">
        <h2 className="text-sm font-semibold text-white">{title}</h2>
        <p className="text-xs text-gray-600 mt-0.5">{count} total</p>
      </div>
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

interface PendingSchool { id: number; name: string; board: { name: string }; district: { name: string }; }

export default function InstitutionsPage() {
  const [activeTab, setActiveTab] = useState<"lookup" | "schools" | "pending">("lookup");

  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [boards,       setBoards]       = useState<Board[]>([]);
  const [grades,       setGrades]       = useState<Grade[]>([]);
  const [loadingLookup, setLoadingLookup] = useState(true);

  const [filterCountries,        setFilterCountries]        = useState<FilterCountry[]>([]);
  const [filterSelectedCountry,  setFilterSelectedCountry]  = useState<FilterCountry | null>(null);
  const [filterStates,           setFilterStates]           = useState<FilterState[]>([]);
  const [filterSelectedState,    setFilterSelectedState]    = useState<FilterState | null>(null);
  const [filterDistricts,        setFilterDistricts]        = useState<FilterDistrict[]>([]);
  const [filterSelectedDistrict, setFilterSelectedDistrict] = useState<FilterDistrict | null>(null);
  const [filterSelectedBoard,    setFilterSelectedBoard]    = useState<Board | null>(null);
  const [schoolNameSearch,       setSchoolNameSearch]       = useState("");
  const [appliedSearch,          setAppliedSearch]          = useState("");
  const [schools,                setSchools]                = useState<School[]>([]);
  const [loadingSchools,         setLoadingSchools]         = useState(false);
  const [loadingFilterStates,    setLoadingFilterStates]    = useState(false);
  const [loadingFilterDistricts, setLoadingFilterDistricts] = useState(false);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [editingId,  setEditingId]  = useState<string | null>(null);
  const [editValue,  setEditValue]  = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [newInstitution,    setNewInstitution]    = useState("");
  const [newBoard,          setNewBoard]          = useState("");
  const [newGrade,          setNewGrade]          = useState("");
  const [addingInstitution, setAddingInstitution] = useState(false);
  const [addingBoard,       setAddingBoard]       = useState(false);
  const [addingGrade,       setAddingGrade]       = useState(false);

  const [newSchool,              setNewSchool]              = useState("");
  const [newSchoolBoardId,       setNewSchoolBoardId]       = useState<number | "">("");
  const [newSchoolDistrictId,    setNewSchoolDistrictId]    = useState<number | "">("");
  const [addFormSelectedState,   setAddFormSelectedState]   = useState<FilterState | null>(null);
  const [addFormDistricts,       setAddFormDistricts]       = useState<FilterDistrict[]>([]);
  const [loadingAddFormDistricts, setLoadingAddFormDistricts] = useState(false);
  const [addingSchool,           setAddingSchool]           = useState(false);

  const fileInputRef                    = useRef<HTMLInputElement>(null);
  const [uploading,    setUploading]    = useState(false);
  const [uploadResult, setUploadResult] = useState<SchoolUploadStats | null>(null);

  const [pendingSchools,       setPendingSchools]       = useState<PendingSchool[]>([]);
  const [loadingPending,       setLoadingPending]       = useState(false);
  const [approvingId,          setApprovingId]          = useState<number | null>(null);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch(`${API}/institutions/institutions`).then((r) => r.json()),
      fetch(`${API}/institutions/boards`).then((r) => r.json()),
      fetch(`${API}/institutions/grades`).then((r) => r.json()),
    ])
      .then(([inst, brd, grd]) => { setInstitutions(inst); setBoards(brd); setGrades(grd); })
      .catch(() => setError("Failed to load data"))
      .finally(() => setLoadingLookup(false));
  }, []);

  useEffect(() => {
    if (activeTab !== "schools" || filterCountries.length > 0) return;
    fetch(`${API}/geography/countries`)
      .then((r) => r.json())
      .then(setFilterCountries)
      .catch(() => setError("Failed to load countries"));
  }, [activeTab]);

  const hasAnyFilter = !!(filterSelectedBoard || filterSelectedCountry || filterSelectedState || filterSelectedDistrict || appliedSearch);

  useEffect(() => {
    if (activeTab !== "schools") return;
    if (!hasAnyFilter) { setSchools([]); return; }
    const params = new URLSearchParams();
    if (filterSelectedBoard)    params.set("board_id",    String(filterSelectedBoard.id));
    if (filterSelectedDistrict) params.set("district_id", String(filterSelectedDistrict.id));
    else if (filterSelectedState)   params.set("state_id",   String(filterSelectedState.id));
    else if (filterSelectedCountry) params.set("country_id", String(filterSelectedCountry.id));
    if (appliedSearch) params.set("search", appliedSearch);
    setLoadingSchools(true);
    fetch(`${API}/institutions/schools?${params}`)
      .then((r) => r.json())
      .then(setSchools)
      .catch(() => setError("Failed to load schools"))
      .finally(() => setLoadingSchools(false));
  }, [filterSelectedDistrict, filterSelectedState, filterSelectedCountry, filterSelectedBoard, appliedSearch, activeTab]);

  useEffect(() => {
    if (!addFormSelectedState) { setAddFormDistricts([]); setNewSchoolDistrictId(""); return; }
    setLoadingAddFormDistricts(true);
    fetch(`${API}/geography/districts?state_id=${addFormSelectedState.id}`)
      .then((r) => r.json()).then(setAddFormDistricts)
      .catch(() => setError("Failed to load districts"))
      .finally(() => setLoadingAddFormDistricts(false));
  }, [addFormSelectedState]);

  function handleFilterCountryChange(countryId: string) {
    const c = filterCountries.find((x) => x.id === Number(countryId)) ?? null;
    setFilterSelectedCountry(c);
    setFilterSelectedState(null); setFilterSelectedDistrict(null);
    setFilterStates([]); setFilterDistricts([]);
    if (!c) return;
    setLoadingFilterStates(true);
    fetch(`${API}/geography/states?country_id=${c.id}`)
      .then((r) => r.json()).then(setFilterStates)
      .catch(() => setError("Failed to load states"))
      .finally(() => setLoadingFilterStates(false));
  }

  function handleFilterStateChange(stateId: string) {
    const s = filterStates.find((x) => x.id === Number(stateId)) ?? null;
    setFilterSelectedState(s); setFilterSelectedDistrict(null); setFilterDistricts([]);
    if (!s) return;
    setLoadingFilterDistricts(true);
    fetch(`${API}/geography/districts?state_id=${s.id}`)
      .then((r) => r.json()).then(setFilterDistricts)
      .catch(() => setError("Failed to load districts"))
      .finally(() => setLoadingFilterDistricts(false));
  }

  async function toggle(type: RowProps["type"], id: number, current: boolean) {
    setTogglingId(`${type}-${id}`); setError(null);
    const path = type === "institution" ? "institutions" : type === "board" ? "boards" : type === "grade" ? "grades" : "schools";
    try {
      const res = await fetch(`${API}/institutions/${path}/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !current }),
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const next = !current;
      if (type === "institution") setInstitutions((p) => p.map((x) => x.id === id ? { ...x, is_active: next } : x));
      else if (type === "board")  setBoards((p) => p.map((x) => x.id === id ? { ...x, is_active: next } : x));
      else if (type === "grade")  setGrades((p) => p.map((x) => x.id === id ? { ...x, is_active: next } : x));
      else                        setSchools((p) => p.map((x) => x.id === id ? { ...x, is_active: next } : x));
    } catch (e: any) { setError(e.message ?? "Failed to update"); }
    finally { setTogglingId(null); }
  }

  async function saveEdit(type: RowProps["type"], id: number) {
    const trimmed = editValue.trim();
    if (!trimmed) return;
    setSavingEdit(true); setError(null);
    const path = type === "institution" ? "institutions" : type === "board" ? "boards" : type === "grade" ? "grades" : "schools";
    try {
      const res = await fetch(`${API}/institutions/${path}/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      if (type === "institution") setInstitutions((p) => p.map((x) => x.id === id ? { ...x, name: trimmed } : x));
      else if (type === "board")  setBoards((p) => p.map((x) => x.id === id ? { ...x, name: trimmed } : x));
      else if (type === "grade")  setGrades((p) => p.map((x) => x.id === id ? { ...x, name: trimmed } : x));
      else                        setSchools((p) => p.map((x) => x.id === id ? { ...x, name: trimmed } : x));
      setEditingId(null);
    } catch (e: any) { setError(e.message ?? "Failed to save"); }
    finally { setSavingEdit(false); }
  }

  async function addInstitution(e: React.FormEvent) {
    e.preventDefault(); if (!newInstitution.trim()) return;
    setAddingInstitution(true); setError(null);
    try {
      const res = await fetch(`${API}/institutions/institutions`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newInstitution.trim() }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      setInstitutions((p) => [...p, created]); setNewInstitution("");
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAddingInstitution(false); }
  }

  async function addBoard(e: React.FormEvent) {
    e.preventDefault(); if (!newBoard.trim()) return;
    setAddingBoard(true); setError(null);
    try {
      const res = await fetch(`${API}/institutions/boards`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newBoard.trim() }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      setBoards((p) => [...p, created]); setNewBoard("");
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAddingBoard(false); }
  }

  async function addGrade(e: React.FormEvent) {
    e.preventDefault(); if (!newGrade.trim()) return;
    setAddingGrade(true); setError(null);
    try {
      const res = await fetch(`${API}/institutions/grades`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newGrade.trim() }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      setGrades((p) => [...p, created]); setNewGrade("");
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAddingGrade(false); }
  }

  async function addSchool(e: React.FormEvent) {
    e.preventDefault(); if (!newSchool.trim() || !newSchoolBoardId || !newSchoolDistrictId) return;
    setAddingSchool(true); setError(null);
    try {
      const res = await fetch(`${API}/institutions/schools`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newSchool.trim(), board_id: newSchoolBoardId, district_id: newSchoolDistrictId }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      setSchools((p) => [...p, created]); setNewSchool("");
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAddingSchool(false); }
  }

  useEffect(() => {
    if (activeTab !== "pending") return;
    setLoadingPending(true);
    fetch(`${API}/institutions/schools/pending`)
      .then((r) => r.json()).then(setPendingSchools)
      .catch(() => setError("Failed to load pending schools"))
      .finally(() => setLoadingPending(false));
  }, [activeTab]);

  async function approveSchool(id: number) {
    setApprovingId(id); setError(null);
    try {
      const res = await fetch(`${API}/institutions/schools/${id}/approve`, { method: "PATCH" });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setPendingSchools((p) => p.filter((s) => s.id !== id));
    } catch (e: any) { setError(e.message ?? "Failed to approve"); }
    finally { setApprovingId(null); }
  }

  async function rejectSchool(id: number) {
    setApprovingId(id); setError(null);
    try {
      const res = await fetch(`${API}/institutions/schools/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: false }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setPendingSchools((p) => p.filter((s) => s.id !== id));
    } catch (e: any) { setError(e.message ?? "Failed to reject"); }
    finally { setApprovingId(null); }
  }

  async function handleBulkUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true); setError(null); setUploadResult(null);
    try {
      const form = new FormData(); form.append("file", file);
      const res = await fetch(`${API}/institutions/schools/bulk-upload`, { method: "POST", body: form });
      if (!res.ok) { const body = await res.json().catch(() => ({})); throw new Error(body.message ?? `Server error: ${res.status}`); }
      const data = await res.json(); setUploadResult(data.stats);
      if (hasAnyFilter) {
        const params = new URLSearchParams();
        if (filterSelectedBoard)    params.set("board_id",    String(filterSelectedBoard!.id));
        if (filterSelectedDistrict) params.set("district_id", String(filterSelectedDistrict.id));
        else if (filterSelectedState)   params.set("state_id",   String(filterSelectedState.id));
        else if (filterSelectedCountry) params.set("country_id", String(filterSelectedCountry.id));
        fetch(`${API}/institutions/schools?${params}`).then((r) => r.json()).then(setSchools);
      }
    } catch (e: any) { setError(e.message ?? "Upload failed"); }
    finally { setUploading(false); e.target.value = ""; }
  }

  const rowProps = { editingId, editValue, savingEdit, togglingId, onEditStart: (key: string, name: string) => { setEditingId(key); setEditValue(name); }, onEditChange: setEditValue, onEditSave: saveEdit, onEditCancel: () => setEditingId(null), onToggle: toggle };

  return (
    <div className="flex flex-col h-full gap-4">

      <div className="flex-shrink-0">
        <h1 className="text-2xl font-bold text-white">Institution Structure</h1>
        <p className="text-sm text-gray-500 mt-1">Manage institutions, boards, grades, and schools</p>
      </div>

      {error && (
        <div className="flex items-center justify-between px-4 py-3 bg-red-950 border border-red-800 text-red-400 text-sm rounded-lg flex-shrink-0">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-400 ml-4">✕</button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-800 flex-shrink-0">
        {(["lookup", "schools", "pending"] as const).map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${activeTab === tab ? "border-blue-500 text-white" : "border-transparent text-gray-500 hover:text-gray-300"}`}>
            {tab === "lookup" ? "Institutions / Boards / Grades" : tab === "schools" ? "Schools" : "Pending Schools"}
            {tab === "pending" && pendingSchools.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-xs bg-yellow-600 text-white leading-none">{pendingSchools.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* Lookup Tab */}
      {activeTab === "lookup" && (
        <div className="grid grid-cols-3 gap-4 flex-1 min-h-0">
          <Column title="Institutions" count={institutions.length} loading={loadingLookup}
            footer={<form onSubmit={addInstitution} className="flex gap-2"><input value={newInstitution} onChange={(e) => setNewInstitution(e.target.value)} placeholder="New institution name" className={`${inputCls} w-full`} /><button type="submit" disabled={addingInstitution || !newInstitution.trim()} className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">{addingInstitution ? "..." : "Add"}</button></form>}>
            {institutions.map((x) => <Row key={x.id} type="institution" id={x.id} name={x.name} isActive={x.is_active} {...rowProps} />)}
          </Column>

          <Column title="Boards" count={boards.length} loading={loadingLookup}
            footer={<form onSubmit={addBoard} className="flex gap-2"><input value={newBoard} onChange={(e) => setNewBoard(e.target.value)} placeholder="New board name" className={`${inputCls} w-full`} /><button type="submit" disabled={addingBoard || !newBoard.trim()} className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">{addingBoard ? "..." : "Add"}</button></form>}>
            {boards.map((x) => <Row key={x.id} type="board" id={x.id} name={x.name} isActive={x.is_active} {...rowProps} />)}
          </Column>

          <Column title="Grades" count={grades.length} loading={loadingLookup}
            footer={<form onSubmit={addGrade} className="flex gap-2"><input value={newGrade} onChange={(e) => setNewGrade(e.target.value)} placeholder="New grade name" className={`${inputCls} w-full`} /><button type="submit" disabled={addingGrade || !newGrade.trim()} className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">{addingGrade ? "..." : "Add"}</button></form>}>
            {grades.map((x) => <Row key={x.id} type="grade" id={x.id} name={x.name} isActive={x.is_active} {...rowProps} />)}
          </Column>
        </div>
      )}

      {/* Schools Tab */}
      {activeTab === "schools" && (
        <div className="flex flex-col gap-4 flex-1 min-h-0">

          {/* Filter bar */}
          <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
            {/* Left: geo/board filters */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-gray-500 font-medium">Filter:</span>
              <select value={filterSelectedBoard?.id ?? ""} onChange={(e) => setFilterSelectedBoard(boards.find((b) => b.id === Number(e.target.value)) ?? null)} className={`${selectCls} min-w-32`}>
                <option value="">All boards</option>
                {boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <span className="text-gray-700 text-xs">+</span>
              <select value={filterSelectedCountry?.id ?? ""} onChange={(e) => handleFilterCountryChange(e.target.value)} className={`${selectCls} min-w-32`}>
                <option value="">Select country</option>
                {filterCountries.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {filterSelectedCountry && (
                <select value={filterSelectedState?.id ?? ""} onChange={(e) => handleFilterStateChange(e.target.value)} className={`${selectCls} min-w-32`} disabled={loadingFilterStates}>
                  <option value="">{loadingFilterStates ? "Loading..." : "Select state"}</option>
                  {filterStates.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              )}
              {filterSelectedState && (
                <select value={filterSelectedDistrict?.id ?? ""} onChange={(e) => setFilterSelectedDistrict(filterDistricts.find((d) => d.id === Number(e.target.value)) ?? null)} className={`${selectCls} min-w-32`} disabled={loadingFilterDistricts}>
                  <option value="">{loadingFilterDistricts ? "Loading..." : "Select district"}</option>
                  {filterDistricts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              )}
              {hasAnyFilter && (
                <button onClick={() => { setFilterSelectedBoard(null); setFilterSelectedCountry(null); setFilterSelectedState(null); setFilterSelectedDistrict(null); setSchoolNameSearch(""); setAppliedSearch(""); setSchools([]); }} className="text-xs text-gray-600 hover:text-gray-400 transition-colors">Clear</button>
              )}
            </div>
            {/* Right: name search + upload */}
            <div className="flex items-center gap-2 ml-auto flex-shrink-0">
              <form onSubmit={(e) => { e.preventDefault(); setAppliedSearch(schoolNameSearch.trim()); }} className="flex items-center gap-1.5">
                <input
                  value={schoolNameSearch}
                  onChange={(e) => setSchoolNameSearch(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Escape") { setSchoolNameSearch(""); setAppliedSearch(""); } }}
                  placeholder="Search by school name…"
                  className={`${inputCls} w-48`}
                />
                <button type="submit" disabled={!schoolNameSearch.trim()} className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">
                  Search
                </button>
              </form>
              <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleBulkUpload} />
              <button onClick={() => fileInputRef.current?.click()} disabled={uploading} className="text-sm px-4 py-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 border border-gray-700 text-gray-200 rounded-lg transition-colors">
                {uploading ? "Uploading..." : "Upload Excel"}
              </button>
            </div>
          </div>

          {uploadResult && (
            <div className="flex items-start justify-between px-4 py-3 bg-green-950 border border-green-800 text-green-300 text-sm rounded-lg flex-shrink-0">
              <div className="space-y-0.5">
                <p>Upload complete — <strong>{uploadResult.schools.inserted}</strong> schools added, <strong>{uploadResult.schools.skipped}</strong> already existed{uploadResult.skippedRows > 0 && <span className="text-yellow-500 ml-2">({uploadResult.skippedRows} rows skipped — board or district not found)</span>}</p>
                {uploadResult.fuzzyMatches.length > 0 && <p className="text-yellow-400 text-xs">Auto-corrected {uploadResult.fuzzyMatches.length} spelling variant(s) — e.g. "{uploadResult.fuzzyMatches[0]!.input}" → "{uploadResult.fuzzyMatches[0]!.matched}"</p>}
                {uploadResult.errors.length > 0 && <p className="text-red-400 text-xs">{uploadResult.errors.length} rows could not be matched — check the board/district names</p>}
              </div>
              <button onClick={() => setUploadResult(null)} className="text-green-700 hover:text-green-400 ml-4 flex-shrink-0">✕</button>
            </div>
          )}

          <p className="text-xs text-gray-600 flex-shrink-0">Excel format: three columns — <span className="text-gray-500 font-mono">School</span>, <span className="text-gray-500 font-mono">Board</span>, <span className="text-gray-500 font-mono">District</span>. Use text names (e.g. CBSE, Jalgaon). Spelling variants within 2 characters are auto-corrected.</p>

          <div className="flex flex-col bg-gray-900 border border-gray-800 rounded-lg overflow-hidden flex-1 min-h-0">
            <div className="px-4 py-3 border-b border-gray-800 flex-shrink-0">
              <h2 className="text-sm font-semibold text-white">Schools</h2>
              <p className="text-xs text-gray-600 mt-0.5">{hasAnyFilter ? `${schools.length} result${schools.length !== 1 ? "s" : ""}` : "Select a filter or search by name"}</p>
            </div>
            <ul className="flex-1 overflow-y-auto divide-y divide-gray-800">
              {!hasAnyFilter ? (
                <li className="flex items-center justify-center h-24 text-gray-700 text-xs">Use filters or search by name above to load schools</li>
              ) : loadingSchools ? (
                <li className="flex items-center justify-center h-20 text-xs text-gray-600">Loading...</li>
              ) : schools.length === 0 ? (
                <li className="flex items-center justify-center h-20 text-xs text-gray-600">No schools found.</li>
              ) : schools.map((s) => (
                <Row key={s.id} type="school" id={s.id} name={s.name} isActive={s.is_active} sub={`${s.board.name} · ${s.district.name}`} {...rowProps} />
              ))}
            </ul>
            {hasAnyFilter && (
              <div className="border-t border-gray-800 p-3 flex-shrink-0">
                <form onSubmit={addSchool} className="flex gap-2 flex-wrap">
                  <input value={newSchool} onChange={(e) => setNewSchool(e.target.value)} placeholder="School name" className={`${inputCls} flex-1 min-w-40`} />
                  <select value={newSchoolBoardId} onChange={(e) => setNewSchoolBoardId(e.target.value ? Number(e.target.value) : "")} className={`${selectCls} min-w-32`}>
                    <option value="">Select board</option>
                    {boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                  <select value={addFormSelectedState?.id ?? ""} onChange={(e) => { setAddFormSelectedState(filterStates.find((s) => s.id === Number(e.target.value)) ?? null); setNewSchoolDistrictId(""); }} className={`${selectCls} min-w-32`} disabled={filterStates.length === 0}>
                    <option value="">{filterStates.length === 0 ? "Select country filter first" : "Select state"}</option>
                    {filterStates.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                  <select value={newSchoolDistrictId} onChange={(e) => setNewSchoolDistrictId(e.target.value ? Number(e.target.value) : "")} className={`${selectCls} min-w-32`} disabled={loadingAddFormDistricts || !addFormSelectedState}>
                    <option value="">{loadingAddFormDistricts ? "Loading..." : "Select district"}</option>
                    {addFormDistricts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                  <button type="submit" disabled={addingSchool || !newSchool.trim() || !newSchoolBoardId || !newSchoolDistrictId} className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">
                    {addingSchool ? "..." : "Add"}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pending Schools Tab */}
      {activeTab === "pending" && (
        <div className="flex flex-col gap-4 flex-1 min-h-0">
          <p className="text-xs text-gray-600 flex-shrink-0">Schools submitted by students during onboarding that aren't in the official list yet. Approve to make them searchable for everyone.</p>
          <div className="flex flex-col bg-gray-900 border border-gray-800 rounded-lg overflow-hidden flex-1 min-h-0">
            <div className="px-4 py-3 border-b border-gray-800 flex-shrink-0">
              <h2 className="text-sm font-semibold text-white">Pending Schools</h2>
              <p className="text-xs text-gray-600 mt-0.5">{loadingPending ? "Loading…" : `${pendingSchools.length} awaiting review`}</p>
            </div>
            <ul className="flex-1 overflow-y-auto divide-y divide-gray-800">
              {loadingPending ? (
                <li className="flex items-center justify-center h-20 text-xs text-gray-600">Loading…</li>
              ) : pendingSchools.length === 0 ? (
                <li className="flex items-center justify-center h-20 text-xs text-gray-600">No pending schools.</li>
              ) : pendingSchools.map((s) => (
                <li key={s.id} className="px-3 py-2.5 hover:bg-gray-800/50 transition-colors">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-600 font-mono flex-shrink-0 w-6 text-right">{s.id}</span>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm text-gray-200 block truncate">{s.name}</span>
                      <span className="text-xs text-gray-600 block">{s.board.name} · {s.district.name}</span>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button onClick={() => approveSchool(s.id)} disabled={approvingId === s.id}
                        className="text-xs px-2 py-1 rounded border border-green-800 text-green-400 hover:bg-green-950 transition-colors disabled:opacity-40">
                        {approvingId === s.id ? "…" : "Approve"}
                      </button>
                      <button onClick={() => rejectSchool(s.id)} disabled={approvingId === s.id}
                        className="text-xs px-2 py-1 rounded border border-red-800 text-red-400 hover:bg-red-950 transition-colors disabled:opacity-40">
                        {approvingId === s.id ? "…" : "Reject"}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

    </div>
  );
}
