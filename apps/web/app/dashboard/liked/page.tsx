"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { Heart, ChevronDown, ChevronUp, SortAsc, BookOpen } from "lucide-react";
import { marked } from "marked";
import DOMPurify from "dompurify";
import "github-markdown-css/github-markdown.css";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

// ─── Types ────────────────────────────────────────────────────────────────────

type LikedQuestion = {
  id:                 number;
  question_text:      string;
  question_image_url: string | null;
  answer_text:        string;
  answer_image_url:   string | null;
  liked_at:           string;
  chapter:          { name: string } | null;
  subtopic:         { name: string } | null;
  syllabus:         { title: string };
  mark:             { value: number } | null;
  difficulty_level: { level: string } | null;
  question_type:    { name: string } | null;
};

type SortKey = "newest" | "oldest" | "difficulty";

const DIFFICULTY_ORDER: Record<string, number> = { Easy: 1, Medium: 2, Hard: 3 };

// ─── Markdown renderer ────────────────────────────────────────────────────────

function MarkdownBody({ content }: { content: string }) {
  const html = useMemo(() => {
    const raw = marked(content, { async: false }) as string;
    if (typeof window === "undefined") return raw;
    return DOMPurify.sanitize(raw);
  }, [content]);
  return <div className="markdown-body text-[13px]" dangerouslySetInnerHTML={{ __html: html }} />;
}

// ─── Difficulty badge colour ──────────────────────────────────────────────────

function difficultyStyle(level: string) {
  if (level === "Easy")   return { color: "#34d399", background: "rgba(52,211,153,0.12)",  border: "1px solid rgba(52,211,153,0.25)"  };
  if (level === "Hard")   return { color: "#f87171", background: "rgba(248,113,113,0.12)", border: "1px solid rgba(248,113,113,0.25)" };
  return                         { color: "#fbbf24", background: "rgba(251,191,36,0.12)",  border: "1px solid rgba(251,191,36,0.25)"  };
}

// ─── Single question card ─────────────────────────────────────────────────────

