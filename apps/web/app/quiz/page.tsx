// DISABLED — Live Quiz Show Module
//
// This route lists all quiz shows and is only accessible to admins.
// When re-enabled, restore the implementation below which:
//   1. Requires Clerk authentication (redirects to /sign-in if not logged in)
//   2. Fetches the user's role from the API (/auth/role/:userId)
//   3. Redirects non-admins to the home page
//   4. Renders QuizHomeClient which lists all shows and allows creating new ones
import { notFound } from "next/navigation";
export default function QuizPage() { return notFound(); }

/*
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import QuizHomeClient from "./QuizHomeClient";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export default async function QuizPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  // Verify ADMIN role — non-admin users should not see the quiz management dashboard
  const res  = await fetch(`${API}/auth/role/${userId}`, { cache: "no-store" });
  const data = res.ok ? await res.json() : { role: null };
  if (data.role !== "ADMIN") redirect("/");

  return <QuizHomeClient />;
}
*/
