"use client";

import { useMemo } from "react";
import { marked } from "marked";
import DOMPurify from "dompurify";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import TogglePill from "./TogglePill";
import "github-markdown-css/github-markdown.css";

export type Question = {
  id: number;
  chapter_id:         number | null;
  question_text:      string;
  answer_text:        string;
  question_image_url: string | null;
  answer_image_url:   string | null;
  chapter:          { name: string } | null;
  subtopic:         { name: string } | null;
  mark:             { value: number } | null;
  difficulty_level: { level: string } | null;
  question_type:    { name: string } | null;
};

type Props = {
  question:       Question;
  questionNumber: number;
  isSeen:         boolean;
  view:           "question" | "answer";
  onToggle:       () => void;
  onPrev:         () => void;
  onNext:         () => void;
  hasPrev:        boolean;
  hasNext:        boolean;
  totalCount:     number;
  nav:            React.ReactNode;
};

function MarkdownBody({ content }: { content: string }) {
  const html = useMemo(() => {
    const raw = marked(content, { async: false }) as string;
    if (typeof window === "undefined") return raw;
    const clean = DOMPurify.sanitize(raw);
    // Wrap every table in a scroll container so wide tables scroll horizontally
    // instead of breaking out of the card.
    return clean
      .replace(/<table/g, '<div class="table-scroll-wrapper"><table')
      .replace(/<\/table>/g, "</table></div>");
  }, [content]);

  return <div className="markdown-body" dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function QuestionViewer({ question, questionNumber, isSeen, view, onToggle, onPrev, onNext, hasPrev, hasNext, totalCount, nav }: Props) {
  const content = view === "question" ? question.question_text : question.answer_text;

  return (
    <div className="space-y-3">
      {/* ── Top bar ── */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        {/* Left: badges */}
        <div className="flex items-center gap-1.5">
          <span className="px-3 py-1 rounded-md text-[13px] font-semibold tabular-nums"
            style={{ background: "rgba(59,130,246,0.10)", border: "1px solid rgba(59,130,246,0.28)", color: "#3b82f6" }}>
            #{questionNumber}
          </span>
          {question.mark && (
            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-[var(--muted)]"
              style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}>
              {question.mark.value}M
            </span>
          )}
          {question.question_type && (
            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-[var(--muted)]"
              style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}>
              {question.question_type.name}
            </span>
          )}
          {question.difficulty_level && (
            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-[var(--muted)]"
              style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}>
              {question.difficulty_level.level}
            </span>
          )}
        </div>

        {/* Center: Q/A toggle pill — hidden on mobile (dock handles it) */}
        <div className="hidden md:block">
          <TogglePill active={view} onChange={(tab) => tab !== view && onToggle()} />
        </div>

        {/* Right: nav — hidden on mobile (dock handles it) */}
        <div className="hidden md:flex items-center">{nav}</div>
      </div>

      {/* Breadcrumb + seen badge */}
      <div className="flex items-center justify-between gap-2">
        {question.chapter ? (
          <p className="text-[11px] text-[var(--muted)]">
            {question.chapter.name}
            {question.subtopic ? ` → ${question.subtopic.name}` : ""}
          </p>
        ) : <span />}
        {isSeen && (
          <span className="flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-md shrink-0"
            style={{ background: "rgba(59,130,246,0.10)", border: "1px solid rgba(59,130,246,0.28)", color: "#3b82f6" }}>
            ✓ Seen
          </span>
        )}
      </div>

      {/* Content card */}
      <div className="rounded-xl glass">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${question.id}-${view}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="h-[calc(100dvh-200px)] md:h-auto md:max-h-[70vh] overflow-y-auto overflow-x-auto p-5 space-y-4"
          >
            <MarkdownBody content={content} />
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
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
