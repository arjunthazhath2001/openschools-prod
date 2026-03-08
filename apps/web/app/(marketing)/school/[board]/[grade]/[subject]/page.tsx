import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, ChevronRight } from "lucide-react";
import { BackgroundRippleEffect } from "@/components/ui/background-ripple-effect";
import { DottedGlowBackground } from "@/components/ui/dotted-glow-background";
import type { Metadata } from "next";

export const revalidate = 86400;

/* ─── Types ───────────────────────────────────────────────── */

type Subtopic = { id: number; name: string };
type Chapter  = { id: number; name: string; subtopics: Subtopic[] };
type Unit     = { id: number; name: string; chapters: Chapter[] };

type SyllabusDetail = {
  container_slug:   string;
  title:            string;
  meta_title:       string;
  meta_description: string;
  content:          string;
  board:   { name: string; slug: string };
  grade:   { name: string; slug: string };
  subject: { name: string; slug: string };
  units:   Unit[];
};

/* ─── Data fetching ───────────────────────────────────────── */

async function getSyllabus(
  boardSlug: string,
  gradeSlug: string,
  subjectSlug: string
): Promise<SyllabusDetail | null> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  const res = await fetch(
    `${apiUrl}/academic/school/boards/${boardSlug}/grades/${gradeSlug}/subjects/${subjectSlug}`,
    { next: { revalidate: 86400 } }
  );
  if (!res.ok) return null;
  return res.json();
}

/* ─── Metadata ────────────────────────────────────────────── */

export async function generateMetadata({
  params,
}: {
  params: { board: string; grade: string; subject: string };
}): Promise<Metadata> {
  const syllabus = await getSyllabus(params.board, params.grade, params.subject);
  if (!syllabus) return { title: "Syllabus not found | OpenSchools" };
  return {
    title: syllabus.meta_title || `${syllabus.title} | OpenSchools`,
    description: syllabus.meta_description,
  };
}

/* ─── Page ────────────────────────────────────────────────── */

