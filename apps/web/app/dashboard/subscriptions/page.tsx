"use client";

import { CreditCard } from "lucide-react";

export default function SubscriptionsPage() {
  return (
    <div className="flex-1 p-6 md:p-10">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6 flex items-center gap-3">
          <div
            className="p-2.5 rounded-xl"
            style={{ background: "rgba(52,211,153,0.12)", border: "1px solid rgba(52,211,153,0.20)" }}
          >
            <CreditCard size={18} className="text-emerald-400" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-[var(--foreground)]">Subscriptions</h1>
            <p className="text-[12px] text-[var(--muted)] mt-0.5">Manage your plan and billing</p>
          </div>
        </div>

        <div
          className="rounded-2xl p-12 flex flex-col items-center justify-center text-center"
          style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
        >
          <CreditCard size={36} className="text-emerald-400 opacity-30 mb-3" />
          <p className="text-sm font-medium text-[var(--foreground)]">Coming soon</p>
          <p className="text-[12px] text-[var(--muted)] mt-1">Subscription management is on its way!</p>
        </div>
      </div>
    </div>
  );
}
