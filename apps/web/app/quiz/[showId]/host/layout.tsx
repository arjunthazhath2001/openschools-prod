// DISABLED — Live Quiz Show Module
//
// When the module is re-enabled, restore the commented-out implementation below.
// It guards the entire /quiz/[showId]/host/* subtree behind Clerk auth + an
// ADMIN role check, so only admin users can reach the host panel.
// The current passthrough layout lets developers access the panel without auth.
export default function HostLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

/*
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export default async function HostLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  // Verify the logged-in user has the ADMIN role before rendering the host panel.
  // cache: "no-store" ensures we always get the latest role, not a stale cached value.
  const res  = await fetch(`${API}/auth/role/${userId}`, { cache: "no-store" });
  const data = res.ok ? await res.json() : { role: null };
  if (data.role !== "ADMIN") redirect("/");

  return <>{children}</>;
}
*/
