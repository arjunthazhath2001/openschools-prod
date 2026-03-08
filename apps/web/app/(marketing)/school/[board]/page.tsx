import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { BackgroundRippleEffect } from "@/components/ui/background-ripple-effect";
import { DottedGlowBackground } from "@/components/ui/dotted-glow-background";
import { CanvasText } from "@/components/ui/canvas-text";
import type { Metadata } from "next";

export const revalidate = 3600;

/* ─── Types ───────────────────────────────────────────────── */

type Subject = { slug: string; name: string };
type Grade   = { slug: string; name: string; subjects: Subject[] };

/* ─── Data fetching ───────────────────────────────────────── */

async function getSubjects(boardSlug: string, gradeSlug: string): Promise<Subject[]> {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
    const res = await fetch(
      `${apiUrl}/academic/school/boards/${boardSlug}/grades/${gradeSlug}/subjects`,
      { next: { revalidate: 3600 } }
    );
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

async function getBoardGrades(boardSlug: string): Promise<Grade[] | null> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  const res = await fetch(
    `${apiUrl}/academic/school/boards/${boardSlug}/grades`,
    { next: { revalidate: 3600 } }
  );
  if (!res.ok) return null;
  const grades: Omit<Grade, "subjects">[] = await res.json();
  const withSubjects = await Promise.all(
    grades.map(async (g) => ({ ...g, subjects: await getSubjects(boardSlug, g.slug) }))
  );
  return withSubjects;
}

/* ─── Metadata ────────────────────────────────────────────── */

export async function generateMetadata({
  params,
}: {
  params: { board: string };
}): Promise<Metadata> {
  const boardSlug = params.board;
  const boardName = boardSlug.toUpperCase().replace(/-/g, " ");
  return {
    title: `${boardName} — Classes & Subjects | OpenSchools`,
    description: `Browse all classes and subjects available under ${boardName}. Access syllabi, study materials, and practice questions on OpenSchools.`,
  };
}

/* ─── Page ────────────────────────────────────────────────── */

export default async function BoardPage({
  params,
}: {
  params: { board: string };
}) {
  const { board: boardSlug } = params;
  const grades = await getBoardGrades(boardSlug);

  if (!grades) notFound();

  const boardName = boardSlug.toUpperCase().replace(/-/g, " ");

  return (
    <main style={{ background: "#000", minHeight: "100vh", color: "#fff" }}>
      <style>{`.board-grade-card{background:#000;border:1px solid rgba(37,99,235,0.25)}.subject-pill:hover{background:rgba(37,99,235,0.15)!important;border-color:rgba(96,165,250,0.6)!important}`}</style>

      {/* ─── Hero ───────────────────────────────────────────── */}
      <section
        style={{
          position: "relative",
          minHeight: "52vh",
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
              {boardName}
            </span>
          </nav>

          <CanvasText
            text={boardName}
            className="text-5xl sm:text-6xl font-bold"
            style={{ display: "block", marginBottom: "1.25rem" }}
          />

          <p style={{ fontSize: "1.15rem", color: "rgba(147,197,253,0.85)", lineHeight: 1.7 }}>
            Browse all classes available under {boardName}. Select a class to view its subjects and syllabus.
          </p>

          <div style={{ marginTop: "2rem", display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
            <Link
              href="/sign-in"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.75rem 1.75rem",
                borderRadius: "0.5rem",
                fontWeight: 600,
                fontSize: "0.95rem",
                background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                boxShadow: "0 0 24px rgba(37,99,235,0.45)",
                color: "#fff",
                textDecoration: "none",
              }}
            >
              Start Practising <ArrowRight size={16} />
            </Link>
            <Link
              href="/school"
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "0.75rem 1.75rem",
                borderRadius: "0.5rem",
                fontWeight: 600,
                fontSize: "0.95rem",
                border: "1px solid rgba(96,165,250,0.35)",
                color: "rgba(147,197,253,0.9)",
                textDecoration: "none",
              }}
            >
              All Boards
            </Link>
          </div>
        </div>
      </section>

      {/* ─── Grades Grid ─────────────────────────────────────── */}
      <section style={{ position: "relative", overflow: "hidden", background: "#000", padding: "5rem 1.5rem 6rem" }}>
        <BackgroundRippleEffect rows={14} cols={24} cellSize={52} />

        <div style={{ position: "relative", zIndex: 10, maxWidth: 1100, margin: "0 auto" }}>
          <h2
            style={{
              fontSize: "clamp(1.6rem, 4vw, 2.25rem)",
              fontWeight: 700,
              color: "#fff",
              marginBottom: "0.75rem",
            }}
          >
            Choose a Class
          </h2>
          <p style={{ color: "rgba(147,197,253,0.75)", marginBottom: "3rem", fontSize: "1rem" }}>
            {grades.length} {grades.length === 1 ? "class" : "classes"} available under {boardName}
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {grades.map((grade) => (
              <div
                key={grade.slug}
                className="board-grade-card"
                style={{ borderRadius: "0.75rem", padding: "1.5rem" }}
              >
                <p style={{ color: "rgba(147,197,253,0.6)", fontSize: "0.72rem", marginBottom: "0.5rem", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  {boardName}
                </p>
                <p style={{ color: "#fff", fontWeight: 700, fontSize: "1.05rem", marginBottom: "1rem" }}>
                  {grade.name}
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem" }}>
                  {grade.subjects.map((subject) => (
                    <Link
                      key={subject.slug}
                      href={`/school/${boardSlug}/${grade.slug}/${subject.slug}`}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.35rem",
                        padding: "0.45rem 1rem",
                        borderRadius: "999px",
                        border: "1px solid rgba(37,99,235,0.4)",
                        color: "rgba(147,197,253,0.9)",
                        fontSize: "0.85rem",
                        fontWeight: 500,
                        textDecoration: "none",
                        transition: "background 0.15s, border-color 0.15s",
                      }}
                      className="subject-pill"
                    >
                      {subject.name} <ArrowRight size={12} />
                    </Link>
                  ))}
                </div>
              </div>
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
          <h2 style={{ fontSize: "clamp(1.5rem, 4vw, 2.25rem)", fontWeight: 700, color: "#fff", marginBottom: "1rem" }}>
            Ready to practise?
          </h2>
          <p style={{ color: "rgba(147,197,253,0.75)", marginBottom: "2rem", fontSize: "1rem", lineHeight: 1.7 }}>
            Select a class above, pick your subject, and start practising with curriculum-aligned questions on OpenSchools.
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
