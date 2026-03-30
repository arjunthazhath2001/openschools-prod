import type { Metadata } from "next";

export const metadata: Metadata = { robots: { index: false } };

export default function ExamPage({
  params,
}: {
  params: { exam: string };
}) {
  return <div>{params.exam}</div>;
}
