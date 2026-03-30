import type { Metadata } from "next";
import PracticeClient from "./PracticeClient";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

type SyllabusMeta = {
  meta_title:       string | null;
  meta_description: string | null;
  board:            { name: string } | null;
  grade:            { name: string } | null;
  subject:          { name: string } | null;
};

async function getSyllabusMeta(id: number): Promise<SyllabusMeta | null> {
  try {
    const res = await fetch(`${API}/academic/syllabi/${id}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ syllabus?: string }>;
}): Promise<Metadata> {
  const { syllabus } = await searchParams;
  const syllabusId = syllabus ? parseInt(syllabus, 10) : NaN;

  if (!Number.isFinite(syllabusId) || syllabusId <= 0) {
    // No syllabus param — fall back to layout's generic title
    return {};
  }

  const s = await getSyllabusMeta(syllabusId);
  if (!s) return {};

  const qualifier = [s.board?.name, s.grade?.name, s.subject?.name]
    .filter(Boolean)
    .join(" ");

  const title =
    s.meta_title ||
    (qualifier ? `${qualifier} Practice Questions | OpenSchools` : "Practice | OpenSchools");

  const description =
    s.meta_description ||
    (qualifier
      ? `Practice ${qualifier} questions by chapter, marks, and question type. Free access on OpenSchools.`
      : "Practice questions by chapter, marks, and difficulty.");

  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
  };
}

export default function PracticePage() {
  return <PracticeClient />;
}
