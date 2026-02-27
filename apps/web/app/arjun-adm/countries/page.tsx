"use client";

import { useState, useEffect, useRef } from "react";

interface Country  { id: number; name: string; is_active: boolean; }
interface State    { id: number; name: string; country_id: number; is_active: boolean; }
interface District { id: number; name: string; state_id: number;   is_active: boolean; }

interface UploadStats {
  countries: { inserted: number; skipped: number };
  states:    { inserted: number; skipped: number };
  districts: { inserted: number; skipped: number };
}

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

const inputCls = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500";

// ─── StatusDot ────────────────────────────────────────────────────────────────

function StatusDot({ active }: { active: boolean }) {
  return (
    <span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${active ? "bg-green-500" : "bg-gray-600"}`} />
  );
}

// ─── Row ─────────────────────────────────────────────────────────────────────
// Defined at module level so its identity is stable — prevents focus loss on re-render.

interface GeoRowProps {
  type: "country" | "state" | "district";
  id: number; name: string; isActive: boolean;
  isSelected?: boolean; onClick?: () => void;
  editingId: string | null; editValue: string; savingEdit: boolean; togglingId: string | null;
  onEditStart: (key: string, name: string) => void;
  onEditChange: (v: string) => void;
  onEditSave: (type: GeoRowProps["type"], id: number) => void;
  onEditCancel: () => void;
  onToggle: (type: GeoRowProps["type"], id: number, current: boolean) => void;
}

function Row({ type, id, name, isActive, isSelected, onClick, editingId, editValue, savingEdit, togglingId, onEditStart, onEditChange, onEditSave, onEditCancel, onToggle }: GeoRowProps) {
  const key = `${type}-${id}`;
  const isEditing = editingId === key;

  return (
    <li
      onClick={!isEditing && onClick ? onClick : undefined}
      className={`px-3 py-2.5 transition-colors ${onClick && !isEditing ? "cursor-pointer" : ""} ${
        isSelected ? "bg-gray-800 border-l-2 border-blue-500" : "hover:bg-gray-800/50"
      }`}
    >
      {isEditing ? (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <input
            value={editValue}
            onChange={(e) => onEditChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") onEditSave(type, id); if (e.key === "Escape") onEditCancel(); }}
            className={`${inputCls} flex-1 min-w-0`}
            autoFocus
          />
          <button
            onClick={() => onEditSave(type, id)}
            disabled={savingEdit || !editValue.trim()}
            className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded transition-colors flex-shrink-0"
          >
            {savingEdit ? "..." : "Save"}
          </button>
          <button onClick={onEditCancel} className="text-xs px-2 py-1 text-gray-500 hover:text-gray-300 transition-colors flex-shrink-0">✕</button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <StatusDot active={isActive} />
          <span className="text-xs text-gray-600 font-mono flex-shrink-0 w-6 text-right">{id}</span>
          <span className="text-sm text-gray-200 truncate flex-1">{name}</span>
          <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => onEditStart(key, name)}
              className="text-xs px-2 py-1 text-gray-600 hover:text-gray-300 border border-transparent hover:border-gray-700 rounded transition-colors"
            >
              Edit
            </button>
            <button
              onClick={() => onToggle(type, id, isActive)}
              disabled={togglingId === key}
              className={`text-xs px-2 py-1 rounded border transition-colors disabled:opacity-40 ${
                isActive ? "border-red-800 text-red-400 hover:bg-red-950" : "border-green-800 text-green-400 hover:bg-green-950"
              }`}
            >
              {togglingId === key ? "..." : isActive ? "Deactivate" : "Activate"}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function GeographyPage() {
  const [countries,       setCountries]       = useState<Country[]>([]);
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
  const [states,          setStates]          = useState<State[]>([]);
  const [selectedState,   setSelectedState]   = useState<State | null>(null);
  const [districts,       setDistricts]       = useState<District[]>([]);

  const [loadingCountries, setLoadingCountries] = useState(true);
  const [loadingStates,    setLoadingStates]    = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [editingId,  setEditingId]  = useState<string | null>(null);
  const [editValue,  setEditValue]  = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [newCountry,  setNewCountry]  = useState("");
  const [newState,    setNewState]    = useState("");
  const [newDistrict, setNewDistrict] = useState("");
  const [addingCountry,  setAddingCountry]  = useState(false);
  const [addingState,    setAddingState]    = useState(false);
  const [addingDistrict, setAddingDistrict] = useState(false);

  const fileInputRef                     = useRef<HTMLInputElement>(null);
  const [uploading,    setUploading]     = useState(false);
  const [uploadResult, setUploadResult]  = useState<UploadStats | null>(null);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API}/geography/countries`)
      .then((r) => r.json())
      .then(setCountries)
      .catch(() => setError("Failed to load countries"))
      .finally(() => setLoadingCountries(false));
  }, []);

  function selectCountry(country: Country) {
    if (editingId) return;
    setSelectedCountry(country);
    setSelectedState(null);
    setDistricts([]);
    setLoadingStates(true);
    fetch(`${API}/geography/states?country_id=${country.id}`)
      .then((r) => r.json())
      .then(setStates)
      .catch(() => setError("Failed to load states"))
      .finally(() => setLoadingStates(false));
  }

  function selectState(state: State) {
    if (editingId) return;
    setSelectedState(state);
    setLoadingDistricts(true);
    fetch(`${API}/geography/districts?state_id=${state.id}`)
      .then((r) => r.json())
      .then(setDistricts)
      .catch(() => setError("Failed to load districts"))
      .finally(() => setLoadingDistricts(false));
  }

  async function toggle(type: GeoRowProps["type"], id: number, current: boolean) {
    setTogglingId(`${type}-${id}`);
    setError(null);
    const path = type === "country" ? "countries" : type === "state" ? "states" : "districts";
    try {
      const res = await fetch(`${API}/geography/${path}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !current }),
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const nextActive = !current;
      if (type === "country") {
        setCountries((p) => p.map((c) => c.id === id ? { ...c, is_active: nextActive } : c));
        if (selectedCountry?.id === id) setSelectedCountry((c) => c && { ...c, is_active: nextActive });
        setStates((p) => p.map((s) => ({ ...s, is_active: nextActive })));
        if (selectedState) setSelectedState((s) => s && { ...s, is_active: nextActive });
        setDistricts((p) => p.map((d) => ({ ...d, is_active: nextActive })));
      } else if (type === "state") {
        setStates((p) => p.map((s) => s.id === id ? { ...s, is_active: nextActive } : s));
        if (selectedState?.id === id) setSelectedState((s) => s && { ...s, is_active: nextActive });
        if (selectedState?.id === id) {
          setDistricts((p) => p.map((d) => ({ ...d, is_active: nextActive })));
        }
      } else {
        setDistricts((p) => p.map((d) => d.id === id ? { ...d, is_active: nextActive } : d));
      }
    } catch (e: any) {
      setError(e.message ?? "Failed to update");
    } finally {
      setTogglingId(null);
    }
  }

  async function saveEdit(type: GeoRowProps["type"], id: number) {
    const trimmed = editValue.trim();
    if (!trimmed) return;
    setSavingEdit(true);
    setError(null);
    const path = type === "country" ? "countries" : type === "state" ? "states" : "districts";
    try {
      const res = await fetch(`${API}/geography/${path}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      if (type === "country") {
        setCountries((p) => p.map((c) => c.id === id ? { ...c, name: trimmed } : c));
        if (selectedCountry?.id === id) setSelectedCountry((c) => c && { ...c, name: trimmed });
      } else if (type === "state") {
        setStates((p) => p.map((s) => s.id === id ? { ...s, name: trimmed } : s));
        if (selectedState?.id === id) setSelectedState((s) => s && { ...s, name: trimmed });
      } else {
        setDistricts((p) => p.map((d) => d.id === id ? { ...d, name: trimmed } : d));
      }
      setEditingId(null);
    } catch (e: any) {
      setError(e.message ?? "Failed to save");
    } finally {
      setSavingEdit(false);
    }
  }

  async function addCountry(e: React.FormEvent) {
    e.preventDefault();
    if (!newCountry.trim()) return;
    setAddingCountry(true); setError(null);
    try {
      const res = await fetch(`${API}/geography/countries`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newCountry.trim() }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      setCountries((p) => [...p, created]); setNewCountry("");
    } catch (e: any) { setError(e.message ?? "Failed to add country"); }
    finally { setAddingCountry(false); }
  }

  async function addState(e: React.FormEvent) {
    e.preventDefault();
    if (!newState.trim() || !selectedCountry) return;
    setAddingState(true); setError(null);
    try {
      const res = await fetch(`${API}/geography/states`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ country_id: selectedCountry.id, name: newState.trim() }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      setStates((p) => [...p, created]); setNewState("");
    } catch (e: any) { setError(e.message ?? "Failed to add state"); }
    finally { setAddingState(false); }
  }

  async function addDistrict(e: React.FormEvent) {
    e.preventDefault();
    if (!newDistrict.trim() || !selectedState) return;
    setAddingDistrict(true); setError(null);
    try {
      const res = await fetch(`${API}/geography/districts`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ state_id: selectedState.id, name: newDistrict.trim() }) });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      setDistricts((p) => [...p, created]); setNewDistrict("");
    } catch (e: any) { setError(e.message ?? "Failed to add district"); }
    finally { setAddingDistrict(false); }
  }

  async function handleBulkUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true); setError(null); setUploadResult(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`${API}/geography/bulk-upload`, { method: "POST", body: form });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message ?? `Server error: ${res.status}`);
      }
      const data = await res.json();
      setUploadResult(data.stats);
      const refreshed = await fetch(`${API}/geography/countries`).then((r) => r.json());
      setCountries(refreshed);
      setSelectedCountry(null); setSelectedState(null); setStates([]); setDistricts([]);
    } catch (e: any) { setError(e.message ?? "Upload failed"); }
    finally { setUploading(false); e.target.value = ""; }
  }

  const rowProps = {
    editingId, editValue, savingEdit, togglingId,
    onEditStart: (key: string, name: string) => { setEditingId(key); setEditValue(name); },
    onEditChange: setEditValue,
    onEditSave: saveEdit,
    onEditCancel: () => setEditingId(null),
    onToggle: toggle,
  };

  const addInputCls = `${inputCls} w-full`;

  return (
    <div className="flex flex-col h-full gap-4">

      {/* Header */}
      <div className="flex items-start justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-white">Geography</h1>
          <p className="text-sm text-gray-500 mt-1">Manage countries, states, and districts</p>
        </div>
        <div className="flex items-center gap-3">
          <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleBulkUpload} />
          <button onClick={() => fileInputRef.current?.click()} disabled={uploading}
            className="text-sm px-4 py-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 border border-gray-700 text-gray-200 rounded-lg transition-colors">
            {uploading ? "Uploading..." : "Upload Excel"}
          </button>
        </div>
      </div>

      {/* Upload result */}
      {uploadResult && (
        <div className="flex items-center justify-between px-4 py-3 bg-green-950 border border-green-800 text-green-300 text-sm rounded-lg flex-shrink-0">
          <span>
            Upload complete —&nbsp;
            <strong>{uploadResult.countries.inserted}</strong> {uploadResult.countries.inserted === 1 ? "country" : "countries"},&nbsp;
            <strong>{uploadResult.states.inserted}</strong> {uploadResult.states.inserted === 1 ? "state" : "states"},&nbsp;
            <strong>{uploadResult.districts.inserted}</strong> {uploadResult.districts.inserted === 1 ? "district" : "districts"} added
            {(uploadResult.countries.skipped + uploadResult.states.skipped + uploadResult.districts.skipped) > 0 && (
              <span className="text-green-600 ml-2">
                ({uploadResult.countries.skipped + uploadResult.states.skipped + uploadResult.districts.skipped} already existed, skipped)
              </span>
            )}
          </span>
          <button onClick={() => setUploadResult(null)} className="text-green-700 hover:text-green-400 ml-4">✕</button>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between px-4 py-3 bg-red-950 border border-red-800 text-red-400 text-sm rounded-lg flex-shrink-0">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-400 ml-4">✕</button>
        </div>
      )}

      <p className="text-xs text-gray-600 flex-shrink-0">
        Excel format: three columns — <span className="text-gray-500 font-mono">Country</span>, <span className="text-gray-500 font-mono">State</span>, <span className="text-gray-500 font-mono">District</span> — one row per district.
      </p>

      {/* Three columns */}
      <div className="grid grid-cols-3 gap-4 flex-1 min-h-0">

        {/* Countries */}
        <div className="flex flex-col bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-800 flex-shrink-0">
            <h2 className="text-sm font-semibold text-white">Countries</h2>
            <p className="text-xs text-gray-600 mt-0.5">{countries.length} total</p>
          </div>
          <ul className="flex-1 overflow-y-auto divide-y divide-gray-800">
            {loadingCountries ? (
              <li className="flex items-center justify-center h-20 text-xs text-gray-600">Loading...</li>
            ) : countries.length === 0 ? (
              <li className="flex items-center justify-center h-20 text-xs text-gray-600">No countries yet.</li>
            ) : countries.map((c) => (
              <Row key={c.id} type="country" id={c.id} name={c.name} isActive={c.is_active}
                isSelected={selectedCountry?.id === c.id} onClick={() => selectCountry(c)} {...rowProps} />
            ))}
          </ul>
          <div className="border-t border-gray-800 p-3 flex-shrink-0">
            <form onSubmit={addCountry} className="flex gap-2">
              <input value={newCountry} onChange={(e) => setNewCountry(e.target.value)} placeholder="New country name" className={addInputCls} />
              <button type="submit" disabled={addingCountry || !newCountry.trim()}
                className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">
                {addingCountry ? "..." : "Add"}
              </button>
            </form>
          </div>
        </div>

        {/* States */}
        <div className="flex flex-col bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-800 flex-shrink-0">
            <h2 className="text-sm font-semibold text-white">States</h2>
            <p className="text-xs text-gray-600 mt-0.5">
              {selectedCountry ? `${states.length} in ${selectedCountry.name}` : "Select a country"}
            </p>
          </div>
          <ul className="flex-1 overflow-y-auto divide-y divide-gray-800">
            {!selectedCountry ? (
              <li className="flex flex-col items-center justify-center h-24 text-gray-700 text-xs gap-1"><span>← Select a country</span></li>
            ) : loadingStates ? (
              <li className="flex items-center justify-center h-20 text-xs text-gray-600">Loading...</li>
            ) : states.length === 0 ? (
              <li className="flex items-center justify-center h-20 text-xs text-gray-600">No states yet.</li>
            ) : states.map((s) => (
              <Row key={s.id} type="state" id={s.id} name={s.name} isActive={s.is_active}
                isSelected={selectedState?.id === s.id} onClick={() => selectState(s)} {...rowProps} />
            ))}
          </ul>
          {selectedCountry && (
            <div className="border-t border-gray-800 p-3 flex-shrink-0">
              <form onSubmit={addState} className="flex gap-2">
                <input value={newState} onChange={(e) => setNewState(e.target.value)} placeholder={`New state in ${selectedCountry.name}`} className={addInputCls} />
                <button type="submit" disabled={addingState || !newState.trim()}
                  className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">
                  {addingState ? "..." : "Add"}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Districts */}
        <div className="flex flex-col bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-800 flex-shrink-0">
            <h2 className="text-sm font-semibold text-white">Districts</h2>
            <p className="text-xs text-gray-600 mt-0.5">
              {selectedState ? `${districts.length} in ${selectedState.name}` : "Select a state"}
            </p>
          </div>
          <ul className="flex-1 overflow-y-auto divide-y divide-gray-800">
            {!selectedState ? (
              <li className="flex flex-col items-center justify-center h-24 text-gray-700 text-xs gap-1"><span>← Select a state</span></li>
            ) : loadingDistricts ? (
              <li className="flex items-center justify-center h-20 text-xs text-gray-600">Loading...</li>
            ) : districts.length === 0 ? (
              <li className="flex items-center justify-center h-20 text-xs text-gray-600">No districts yet.</li>
            ) : districts.map((d) => (
              <Row key={d.id} type="district" id={d.id} name={d.name} isActive={d.is_active} {...rowProps} />
            ))}
          </ul>
          {selectedState && (
            <div className="border-t border-gray-800 p-3 flex-shrink-0">
              <form onSubmit={addDistrict} className="flex gap-2">
                <input value={newDistrict} onChange={(e) => setNewDistrict(e.target.value)} placeholder={`New district in ${selectedState.name}`} className={addInputCls} />
                <button type="submit" disabled={addingDistrict || !newDistrict.trim()}
                  className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">
                  {addingDistrict ? "..." : "Add"}
                </button>
              </form>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
