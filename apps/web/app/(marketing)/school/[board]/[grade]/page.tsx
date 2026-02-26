import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { BackgroundRippleEffect } from "@/components/ui/background-ripple-effect";
import { DottedGlowBackground } from "@/components/ui/dotted-glow-background";
import type { Metadata } from "next";

export const revalidate = 3600;

/* ─── Types ───────────────────────────────────────────────── */

type Subject = { slug: string; name: string };

/* ─── Data fetching ───────────────────────────────────────── */

async function getSubjects(boardSlug: string, gradeSlug: string): Promise<Subject[] | null> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  const res = await fetch(
    `${apiUrl}/academic/school/boards/${boardSlug}/grades/${gradeSlug}/subjects`,
    { next: { revalidate: 3600 } }
  );
  if (!res.ok) return null;
  return res.json();
}

/* ─── Metadata ────────────────────────────────────────────── */

export async function generateMetadata({
  params,
}: {
  params: { board: string; grade: string };
}): Promise<Metadata> {
  const boardName = params.board.toUpperCase().replace(/-/g, " ");
  const gradeName = params.grade
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    title: `${boardName} ${gradeName} — Subjects & Syllabus | OpenSchools`,
    description: `Browse all subjects for ${boardName} ${gradeName}. Access complete syllabi, study materials, and curriculum-aligned practice questions on OpenSchools.`,
  };
}

/* ─── Page ────────────────────────────────────────────────── */

export default async function GradePage({
  params,
}: {
  params: { board: string; grade: string };
}) {
  const { board: boardSlug, grade: gradeSlug } = params;
  const subjects = await getSubjects(boardSlug, gradeSlug);

  if (!subjects) notFound();

  const boardName = boardSlug.toUpperCase().replace(/-/g, " ");
  const gradeName = gradeSlug
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <main style={{ background: "#000", minHeight: "100vh", color: "#fff" }}>

      {/* ─── Hero ───────────────────────────────────────────── */}
      <section
        style={{
          position: "relative",
          minHeight: "46vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "6rem 1.5rem 4rem",
          overflow: "hidden",
          background: "#000",
        }}
      >
        <DottedGlowBackground
          gap={20}
          radius={1.5}
          color="rgba(147,197,253,0.7)"
          glowColor="rgba(96,165,250,0.95)"
          opacity={0.5}
          speedMin={0.3}
          speedMax={0.7}
          speedScale={0.6}
        />

        <div style={{ position: "relative", zIndex: 10, textAlign: "center", maxWidth: 720 }}>
          {/* Breadcrumb */}
          <nav style={{ marginBottom: "1.5rem" }}>
            <span style={{ color: "rgba(147,197,253,0.6)", fontSize: "0.85rem" }}>
              <Link href="/school" style={{ color: "rgba(96,165,250,0.8)", textDecoration: "none" }}>
                School
              </Link>
              {" / "}
              <Link href={`/school/${boardSlug}`} style={{ color: "rgba(96,165,250,0.8)", textDecoration: "none" }}>
                {boardName}
              </Link>
              {" / "}
              {gradeName}
            </span>
          </nav>

          <h1
            style={{
              fontSize: "clamp(2rem, 7vw, 3.75rem)",
              fontWeight: 800,
              lineHeight: 1.1,
              marginBottom: "1rem",
              background: "linear-gradient(135deg, #fff 0%, rgba(147,197,253,0.9) 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            {boardName} — {gradeName}
          </h1>

          <p style={{ fontSize: "1.1rem", color: "rgba(147,197,253,0.8)", lineHeight: 1.7 }}>
            Select a subject below to view the complete syllabus and start practising.
          </p>
        </div>
      </section>

      {/* ─── Subjects Grid ───────────────────────────────────── */}
      <section style={{ position: "relative", overflow: "hidden", background: "#000", padding: "4rem 1.5rem 6rem" }}>
        <BackgroundRippleEffect rows={14} cols={24} cellSize={52} />

        <div style={{ position: "relative", zIndex: 10, maxWidth: 1100, margin: "0 auto" }}>
          <h2
            style={{
              fontSize: "clamp(1.4rem, 3.5vw, 2rem)",
              fontWeight: 700,
              color: "#fff",
              marginBottom: "0.75rem",
            }}
          >
            Subjects
          </h2>
          <p style={{ color: "rgba(147,197,253,0.7)", marginBottom: "2.5rem", fontSize: "0.95rem" }}>
            {subjects.length} {subjects.length === 1 ? "subject" : "subjects"} available for {boardName} {gradeName}
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
              gap: "1.25rem",
            }}
          >
            {subjects.map((subject) => (
              <Link
                key={subject.slug}
                href={`/school/${boardSlug}/${gradeSlug}/${subject.slug}`}
                style={{ textDecoration: "none" }}
              >
                <div
                  style={{
                    background: "#000",
                    border: "1px solid rgba(37,99,235,0.25)",
                    borderRadius: "0.75rem",
                    padding: "1.75rem 1.5rem",
                    cursor: "pointer",
                    transition: "border-color 0.2s, background 0.2s",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "1rem",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.borderColor = "rgba(96,165,250,0.5)";
                    (e.currentTarget as HTMLElement).style.background = "rgba(37,99,235,0.08)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.borderColor = "rgba(37,99,235,0.25)";
                    (e.currentTarget as HTMLElement).style.background = "#000";
                  }}
                >
                  <div>
                    <p style={{ color: "rgba(147,197,253,0.6)", fontSize: "0.72rem", marginBottom: "0.35rem", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                      {gradeName}
                    </p>
                    <p style={{ color: "#fff", fontWeight: 600, fontSize: "1.05rem" }}>{subject.name}</p>
                  </div>
                  <ArrowRight size={16} color="rgba(96,165,250,0.6)" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA ─────────────────────────────────────────────── */}
      <section
        style={{
          background: "linear-gradient(to bottom, #000 0%, #030D1B 100%)",
          padding: "5rem 1.5rem",
          textAlign: "center",
        }}
      >
        <div style={{ maxWidth: 620, margin: "0 auto" }}>
          <h2 style={{ fontSize: "clamp(1.4rem, 4vw, 2rem)", fontWeight: 700, color: "#fff", marginBottom: "1rem" }}>
            Start practising {gradeName} today
          </h2>
          <p style={{ color: "rgba(147,197,253,0.75)", marginBottom: "2rem", fontSize: "1rem", lineHeight: 1.7 }}>
            Pick any subject above to access the full syllabus, chapter breakdowns, and curriculum-aligned practice questions.
          </p>
          <Link
            href="/sign-in"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.85rem 2rem",
              borderRadius: "0.5rem",
              fontWeight: 700,
              fontSize: "1rem",
              background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
              boxShadow: "0 0 32px rgba(37,99,235,0.5)",
              color: "#fff",
              textDecoration: "none",
            }}
          >
            Start Practising <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </main>
  );
}