function QuestionCard({
  q,
  index,
  onUnlike,
}: {
  q: LikedQuestion;
  index: number;
  onUnlike: (id: number) => void;
}) {
  const [showAnswer, setShowAnswer] = useState(false);
  const [unliking,   setUnliking]   = useState(false);

  async function handleUnlike() {
    const raw = localStorage.getItem("openschools_user");
    const userId = raw ? JSON.parse(raw).id : null;
    if (!userId) return;
    setUnliking(true);
    try {
      await fetch(`${API}/practice/questions/${q.id}/like`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ user_id: userId }),
      });
      onUnlike(q.id);
    } finally {
      setUnliking(false);
    }
  }

  const diff = q.difficulty_level?.level ?? null;

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
    >
      {/* ── Card header ── */}
      <div className="px-4 pt-4 pb-3 flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          {/* Breadcrumb */}
          <p className="text-[11px] text-[var(--muted)] mb-2 truncate">
            {q.syllabus.title}
            {q.chapter  ? ` › ${q.chapter.name}`  : ""}
            {q.subtopic ? ` › ${q.subtopic.name}` : ""}
          </p>
          {/* Badges row */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="text-[11px] font-semibold px-2 py-0.5 rounded-md"
              style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", color: "var(--muted)" }}
            >
              #{index + 1}
            </span>
            {q.mark && (
              <span
                className="text-[11px] font-semibold px-2 py-0.5 rounded-md"
                style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", color: "var(--muted)" }}
              >
                {q.mark.value}M
              </span>
            )}
            {q.question_type && (
              <span
                className="text-[11px] font-semibold px-2 py-0.5 rounded-md"
                style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", color: "var(--muted)" }}
              >
                {q.question_type.name}
              </span>
            )}
            {diff && (
              <span
                className="text-[11px] font-semibold px-2 py-0.5 rounded-md"
                style={difficultyStyle(diff)}
              >
                {diff}
              </span>
            )}
          </div>
        </div>

        {/* Un-like button */}
        <button
          onClick={handleUnlike}
          disabled={unliking}
          title="Remove from liked"
          className="shrink-0 p-1.5 rounded-lg transition-colors cursor-pointer"
          style={{ color: "#f87171" }}
        >
          <Heart
            size={16}
            fill={unliking ? "none" : "#f87171"}
            className={unliking ? "opacity-40" : ""}
          />
        </button>
      </div>

      {/* ── Question text ── */}
      <div
        className="mx-4 mb-3 rounded-xl p-4"
        style={{ background: "var(--background)", border: "1px solid var(--card-border)" }}
      >
        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-2">Question</p>
        <MarkdownBody content={q.question_text} />
        {q.question_image_url && (
          <div
            className="mt-3 rounded-lg overflow-hidden"
            dangerouslySetInnerHTML={{
              __html: DOMPurify.sanitize(q.question_image_url, {
                USE_PROFILES: { svg: true, svgFilters: true },
              }),
            }}
          />
        )}
      </div>

      {/* ── Answer toggle ── */}
      <div className="mx-4 mb-4">
        <button
          onClick={() => setShowAnswer((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-[12px] font-semibold transition-colors cursor-pointer"
          style={{
            background: showAnswer ? "rgba(59,130,246,0.10)" : "var(--background)",
            border:     `1px solid ${showAnswer ? "rgba(59,130,246,0.25)" : "var(--card-border)"}`,
            color:      showAnswer ? "#60a5fa" : "var(--muted)",
          }}
        >
          <span>{showAnswer ? "Hide answer" : "Show answer"}</span>
          {showAnswer ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>

        {showAnswer && (
          <div
            className="mt-2 rounded-xl p-4"
            style={{ background: "rgba(59,130,246,0.05)", border: "1px solid rgba(59,130,246,0.18)" }}
          >
            <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-400 mb-2">Answer</p>
            <MarkdownBody content={q.answer_text} />
            {q.answer_image_url && (
              <div
                className="mt-3 rounded-lg overflow-hidden"
                dangerouslySetInnerHTML={{
                  __html: DOMPurify.sanitize(q.answer_image_url, {
                    USE_PROFILES: { svg: true, svgFilters: true },
                  }),
                }}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LikedPage() {
  const [questions, setQuestions] = useState<LikedQuestion[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [sortKey,   setSortKey]   = useState<SortKey>("newest");

  useEffect(() => {
    const raw    = localStorage.getItem("openschools_user");
    const userId = raw ? JSON.parse(raw).id : null;
    if (!userId) { setLoading(false); return; }
    fetch(`${API}/practice/liked-questions?user_id=${userId}`)
      .then((r) => r.json())
      .then((data: LikedQuestion[]) => setQuestions(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleUnlike = useCallback((id: number) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  }, []);

  const sorted = useMemo(() => {
    const copy = [...questions];
    if (sortKey === "oldest")     copy.sort((a, b) => new Date(a.liked_at).getTime() - new Date(b.liked_at).getTime());
    if (sortKey === "newest")     copy.sort((a, b) => new Date(b.liked_at).getTime() - new Date(a.liked_at).getTime());
    if (sortKey === "difficulty") copy.sort((a, b) =>
      (DIFFICULTY_ORDER[b.difficulty_level?.level ?? ""] ?? 0) -
      (DIFFICULTY_ORDER[a.difficulty_level?.level ?? ""] ?? 0)
    );
    return copy;
  }, [questions, sortKey]);

  return (
    <div className="flex-1 p-6 md:p-10">
      <div className="max-w-3xl mx-auto">

        {/* Page header */}
        <div className="mb-6 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div
              className="p-2.5 rounded-xl"
              style={{ background: "rgba(96,165,250,0.12)", border: "1px solid rgba(96,165,250,0.20)" }}
            >
              <Heart size={18} className="text-blue-400" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-[var(--foreground)]">Liked Questions</h1>
              <p className="text-[12px] text-[var(--muted)] mt-0.5">
                {loading ? "Loading…" : `${questions.length} question${questions.length !== 1 ? "s" : ""} saved`}
              </p>
            </div>
          </div>

          {/* Sort control */}
          {!loading && questions.length > 1 && (
            <div className="flex items-center gap-1.5">
              <SortAsc size={13} className="text-[var(--muted)]" />
              <select
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as SortKey)}
                className="text-[12px] rounded-lg px-2 py-1.5 cursor-pointer outline-none [color-scheme:dark]"
                style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", color: "var(--foreground)" }}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="difficulty">Hardest first</option>
              </select>
            </div>
          )}
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div className="flex flex-col gap-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="rounded-2xl h-36 animate-pulse"
                style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
              />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && questions.length === 0 && (
          <div
            className="rounded-2xl p-12 flex flex-col items-center justify-center text-center"
            style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
          >
            <Heart size={36} className="text-blue-400 opacity-30 mb-3" />
            <p className="text-sm font-medium text-[var(--foreground)] mb-1">No liked questions yet</p>
            <p className="text-[12px] text-[var(--muted)] mb-5">
              Tap the heart icon on any question while practising to save it here.
            </p>
            <a
              href="/practice"
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-semibold text-white transition-all"
              style={{
                background: "linear-gradient(to bottom, #3B82F6, #2563EB)",
                border:     "1px solid rgba(255,255,255,0.18)",
                boxShadow:  "inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 8px rgba(59,130,246,0.3)",
              }}
            >
              <BookOpen size={14} />
              Start practising
            </a>
          </div>
        )}

        {/* Question list */}
        {!loading && sorted.length > 0 && (
          <div className="flex flex-col gap-3">
            {sorted.map((q, i) => (
              <QuestionCard key={q.id} q={q} index={i} onUnlike={handleUnlike} />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
