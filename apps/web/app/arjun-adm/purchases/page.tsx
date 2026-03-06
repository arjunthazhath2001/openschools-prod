"use client";

import { useState, useEffect } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

interface Subscription {
  id:                  number;
  plan_type:           "SINGLE" | "ALL";
  syllabus_id:         number | null;
  expiry_date:         string;
  is_active:           boolean;
  razorpay_order_id:   string | null;
  razorpay_payment_id: string | null;
  customer_phone:      string | null;
  created_at:          string;
  user:    { id: number; name: string | null; email: string };
  syllabus: { id: number; title: string } | null;
}

const AMOUNT: Record<string, string> = { SINGLE: "₹100", ALL: "₹499" };

export default function PurchasesPage() {
  const [subs,    setSubs]    = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);
  const [search,  setSearch]  = useState("");

  useEffect(() => {
    fetch(`${API}/subscriptions/admin/all`)
      .then((r) => r.json())
      .then(setSubs)
      .catch(() => setError("Failed to load purchases"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = search
    ? subs.filter((s) =>
        s.user.email.toLowerCase().includes(search.toLowerCase()) ||
        (s.user.name ?? "").toLowerCase().includes(search.toLowerCase()) ||
        (s.customer_phone ?? "").includes(search) ||
        (s.syllabus?.title ?? "").toLowerCase().includes(search.toLowerCase())
      )
    : subs;

  const totalRevenue = subs.reduce((acc, s) => acc + (s.plan_type === "ALL" ? 499 : 100), 0);
  const activeCount  = subs.filter((s) => s.is_active && new Date(s.expiry_date) > new Date()).length;

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex-shrink-0 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Purchases</h1>
          <p className="text-sm text-gray-500 mt-1">All subscription payments</p>
        </div>
        <div className="flex items-center gap-6 text-right">
          <div>
            <p className="text-xs text-gray-500">Total Revenue</p>
            <p className="text-xl font-bold text-green-400">₹{totalRevenue.toLocaleString("en-IN")}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Active Subscriptions</p>
            <p className="text-xl font-bold text-blue-400">{activeCount}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Total Purchases</p>
            <p className="text-xl font-bold text-white">{subs.length}</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 bg-red-950 border border-red-800 text-red-400 text-sm rounded-lg flex-shrink-0">
          {error}
        </div>
      )}

      <div className="flex-shrink-0">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email, phone or subject..."
          className="bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-sm text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500 w-80"
        />
      </div>

      <div className="flex flex-col flex-1 min-h-0 bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
        <div className="flex-1 overflow-auto">
          {loading ? (
            <p className="text-xs text-gray-600 p-4">Loading...</p>
          ) : filtered.length === 0 ? (
            <p className="text-xs text-gray-600 p-4">No purchases found.</p>
          ) : (
            <table className="w-full min-w-max">
              <thead>
                <tr className="border-b border-gray-800 bg-gray-800/30">
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">ID</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">User</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Phone</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Plan</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Amount</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Subject</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Purchased</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Expires</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Status</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Payment ID</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => {
                  const expired = new Date(s.expiry_date) < new Date();
                  const active  = s.is_active && !expired;
                  return (
                    <tr key={s.id} className="border-b border-gray-800 hover:bg-gray-800/30 transition-colors">
                      <td className="px-4 py-3 text-xs text-gray-500 font-mono">{s.id}</td>
                      <td className="px-4 py-3">
                        <div className="text-xs text-gray-200">{s.user.name ?? "—"}</div>
                        <div className="text-xs text-gray-500 font-mono">{s.user.email}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400">{s.customer_phone ?? "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-1.5 py-0.5 rounded border font-medium ${
                          s.plan_type === "ALL"
                            ? "border-purple-800 text-purple-300 bg-purple-900/30"
                            : "border-blue-800 text-blue-300 bg-blue-900/30"
                        }`}>
                          {s.plan_type === "ALL" ? "All Subjects" : "Single Subject"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-green-400 font-semibold">{AMOUNT[s.plan_type]}</td>
                      <td className="px-4 py-3 text-xs text-gray-400 max-w-[160px] truncate">
                        {s.syllabus?.title ?? (s.plan_type === "ALL" ? "All Subjects" : "—")}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">
                        {new Date(s.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">
                        {new Date(s.expiry_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-1.5 py-0.5 rounded border ${
                          active
                            ? "border-green-800 text-green-400"
                            : expired
                            ? "border-orange-800 text-orange-400"
                            : "border-gray-700 text-gray-500"
                        }`}>
                          {active ? "Active" : expired ? "Expired" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600 font-mono truncate max-w-[140px]">
                        {s.razorpay_payment_id ?? "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
