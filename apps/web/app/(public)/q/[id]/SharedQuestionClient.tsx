"use client";

import { useEffect, useMemo, useState } from "react";
import { marked } from "marked";
import DOMPurify from "dompurify";
import { BookOpen, ArrowRight } from "lucide-react";
import Link from "next/link";
import "github-markdown-css/github-markdown.css";

type Question = {
  id: number;
  question_text: string;
  answer_text: string;
  question_image_url: string | null;
  answer_image_url:   string | null;
  chapter:          { name: string } | null;
  subtopic:         { name: string } | null;
  mark:             { value: number } | null;
  difficulty_level: { level: string } | null;
  question_type:    { name: string } | null;
};

function MarkdownBody({ content }: { content: string }) {
  const html = useMemo(() => {
    const raw = marked(content, { async: false }) as string;
    if (typeof window === "undefined") return raw;
    return DOMPurify.sanitize(raw);
  }, [content]);
  return <div className="markdown-body" dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function SharedQuestionClient({ question }: { question: Question }) {
  const [view, setView] = useState<"question" | "answer">("question");

  // Apply saved theme (default dark) — consistent with /practice
  useEffect(() => {
    const saved = (localStorage.getItem("theme") as "dark" | "light") || "dark";
    document.documentElement.setAttribute("data-theme", saved);
  }, []);

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "var(--background)", color: "var(--foreground)" }}
    >
      {/* Header */}
      <header
        className="sticky top-0 z-30 border-b border-[var(--card-border)] px-5 py-3 flex items-center justify-between"
        style={{ background: "var(--sidebar-bg)", backdropFilter: "blur(20px)" }}
      >
        <Link href="/" className="flex items-center gap-2 group">
          <BookOpen size={18} className="text-blue-400" />
          <span className="text-sm font-semibold text-[var(--foreground)]">OpenSchools</span>
        </Link>

        <Link
          href="/practice"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-white transition-smooth"
          style={{
            background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
            border: "1px solid rgba(255,255,255,0.22)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 6px rgba(0,0,0,0.2)",
          }}
        >
          Practice more <ArrowRight size={12} />
        </Link>
      </header>

      {/* Content */}
      <main className="flex-1 flex flex-col items-center px-4 py-10">
        <div className="w-full max-w-2xl space-y-4">
          {/* Breadcrumb */}
          {question.chapter && (
            <p className="text-[11px] text-[var(--muted)]">
              {question.chapter.name}
              {question.subtopic ? ` → ${question.subtopic.name}` : ""}
            </p>
          )}

          {/* Badges */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {question.mark && (
              <span
                className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-[var(--muted)]"
                style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
              >
                {question.mark.value}M
              </span>
            )}
            {question.question_type && (
              <span
                className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-[var(--muted)]"
                style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
              >
                {question.question_type.name}
              </span>
            )}
            {question.difficulty_level && (
              <span
                className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-[var(--muted)]"
                style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
              >
                {question.difficulty_level.level}
              </span>
            )}
          </div>

          {/* Q / A toggle */}
          <div
            className="inline-flex rounded-xl p-0.5 gap-0.5"
            style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
          >
            {(["question", "answer"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setView(tab)}
                className="px-4 py-1.5 rounded-lg text-xs font-medium capitalize transition-smooth cursor-pointer"
                style={
                  view === tab
                    ? {
                        background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                        color: "#fff",
                        border: "1px solid rgba(255,255,255,0.22)",
                        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18)",
                      }
                    : { color: "var(--muted)" }
                }
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Content card */}
          <div
            className="rounded-xl p-6 overflow-auto space-y-4"
            style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
          >
            <MarkdownBody content={view === "question" ? question.question_text : question.answer_text} />
            {(view === "question" ? question.question_image_url : question.answer_image_url) && (
              <div
                className="rounded-lg overflow-hidden"
                style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
                dangerouslySetInnerHTML={{
                  __html: DOMPurify.sanitize(
                    (view === "question" ? question.question_image_url : question.answer_image_url) as string,
                    { USE_PROFILES: { svg: true, svgFilters: true } }
                  ),
                }}
              />
            )}
          </div>

          {/* CTA */}
          <div
            className="rounded-xl p-5 text-center space-y-3"
            style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
          >
            <p className="text-sm text-[var(--muted)]">
              Want to practice more questions like this?
            </p>
            <Link
              href="/practice"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-smooth"
              style={{
                background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                border: "1px solid rgba(255,255,255,0.22)",
                boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 8px rgba(59,130,246,0.3)",
              }}
            >
              Start practising <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
