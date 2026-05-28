"use client";

import { useState, useEffect } from "react";

interface StudentRow {
  id:         number;
  name:       string;
  email:      string;
  created_at: string;
  student_profile: {
    grade: { name: string } | null;
    school: {
      name:     string;
      board:    { name: string } | null;
      district: {
        name:  string;
        state: {
          name:    string;
          country: { name: string };
        };
      };
    } | null;
    student_syllabi: { syllabus: { subject: { name: string } } }[];
  } | null;
}

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export default function StudentsPage() {
  const [students,    setStudents]    = useState<StudentRow[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState<string | null>(null);
  const [search,      setSearch]      = useState("");
  const [query,       setQuery]       = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const [deleting,    setDeleting]    = useState<Set<number>>(new Set());

  useEffect(() => {
    setLoading(true);
    const url = query
      ? `${API}/auth/students?email=${encodeURIComponent(query)}`
      : `${API}/auth/students`;
    fetch(url)
      .then((r) => r.json())
      .then((data) => {
        if (!Array.isArray(data)) throw new Error(data?.error ?? "Unexpected response");
        setStudents(data);
      })
      .catch((e) => setError(e.message ?? "Failed to load students"))
      .finally(() => setLoading(false));
  }, [query]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setQuery(search.trim());
  }

  function handleClear() {
    setSearch("");
    setQuery("");
  }

  function toggleExpand(id: number) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function handleDelete(e: React.MouseEvent, id: number) {
    e.stopPropagation(); // don't expand/collapse the row
    if (!confirm("Delete this student and ALL their data permanently? This cannot be undone.")) return;
    setDeleting((prev) => new Set(prev).add(id));
    try {
      const res = await fetch(`${API}/auth/users/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as any)?.error ?? "Delete failed");
      }
      setStudents((prev) => prev.filter((s) => s.id !== id));
      setExpandedIds((prev) => { const next = new Set(prev); next.delete(id); return next; });
    } catch (err: any) {
      setError(err.message ?? "Failed to delete student");
    } finally {
      setDeleting((prev) => { const next = new Set(prev); next.delete(id); return next; });
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-white">Students</h1>
          <p className="text-gray-400 text-sm mt-1">
            {loading ? "Loading..." : `${students.length} student${students.length !== 1 ? "s" : ""}${query ? ` matching "${query}"` : ""}`}
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by email…"
            className="w-64 px-3 py-2 text-sm bg-gray-800 border border-gray-700 text-white rounded-lg placeholder-gray-500 focus:outline-none focus:border-blue-600"
          />
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors"
          >
            Search
          </button>
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="px-3 py-2 text-sm text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
            >
              Clear
            </button>
          )}
        </form>
      </div>

      {error && (
        <div className="flex items-center justify-between px-4 py-3 mb-4 bg-red-950 border border-red-800 text-red-400 text-sm rounded-lg">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-400 ml-4">✕</button>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-gray-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800 bg-gray-900/50">
              <th className="w-8 px-3 py-3" />
              <th className="text-left px-4 py-3 text-gray-400 font-medium whitespace-nowrap">Email</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium whitespace-nowrap">Name</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium whitespace-nowrap">School</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium whitespace-nowrap">District</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium whitespace-nowrap">State</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium whitespace-nowrap">Country</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium whitespace-nowrap">Joined</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-gray-600 text-xs">Loading…</td>
              </tr>
            ) : students.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-gray-600 text-xs">No students found</td>
              </tr>
            ) : students.map((s) => {
              const profile  = s.student_profile;
              const school   = profile?.school ?? null;
              const district = school?.district ?? null;
              const state    = district?.state ?? null;
              const country  = state?.country ?? null;
              const grade    = profile?.grade?.name ?? null;
              const board    = school?.board?.name ?? null;
              const subjects = profile?.student_syllabi.map((ss) => ss.syllabus.subject.name) ?? [];
              const expanded = expandedIds.has(s.id);

              return [
                <tr
                  key={`row-${s.id}`}
                  className="border-b border-gray-800/50 hover:bg-gray-800/20 transition-colors cursor-pointer"
                  onClick={() => toggleExpand(s.id)}
                >
                  <td className="px-3 py-3 text-gray-500">
                    <svg
                      className={`w-3.5 h-3.5 transition-transform ${expanded ? "rotate-90" : ""}`}
                      fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </td>
                  <td className="px-4 py-3 text-gray-200">{s.email}</td>
                  <td className="px-4 py-3 text-white font-medium whitespace-nowrap">{s.name}</td>
                  <td className="px-4 py-3 text-gray-300">{school?.name ?? <span className="text-gray-600">—</span>}</td>
                  <td className="px-4 py-3 text-gray-400 whitespace-nowrap">{district?.name ?? <span className="text-gray-600">—</span>}</td>
                  <td className="px-4 py-3 text-gray-400 whitespace-nowrap">{state?.name ?? <span className="text-gray-600">—</span>}</td>
                  <td className="px-4 py-3 text-gray-400 whitespace-nowrap">{country?.name ?? <span className="text-gray-600">—</span>}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                    {new Date(s.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={(e) => handleDelete(e, s.id)}
                      disabled={deleting.has(s.id)}
                      className="px-2.5 py-1 text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-950/50 border border-red-900/50 hover:border-red-800 rounded transition-colors disabled:opacity-40 whitespace-nowrap"
                    >
                      {deleting.has(s.id) ? "Deleting…" : "Delete"}
                    </button>
                  </td>
                </tr>,
                expanded && (
                  <tr key={`exp-${s.id}`} className="border-b border-gray-800/50 bg-gray-900/40">
                    <td />
                    <td colSpan={8} className="px-4 py-3">
                      <div className="flex flex-wrap items-start gap-6">
                        <div>
                          <p className="text-[11px] text-gray-500 uppercase tracking-wider font-semibold mb-1">Grade</p>
                          <span className="text-gray-200 text-sm">{grade ?? <span className="text-gray-600">—</span>}</span>
                        </div>
                        <div>
                          <p className="text-[11px] text-gray-500 uppercase tracking-wider font-semibold mb-1">Board</p>
                          <span className="text-gray-200 text-sm">{board ?? <span className="text-gray-600">—</span>}</span>
                        </div>
                        <div>
                          <p className="text-[11px] text-gray-500 uppercase tracking-wider font-semibold mb-1.5">Subjects</p>
                          {subjects.length === 0 ? (
                            <span className="text-gray-600 text-sm">—</span>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {subjects.map((sub) => (
                                <span key={sub} className="px-2.5 py-1 text-xs rounded-md bg-blue-950/60 border border-blue-800/50 text-blue-300 font-medium">
                                  {sub}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ),
              ];
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
