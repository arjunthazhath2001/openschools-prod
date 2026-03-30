"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

type Question = { id: number };

export default function SharedQuestionClient({ question }: { question: Question }) {
  const router = useRouter();

  useEffect(() => {
    router.replace(`/practice?q=${question.id}`);
  }, [question.id, router]);

  return null;
}