export default async function SchoolSubjectPage({
  params,
}: {
  params: { board: string; grade: string; subject: string };
}) {
  const { board: boardSlug, grade: gradeSlug, subject: subjectSlug } = params;
  const syllabus = await getSyllabus(boardSlug, gradeSlug, subjectSlug);

  if (!syllabus) notFound();

  const boardName   = syllabus.board.name;
  const gradeName   = syllabus.grade.name;
  const subjectName = syllabus.subject.name;

  const totalChapters = syllabus.units.reduce((sum, u) => sum + u.chapters.length, 0);
  const totalSubtopics = syllabus.units.reduce(
    (sum, u) => sum + u.chapters.reduce((cs, c) => cs + c.subtopics.length, 0),
    0
  );

  return (
    <main style={{ background: "#000", minHeight: "100vh", color: "#fff" }}>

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

        <div style={{ position: "relative", zIndex: 10, textAlign: "center", maxWidth: 760 }}>
          {/* Breadcrumb */}
          <nav style={{ marginBottom: "1.5rem" }}>
            <span style={{ color: "rgba(147,197,253,0.6)", fontSize: "0.82rem" }}>
              <Link href="/school" style={{ color: "rgba(96,165,250,0.8)", textDecoration: "none" }}>School</Link>
              {" / "}
              <Link href={`/school/${boardSlug}`} style={{ color: "rgba(96,165,250,0.8)", textDecoration: "none" }}>{boardName}</Link>
              {" / "}
              <Link href={`/school/${boardSlug}/${gradeSlug}`} style={{ color: "rgba(96,165,250,0.8)", textDecoration: "none" }}>{gradeName}</Link>
              {" / "}
              {subjectName}
            </span>
          </nav>

          {/* Board + Grade badges */}
          <div style={{ display: "flex", gap: "0.5rem", justifyContent: "center", marginBottom: "1.25rem", flexWrap: "wrap" }}>
            {[boardName, gradeName].map((label) => (
              <span
                key={label}
                style={{
                  padding: "0.3rem 0.85rem",
                  borderRadius: "999px",
                  border: "1px solid rgba(37,99,235,0.4)",
                  color: "rgba(147,197,253,0.85)",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                  letterSpacing: "0.04em",
                }}
              >
                {label}
              </span>
            ))}
          </div>

          <h1
            style={{
              fontSize: "clamp(2.25rem, 7vw, 4rem)",
              fontWeight: 800,
              lineHeight: 1.1,
              marginBottom: "1.25rem",
              background: "linear-gradient(135deg, #fff 0%, rgba(147,197,253,0.9) 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            {subjectName}
          </h1>

          {/* Quick stats */}
          <div style={{ display: "flex", gap: "2rem", justifyContent: "center", flexWrap: "wrap", marginBottom: "2rem" }}>
            {[
              { value: syllabus.units.length, label: "Units" },
              { value: totalChapters,         label: "Chapters" },
              { value: totalSubtopics,        label: "Subtopics" },
            ].map(({ value, label }) => (
              <div key={label} style={{ textAlign: "center" }}>
                <p style={{ fontSize: "1.75rem", fontWeight: 800, color: "#60A5FA" }}>{value}</p>
                <p style={{ fontSize: "0.78rem", color: "rgba(147,197,253,0.65)", textTransform: "uppercase", letterSpacing: "0.07em" }}>{label}</p>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
            <Link
              href="/sign-in"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.8rem 1.75rem",
                borderRadius: "0.5rem",
                fontWeight: 700,
                fontSize: "0.95rem",
                background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                boxShadow: "0 0 24px rgba(37,99,235,0.45)",
                color: "#fff",
                textDecoration: "none",
              }}
            >
              Start Practising <ArrowRight size={16} />
            </Link>
            {syllabus.container_slug && (
              <Link
                href={`/learn/${syllabus.container_slug}`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  padding: "0.8rem 1.75rem",
                  borderRadius: "0.5rem",
                  fontWeight: 600,
                  fontSize: "0.95rem",
                  border: "1px solid rgba(96,165,250,0.4)",
                  color: "rgba(147,197,253,0.9)",
                  textDecoration: "none",
                }}
              >
                Study Guide & Important Questions <ArrowRight size={16} />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* ─── Syllabus Overview ───────────────────────────────── */}
      {syllabus.content && (
        <section style={{ position: "relative", overflow: "hidden", background: "#000", padding: "4rem 1.5rem" }}>
          <BackgroundRippleEffect rows={12} cols={22} cellSize={52} />

          <div style={{ position: "relative", zIndex: 10, maxWidth: 860, margin: "0 auto" }}>
            <h2 style={{ fontSize: "1.5rem", fontWeight: 700, color: "#fff", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <BookOpen size={22} color="#60A5FA" /> Syllabus Overview
            </h2>
            <div
              style={{
                background: "rgba(37,99,235,0.06)",
                border: "1px solid rgba(37,99,235,0.2)",
                borderRadius: "0.75rem",
                padding: "2rem",
                color: "rgba(147,197,253,0.85)",
                lineHeight: 1.8,
                fontSize: "0.97rem",
                whiteSpace: "pre-wrap",
              }}
            >
              {syllabus.content}
            </div>
          </div>
        </section>
      )}

      {/* ─── Units & Chapters ────────────────────────────────── */}
      {syllabus.units.length > 0 && (
        <section style={{ position: "relative", overflow: "hidden", background: "#000", padding: "4rem 1.5rem 5rem" }}>
          <BackgroundRippleEffect rows={syllabus.units.length * 5 + 6} cols={24} cellSize={52} />

          <div style={{ position: "relative", zIndex: 10, maxWidth: 860, margin: "0 auto" }}>
            <h2 style={{ fontSize: "1.5rem", fontWeight: 700, color: "#fff", marginBottom: "2rem" }}>
              Units & Chapters
            </h2>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              {syllabus.units.map((unit, ui) => (
                <div
                  key={unit.id}
                  style={{
                    background: "#000",
                    border: "1px solid rgba(37,99,235,0.25)",
                    borderRadius: "0.75rem",
                    overflow: "hidden",
                  }}
                >
                  {/* Unit header */}
                  <div
                    style={{
                      padding: "1.1rem 1.5rem",
                      borderBottom: unit.chapters.length ? "1px solid rgba(37,99,235,0.18)" : "none",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.85rem",
                      background: "rgba(37,99,235,0.06)",
                    }}
                  >
                    <span
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: "50%",
                        background: "rgba(37,99,235,0.2)",
                        border: "1px solid rgba(96,165,250,0.35)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        color: "#60A5FA",
                        flexShrink: 0,
                      }}
                    >
                      {ui + 1}
                    </span>
                    <p style={{ color: "#fff", fontWeight: 600, fontSize: "0.97rem" }}>{unit.name}</p>
                    <span style={{ marginLeft: "auto", color: "rgba(147,197,253,0.5)", fontSize: "0.78rem" }}>
                      {unit.chapters.length} chapter{unit.chapters.length !== 1 ? "s" : ""}
                    </span>
                  </div>

                  {/* Chapters */}
                  {unit.chapters.map((chapter, ci) => (
                    <div
                      key={chapter.id}
                      style={{
                        padding: "0.85rem 1.5rem 0.85rem 3.75rem",
                        borderBottom: ci < unit.chapters.length - 1 ? "1px solid rgba(37,99,235,0.1)" : "none",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem" }}>
                        <ChevronRight size={14} color="rgba(96,165,250,0.5)" style={{ marginTop: 3, flexShrink: 0 }} />
                        <div>
                          <p style={{ color: "rgba(255,255,255,0.85)", fontSize: "0.9rem", marginBottom: chapter.subtopics.length ? "0.4rem" : 0 }}>
                            {chapter.name}
                          </p>
                          {chapter.subtopics.length > 0 && (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "0.4rem" }}>
                              {chapter.subtopics.map((st) => (
                                <span
                                  key={st.id}
                                  style={{
                                    padding: "0.2rem 0.6rem",
                                    borderRadius: "999px",
                                    background: "rgba(37,99,235,0.12)",
                                    border: "1px solid rgba(37,99,235,0.25)",
                                    color: "rgba(147,197,253,0.75)",
                                    fontSize: "0.72rem",
                                  }}
                                >
                                  {st.name}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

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
            Ready to practise {subjectName}?
          </h2>
          <p style={{ color: "rgba(147,197,253,0.75)", marginBottom: "2rem", fontSize: "1rem", lineHeight: 1.7 }}>
            Get curriculum-aligned questions for every chapter in this syllabus. Track your progress, practise at your own pace, and build confidence.
          </p>
          <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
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
            <Link
              href={`/school/${boardSlug}/${gradeSlug}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "0.85rem 2rem",
                borderRadius: "0.5rem",
                fontWeight: 600,
                fontSize: "1rem",
                border: "1px solid rgba(96,165,250,0.35)",
                color: "rgba(147,197,253,0.9)",
                textDecoration: "none",
              }}
            >
              Other Subjects
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
