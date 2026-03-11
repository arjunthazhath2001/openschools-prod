import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import QuizHomeClient from "./QuizHomeClient";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export default async function QuizPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const res  = await fetch(`${API}/auth/role/${userId}`, { cache: "no-store" });
  const data = res.ok ? await res.json() : { role: null };
  if (data.role !== "ADMIN") redirect("/");

  return <QuizHomeClient />;
}
