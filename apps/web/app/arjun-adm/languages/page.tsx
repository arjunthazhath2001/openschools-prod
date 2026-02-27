"use client";

import { useState, useEffect } from "react";

interface Language {
  id:          number;
  name:        string;
  native_name: string;
  code:        string;
  is_active:   boolean;
}

const API      = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const inputCls = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500";

function StatusDot({ active }: { active: boolean }) {
  return <span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${active ? "bg-green-500" : "bg-gray-600"}`} />;
}

export default function LanguagesPage() {
  const [languages,   setLanguages]   = useState<Language[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState<string | null>(null);
  const [togglingId,  setTogglingId]  = useState<number | null>(null);
  const [editingId,   setEditingId]   = useState<number | null>(null);
  const [editName,    setEditName]    = useState("");
  const [editNative,  setEditNative]  = useState("");
  const [saving,      setSaving]      = useState(false);
  const [search,      setSearch]      = useState("");

  // Add form
  const [newName,    setNewName]    = useState("");
  const [newNative,  setNewNative]  = useState("");
  const [newCode,    setNewCode]    = useState("");
  const [adding,     setAdding]     = useState(false);

  useEffect(() => {
    fetch(`${API}/languages/all`)
      .then((r) => r.json())
      .then(setLanguages)
      .catch(() => setError("Failed to load languages"))
      .finally(() => setLoading(false));
  }, []);

  async function toggleLanguage(id: number, current: boolean) {
    setTogglingId(id); setError(null);
    try {
      const res = await fetch(`${API}/languages/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !current }),
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setLanguages((p) => p.map((x) => x.id === id ? { ...x, is_active: !current } : x));
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setTogglingId(null); }
  }

  async function saveEdit(id: number) {
    if (!editName.trim()) return;
    setSaving(true); setError(null);
    try {
      const res = await fetch(`${API}/languages/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName.trim(), native_name: editNative.trim() }),
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      setLanguages((p) => p.map((x) => x.id === id ? { ...x, name: editName.trim(), native_name: editNative.trim() } : x));
      setEditingId(null);
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setSaving(false); }
  }

  async function addLanguage(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newNative.trim() || !newCode.trim()) return;
    setAdding(true); setError(null);
    try {
      const res = await fetch(`${API}/languages`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), native_name: newNative.trim(), code: newCode.trim().toLowerCase() }),
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const created = await res.json();
      setLanguages((p) => [...p, created].sort((a, b) => a.name.localeCompare(b.name)));
      setNewName(""); setNewNative(""); setNewCode("");
    } catch (e: any) { setError(e.message ?? "Failed"); }
    finally { setAdding(false); }
  }

  const filtered = languages.filter((x) =>
    x.name.toLowerCase().includes(search.toLowerCase()) ||
    x.native_name.includes(search) ||
    x.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full gap-4">

      {/* Header */}
      <div className="flex-shrink-0">
        <h1 className="text-2xl font-bold text-white">Languages</h1>
        <p className="text-sm text-gray-500 mt-1">Manage medium of instruction languages · {languages.filter(x => x.is_active).length} active</p>
      </div>

      {error && (
        <div className="flex items-center justify-between px-4 py-3 bg-red-950 border border-red-800 text-red-400 text-sm rounded-lg flex-shrink-0">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-400 ml-4">✕</button>
        </div>
      )}

      <div className="flex flex-col bg-gray-900 border border-gray-800 rounded-lg overflow-hidden flex-1 min-h-0">
        {/* Search */}
        <div className="px-3 pt-3 pb-2 border-b border-gray-800 flex-shrink-0">
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, native script, or code..."
            className={`${inputCls} w-full`} />
        </div>

        {/* List */}
        <ul className="flex-1 overflow-y-auto divide-y divide-gray-800">
          {loading ? (
            <li className="flex items-center justify-center h-20 text-xs text-gray-600">Loading...</li>
          ) : filtered.length === 0 ? (
            <li className="flex items-center justify-center h-20 text-xs text-gray-600">No results.</li>
          ) : filtered.map((lang) => (
            <li key={lang.id} className="px-3 py-2.5 hover:bg-gray-800/50 transition-colors">
              {editingId === lang.id ? (
                <div className="flex items-center gap-1.5">
                  <input value={editName} onChange={(e) => setEditName(e.target.value)}
                    placeholder="English name" className={`${inputCls} w-32`}
                    onKeyDown={(e) => { if (e.key === "Enter") saveEdit(lang.id); if (e.key === "Escape") setEditingId(null); }} autoFocus />
                  <input value={editNative} onChange={(e) => setEditNative(e.target.value)}
                    placeholder="Native name" className={`${inputCls} w-32`}
                    onKeyDown={(e) => { if (e.key === "Enter") saveEdit(lang.id); if (e.key === "Escape") setEditingId(null); }} />
                  <button onClick={() => saveEdit(lang.id)} disabled={saving || !editName.trim()}
                    className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded transition-colors flex-shrink-0">
                    {saving ? "..." : "Save"}
                  </button>
                  <button onClick={() => setEditingId(null)} className="text-xs px-2 py-1 text-gray-500 hover:text-gray-300 transition-colors flex-shrink-0">✕</button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <StatusDot active={lang.is_active} />
                  <span className="text-xs text-gray-600 font-mono w-8 flex-shrink-0">{lang.code}</span>
                  <span className="text-sm text-gray-200 w-28 flex-shrink-0">{lang.name}</span>
                  <span className="text-sm text-gray-400 flex-1">{lang.native_name}</span>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button onClick={() => { setEditingId(lang.id); setEditName(lang.name); setEditNative(lang.native_name); }}
                      className="text-xs px-2 py-1 text-gray-600 hover:text-gray-300 border border-transparent hover:border-gray-700 rounded transition-colors">
                      Edit
                    </button>
                    <button onClick={() => toggleLanguage(lang.id, lang.is_active)} disabled={togglingId === lang.id}
                      className={`text-xs px-2 py-1 rounded border transition-colors disabled:opacity-40 ${
                        lang.is_active ? "border-red-800 text-red-400 hover:bg-red-950" : "border-green-800 text-green-400 hover:bg-green-950"
                      }`}>
                      {togglingId === lang.id ? "..." : lang.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>

        {/* Add form */}
        <div className="border-t border-gray-800 p-3 flex-shrink-0">
          <form onSubmit={addLanguage} className="flex gap-2">
            <input value={newName} onChange={(e) => setNewName(e.target.value)}
              placeholder="English name (e.g. Tamil)" className={`${inputCls} flex-1`} />
            <input value={newNative} onChange={(e) => setNewNative(e.target.value)}
              placeholder="Native name (e.g. தமிழ்)" className={`${inputCls} flex-1`} />
            <input value={newCode} onChange={(e) => setNewCode(e.target.value)}
              placeholder="Code (e.g. ta)" className={`${inputCls} w-20`} maxLength={10} />
            <button type="submit" disabled={adding || !newName.trim() || !newNative.trim() || !newCode.trim()}
              className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors flex-shrink-0">
              {adding ? "..." : "Add"}
            </button>
          </form>
        </div>
      </div>

    </div>
  );
}
