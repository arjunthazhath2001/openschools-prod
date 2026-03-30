import type { Metadata } from "next";

export const metadata: Metadata = { robots: { index: false } };

export default function UniversityPage({
  params,
}: {
  params: { university: string };
}) {
  return <div>{params.university}</div>;
}
