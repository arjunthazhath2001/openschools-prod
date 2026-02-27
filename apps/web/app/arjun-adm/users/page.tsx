"use client";

import { useState, useEffect } from "react";

interface User {
  id: number;
  name: string;
  email: string;
  username: string;
  role: string;
  created_at: string;
}

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const ROLES = ["STUDENT", "TEACHER", "ADMIN"] as const;

const roleColor = (role: string) => {
  if (role === "ADMIN")   return "bg-red-900/40 text-red-300 border-red-800";
  if (role === "TEACHER") return "bg-blue-900/40 text-blue-300 border-blue-800";
  return "bg-gray-800 text-gray-400 border-gray-700";
};

export default function UsersPage() {
  const [users,    setUsers]    = useState<User[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);

  useEffect(() => {
    fetch(`${API}/auth/users`)
      .then((r) => r.json())
      .then((data) => {
        if (!Array.isArray(data)) throw new Error(data?.error ?? "Unexpected response");
        setUsers(data);
      })
      .catch((e) => setError(e.message ?? "Failed to load users"))
      .finally(() => setLoading(false));
  }, []);

  async function changeRole(user: User, role: string) {
    if (role === user.role) return;
    setSavingId(user.id);
    try {
      const res = await fetch(`${API}/auth/users/${user.id}`, {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ role }),
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const updated: User = await res.json();
      setUsers((p) => p.map((u) => u.id === updated.id ? updated : u));
    } catch {
      setError("Failed to update role");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Users</h1>
        <p className="text-gray-400 text-sm mt-1">
          {loading ? "Loading..." : `${users.length} total`}
        </p>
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
              <th className="text-left px-4 py-3 text-gray-400 font-medium">ID</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Name</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Email</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Username</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Joined</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Role</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-600 text-xs">Loading...</td>
              </tr>
            ) : users.map((user) => (
              <tr key={user.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                <td className="px-4 py-3 text-gray-500 font-mono text-xs">{user.id}</td>
                <td className="px-4 py-3 text-white font-medium">{user.name}</td>
                <td className="px-4 py-3 text-gray-300">{user.email}</td>
                <td className="px-4 py-3 text-gray-400 font-mono text-xs">{user.username}</td>
                <td className="px-4 py-3 text-gray-500 text-xs">{new Date(user.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</td>
                <td className="px-4 py-3">
                  <select
                    value={user.role}
                    disabled={savingId === user.id}
                    onChange={(e) => changeRole(user, e.target.value)}
                    className={`px-2 py-0.5 rounded-full text-xs font-semibold border bg-transparent cursor-pointer disabled:opacity-50 ${roleColor(user.role)}`}
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r} className="bg-gray-900 text-gray-100">{r}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
