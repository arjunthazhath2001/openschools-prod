import type { Metadata } from "next";
import Navbar from "@/app/(marketing)/components/Navbar";

export const metadata: Metadata = {
  title: "Blog | OpenSchools",
  description:
    "Insights, guides, and updates from OpenSchools — covering exam prep, board strategies, question bank tips, and more.",
};

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      {children}
    </>
  );
}
