import PaperAnswerClient from "./PaperAnswerClient";
import type { Question } from "../../components/QuestionViewer";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

interface PaperData {
  token:      string;
  title:      string;
  subject:    string;
  class_name: string;
  questions:  Question[];
}

async function fetchPaper(token: string): Promise<PaperData | null> {
  try {
    const res = await fetch(`${API}/papers/marketing/${token}`, {
      next: { revalidate: 3600 }, // marketing papers don't change — cache 1 hour
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export default async function PaperAnswerPage({
  params,
  searchParams,
}: {
  params:       Promise<{ token: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { token }  = await params;
  const sp         = await searchParams;
  const initialPos = parseInt(sp.pos ?? "1", 10);
  const data       = await fetchPaper(token);

  return (
    <PaperAnswerClient
      token={token}
      initialPos={initialPos}
      initialQuestions={data?.questions ?? []}
      initialTitle={data?.title ?? ""}
      initialSubject={data?.subject ?? ""}
      initialError={data === null}
    />
  );
}
