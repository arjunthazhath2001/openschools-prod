"use client";

import { useEffect, useRef } from "react";
import { useUser } from "@clerk/nextjs";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export default function UserSync() {
  const { isSignedIn, isLoaded, user } = useUser();
  const hasSynced = useRef(false);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user || hasSynced.current) return;
    hasSynced.current = true;

    const payload = {
      clerk_user_id: user.id,
      name:  user.fullName ?? user.firstName ?? user.username ?? user.primaryEmailAddress?.emailAddress?.split("@")[0] ?? "User",
      email: user.primaryEmailAddress?.emailAddress ?? "",
    };

    fetch(`${API}/auth/sync`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(payload),
    })
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          console.error("[UserSync] failed:", res.status, body);
          hasSynced.current = false;
          return;
        }
        const dbUser = await res.json();
        // Persist so pages that mount after this event fires can still read it
        localStorage.setItem("openschools_user", JSON.stringify(dbUser));
        // Broadcast DB user data (including onboarding_complete) to the rest of the app
        window.dispatchEvent(new CustomEvent("usersync", { detail: dbUser }));
      })
      .catch((err) => {
        console.error("[UserSync] network error:", err);
        hasSynced.current = false;
      });
  }, [isLoaded, isSignedIn, user]);

  return null;
}
