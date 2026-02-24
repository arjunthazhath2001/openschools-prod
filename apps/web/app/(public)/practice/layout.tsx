import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Practice | OpenSchools",
  description: "Practice questions by chapter, marks, and difficulty.",
};

export default function PracticeLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
