"use client";

import { useState, useEffect } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

interface Interest {
  id: number;
  created_at: string;
  user: { id: number; name: string; email: string };
  syllabus: { id: number; title: string; container_slug: string };
}

interface GroupedSyllabus {
  syllabusId: number;
  syllabusTitle: string;
  containerSlug: string;
  count: number;
  users: { id: number; name: string; email: string }[];
}

export default function InterestsPage() {
  const [rows, setRows] = useState<Interest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"by-subject" | "by-user">("by-subject");

  useEffect(() => {
    fetch(`${API}/interests/admin/all`)
      .then((r) => r.json())
      .then(setRows)
      .catch(() => setError("Failed to load interests"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = search
    ? rows.filter(
        (r) =>
          r.user.email.toLowerCase().includes(search.toLowerCase()) ||
          r.user.name.toLowerCase().includes(search.toLowerCase()) ||
          r.syllabus.title.toLowerCase().includes(search.toLowerCase())
      )
    : rows;

  // Group by syllabus
  const bySubject: GroupedSyllabus[] = Object.values(
    filtered.reduce<Record<number, GroupedSyllabus>>((acc, r) => {
      if (!acc[r.syllabus.id]) {
        acc[r.syllabus.id] = {
          syllabusId: r.syllabus.id,
          syllabusTitle: r.syllabus.title,
          containerSlug: r.syllabus.container_slug,
          count: 0,
          users: [],
        };
      }
      acc[r.syllabus.id].count++;
      acc[r.syllabus.id].users.push(r.user);
      return acc;
    }, {})
  ).sort((a, b) => b.count - a.count);

  // Group by user
  type UserGroup = { userId: number; name: string; email: string; subjects: { id: number; title: string }[] };
  const byUser: UserGroup[] = Object.values(
    filtered.reduce<Record<number, UserGroup>>((acc, r) => {
      if (!acc[r.user.id]) {
        acc[r.user.id] = { userId: r.user.id, name: r.user.name, email: r.user.email, subjects: [] };
      }
      acc[r.user.id].subjects.push({ id: r.syllabus.id, title: r.syllabus.title });
      return acc;
    }, {})
  ).sort((a, b) => b.subjects.length - a.subjects.length);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Subject Interests</h1>
        <p className="text-sm text-gray-400 mt-1">
          Students and teachers who requested free questions — {rows.length} total requests
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-3 items-center">
        <input
          type="text"
          placeholder="Search by name, email, or subject..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3 py-2 rounded-lg bg-gray-800 border border-gray-700 text-sm text-white placeholder-gray-500 w-72 focus:outline-none focus:border-blue-500"
        />
        <div className="flex gap-1 rounded-lg border border-gray-700 p-1">
          {(["by-subject", "by-user"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className="px-3 py-1.5 rounded-md text-xs font-medium transition-colors"
              style={
                view === v
                  ? { background: "#2563EB", color: "#fff" }
                  : { color: "rgba(255,255,255,0.5)" }
              }
            >
              {v === "by-subject" ? "By Subject" : "By User"}
            </button>
          ))}
        </div>
      </div>

      {loading && <p className="text-gray-400 text-sm">Loading…</p>}
      {error && <p className="text-red-400 text-sm">{error}</p>}

      {/* By-subject view */}
      {!loading && !error && view === "by-subject" && (
        <div className="space-y-3">
          {bySubject.map((s) => (
            <div key={s.syllabusId} className="rounded-xl border border-gray-800 bg-gray-900 p-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium text-white text-sm">{s.syllabusTitle}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{s.containerSlug}</p>
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  {s.count} request{s.count !== 1 ? "s" : ""}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {s.users.map((u) => (
                  <span
                    key={u.id}
                    className="px-2 py-0.5 rounded-full text-xs bg-gray-800 text-gray-300 border border-gray-700"
                    title={u.email}
                  >
                    {u.name}
                  </span>
                ))}
              </div>
            </div>
          ))}
          {bySubject.length === 0 && (
            <p className="text-gray-500 text-sm">No results found.</p>
          )}
        </div>
      )}

      {/* By-user view */}
      {!loading && !error && view === "by-user" && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="py-2 pr-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">User</th>
                <th className="py-2 pr-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Email</th>
                <th className="py-2 pr-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Subjects Requested</th>
                <th className="py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">#</th>
              </tr>
            </thead>
            <tbody>
              {byUser.map((u) => (
                <tr key={u.userId} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="py-3 pr-4 text-white font-medium">{u.name}</td>
                  <td className="py-3 pr-4 text-gray-400">{u.email}</td>
                  <td className="py-3 pr-4">
                    <div className="flex flex-wrap gap-1">
                      {u.subjects.map((s) => (
                        <span key={s.id} className="px-2 py-0.5 rounded-full text-xs bg-gray-800 text-gray-300 border border-gray-700">
                          {s.title}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 text-blue-400 font-bold">{u.subjects.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {byUser.length === 0 && (
            <p className="text-gray-500 text-sm pt-4">No results found.</p>
          )}
        </div>
      )}
    </div>
  );
}
