"use client";

import { useState, useEffect } from "react";

interface SyllabusAssignment {
  syllabus: {
    grade:   { name: string } | null;
    subject: { name: string };
  };
}

interface SchoolAssignment {
  id:     number;
  school: {
    name:     string;
    district: {
      name:  string;
      state: {
        name:    string;
        country: { name: string };
      };
    };
  } | null;
  teacher_syllabus_assignments: SyllabusAssignment[];
}

interface TeacherRow {
  id:         number;
  name:       string;
  email:      string;
  created_at: string;
  teacher_school_assignments: SchoolAssignment[];
}

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

/** Group syllabus assignments by grade name for a school assignment */
function groupByGrade(assignments: SyllabusAssignment[]): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const a of assignments) {
    const grade = a.syllabus.grade?.name ?? "Unassigned";
    if (!map[grade]) map[grade] = [];
    map[grade].push(a.syllabus.subject.name);
  }
  return map;
}

export default function TeachersPage() {
  const [teachers,    setTeachers]    = useState<TeacherRow[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState<string | null>(null);
  const [search,      setSearch]      = useState("");
  const [query,       setQuery]       = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    setLoading(true);
    const url = query
      ? `${API}/auth/teachers?email=${encodeURIComponent(query)}`
      : `${API}/auth/teachers`;
    fetch(url)
      .then((r) => r.json())
      .then((data) => {
        if (!Array.isArray(data)) throw new Error(data?.error ?? "Unexpected response");
        setTeachers(data);
      })
      .catch((e) => setError(e.message ?? "Failed to load teachers"))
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

  return (
    <div>
      <div className="mb-6 flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-white">Teachers</h1>
          <p className="text-gray-400 text-sm mt-1">
            {loading ? "Loading..." : `${teachers.length} teacher${teachers.length !== 1 ? "s" : ""}${query ? ` matching "${query}"` : ""}`}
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
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Email</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Name</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Schools</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium whitespace-nowrap">Joined</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-600 text-xs">Loading…</td>
              </tr>
            ) : teachers.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-600 text-xs">No teachers found</td>
              </tr>
            ) : teachers.map((t) => {
              const expanded     = expandedIds.has(t.id);
              const schoolCount  = t.teacher_school_assignments.length;

              return [
                <tr
                  key={`row-${t.id}`}
                  className="border-b border-gray-800/50 hover:bg-gray-800/20 transition-colors cursor-pointer"
                  onClick={() => toggleExpand(t.id)}
                >
                  <td className="px-3 py-3 text-gray-500">
                    <svg
                      className={`w-3.5 h-3.5 transition-transform ${expanded ? "rotate-90" : ""}`}
                      fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </td>
                  <td className="px-4 py-3 text-gray-200">{t.email}</td>
                  <td className="px-4 py-3 text-white font-medium whitespace-nowrap">{t.name}</td>
                  <td className="px-4 py-3">
                    {schoolCount === 0 ? (
                      <span className="text-gray-600">—</span>
                    ) : (
                      <span className="px-2 py-0.5 text-xs rounded-full bg-gray-800 border border-gray-700 text-gray-300">
                        {schoolCount} school{schoolCount !== 1 ? "s" : ""}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                    {new Date(t.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                  </td>
                </tr>,
                expanded && (
                  <tr key={`exp-${t.id}`} className="border-b border-gray-800/50 bg-gray-900/40">
                    <td />
                    <td colSpan={4} className="px-4 py-4">
                      {schoolCount === 0 ? (
                        <p className="text-gray-600 text-sm">No school assignments</p>
                      ) : (
                        <div className="space-y-4">
                          {t.teacher_school_assignments.map((sa) => {
                            const school   = sa.school;
                            const district = school?.district;
                            const state    = district?.state;
                            const country  = state?.country;
                            const byGrade  = groupByGrade(sa.teacher_syllabus_assignments);
                            const grades   = Object.keys(byGrade);

                            return (
                              <div key={sa.id}>
                                <p className="text-white font-medium text-sm">
                                  {school?.name ?? "Unknown School"}
                                  {district && (
                                    <span className="text-gray-500 font-normal">
                                      {" "}· {district.name}, {state?.name}, {country?.name}
                                    </span>
                                  )}
                                </p>
                                {grades.length === 0 ? (
                                  <p className="text-gray-600 text-xs mt-1 ml-3">No subjects assigned</p>
                                ) : (
                                  <div className="mt-1.5 ml-3 space-y-1.5">
                                    {grades.map((grade) => (
                                      <div key={grade} className="flex items-start gap-2">
                                        <span className="text-[11px] text-gray-500 whitespace-nowrap pt-0.5 min-w-[60px]">{grade}</span>
                                        <div className="flex flex-wrap gap-1">
                                          {byGrade[grade]!.map((sub) => (
                                            <span key={sub} className="px-2.5 py-0.5 text-xs rounded-md bg-blue-950/60 border border-blue-800/50 text-blue-300 font-medium">
                                              {sub}
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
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
