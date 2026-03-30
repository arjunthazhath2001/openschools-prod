"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

type Question = { id: number; syllabus_id?: number | null };

export default function SharedQuestionClient({ question }: { question: Question }) {
  const router = useRouter();

  useEffect(() => {
    const url = question.syllabus_id
      ? `/practice?q=${question.id}&syllabus=${question.syllabus_id}`
      : `/practice?q=${question.id}`;
    router.replace(url);
  }, [question.id, question.syllabus_id, router]);

  return null;
}
