"use client";

import { User } from "lucide-react";
import { useUser } from "@clerk/nextjs";

export default function ProfilePage() {
  const { user } = useUser();

  return (
    <div className="flex-1 p-6 md:p-10">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6 flex items-center gap-3">
          <div
            className="p-2.5 rounded-xl"
            style={{ background: "rgba(96,165,250,0.12)", border: "1px solid rgba(96,165,250,0.20)" }}
          >
            <User size={18} className="text-blue-400" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-[var(--foreground)]">Profile</h1>
            <p className="text-[12px] text-[var(--muted)] mt-0.5">Your account details</p>
          </div>
        </div>

        <div
          className="rounded-2xl p-6"
          style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
        >
          <div className="flex items-center gap-4">
            {user?.imageUrl ? (
              <img
                src={user.imageUrl}
                alt={user.fullName ?? "User"}
                className="w-14 h-14 rounded-full object-cover"
                style={{ border: "2px solid rgba(59,130,246,0.35)" }}
              />
            ) : (
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center bg-blue-600 text-white text-lg font-bold"
                style={{ border: "2px solid rgba(59,130,246,0.35)" }}
              >
                {((user?.firstName?.[0] ?? "") + (user?.lastName?.[0] ?? "")).toUpperCase() || "U"}
              </div>
            )}
            <div>
              <p className="text-sm font-semibold text-[var(--foreground)]">{user?.fullName ?? user?.username}</p>
              <p className="text-[12px] text-[var(--muted)] mt-0.5">{user?.primaryEmailAddress?.emailAddress}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
