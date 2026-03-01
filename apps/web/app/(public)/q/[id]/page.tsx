import { notFound } from "next/navigation";
import type { Metadata } from "next";
import SharedQuestionClient from "./SharedQuestionClient";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://openschools.space";

async function fetchQuestion(id: string) {
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return null;
  try {
    const res = await fetch(`${API}/questions/${n}`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const q = await fetchQuestion(id);
  const title = q
    ? `${q.question_text.replace(/[#*`]/g, "").slice(0, 80).trim()}… | OpenSchools`
    : "Question | OpenSchools";
  const description = q
    ? q.question_text.replace(/[#*`]/g, "").slice(0, 160).trim()
    : "Practice questions on OpenSchools";

  return {
    title,
    description,
    openGraph: {
      title: "Check this question on OpenSchools",
      description,
      url: `${APP_URL}/q/${id}`,
      siteName: "OpenSchools",
    },
    twitter: {
      card: "summary",
      title: "Check this question on OpenSchools",
      description,
    },
  };
}

export default async function SharedQuestionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const question = await fetchQuestion(id);
  if (!question) notFound();
  return <SharedQuestionClient question={question} />;
}
