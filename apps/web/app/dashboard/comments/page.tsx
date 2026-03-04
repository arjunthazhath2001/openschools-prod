"use client";

import { useState, useEffect, useMemo } from "react";
import { MessageSquare, ChevronDown, ChevronUp, SortAsc, BookOpen, ThumbsUp } from "lucide-react";
import { marked } from "marked";
import DOMPurify from "dompurify";
import "github-markdown-css/github-markdown.css";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

// ─── Types ────────────────────────────────────────────────────────────────────

type UserComment = {
  id:                  number;
  question_text:       string;
  question_image_url:  string | null;
  answer_text:         string;
  answer_image_url:    string | null;
  comment_id:          number;
  comment_text:        string;
  comment_image_url:   string | null;
  like_count:          number;
  commented_at:        string;
  chapter:          { name: string } | null;
  subtopic:         { name: string } | null;
  syllabus:         { title: string };
  mark:             { value: number } | null;
  difficulty_level: { level: string } | null;
  question_type:    { name: string } | null;
};

type SortKey = "newest" | "oldest";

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
  if (level === "Easy") return { color: "#34d399", background: "rgba(52,211,153,0.12)",  border: "1px solid rgba(52,211,153,0.25)"  };
  if (level === "Hard") return { color: "#f87171", background: "rgba(248,113,113,0.12)", border: "1px solid rgba(248,113,113,0.25)" };
  return                       { color: "#fbbf24", background: "rgba(251,191,36,0.12)",  border: "1px solid rgba(251,191,36,0.25)"  };
}

// ─── Single comment card ──────────────────────────────────────────────────────

function CommentCard({ c, index }: { c: UserComment; index: number }) {
  const [showQuestion, setShowQuestion] = useState(false);
  const diff = c.difficulty_level?.level ?? null;

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
    >
      {/* Header */}
      <div className="px-4 pt-4 pb-3">
        <p className="text-[11px] text-[var(--muted)] mb-2 truncate">
          {c.syllabus.title}
          {c.chapter  ? ` › ${c.chapter.name}`  : ""}
          {c.subtopic ? ` › ${c.subtopic.name}` : ""}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className="text-[11px] font-semibold px-2 py-0.5 rounded-md"
            style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", color: "var(--muted)" }}
          >
            #{index + 1}
          </span>
          {c.mark && (
            <span
              className="text-[11px] font-semibold px-2 py-0.5 rounded-md"
              style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", color: "var(--muted)" }}
            >
              {c.mark.value}M
            </span>
          )}
          {c.question_type && (
            <span
              className="text-[11px] font-semibold px-2 py-0.5 rounded-md"
              style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", color: "var(--muted)" }}
            >
              {c.question_type.name}
            </span>
          )}
          {diff && (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md" style={difficultyStyle(diff)}>
              {diff}
            </span>
          )}
        </div>
      </div>

      {/* User's comment */}
      <div
        className="mx-4 mb-3 rounded-xl p-4"
        style={{ background: "rgba(59,130,246,0.05)", border: "1px solid rgba(59,130,246,0.18)" }}
      >
        <div className="flex items-center justify-between mb-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-400">Your comment</p>
          {c.like_count > 0 && (
            <span className="flex items-center gap-1 text-[11px] text-[var(--muted)]">
              <ThumbsUp size={11} />
              {c.like_count}
            </span>
          )}
        </div>
        <MarkdownBody content={c.comment_text} />
        {c.comment_image_url && (
          <div
            className="mt-3 rounded-lg overflow-hidden"
            dangerouslySetInnerHTML={{
              __html: DOMPurify.sanitize(c.comment_image_url, { USE_PROFILES: { svg: true, svgFilters: true } }),
            }}
          />
        )}
        <p className="text-[11px] text-[var(--muted)] mt-2">
          {new Date(c.commented_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
        </p>
      </div>

      {/* Question toggle */}
      <div className="mx-4 mb-4">
        <button
          onClick={() => setShowQuestion((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-[12px] font-semibold transition-colors cursor-pointer"
          style={{
            background: showQuestion ? "rgba(255,255,255,0.05)" : "var(--background)",
            border:     `1px solid ${showQuestion ? "rgba(255,255,255,0.12)" : "var(--card-border)"}`,
            color:      "var(--muted)",
          }}
        >
          <span>{showQuestion ? "Hide question" : "View question"}</span>
          {showQuestion ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>

        {showQuestion && (
          <div
            className="mt-2 rounded-xl p-4"
            style={{ background: "var(--background)", border: "1px solid var(--card-border)" }}
          >
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-2">Question</p>
            <MarkdownBody content={c.question_text} />
            {c.question_image_url && (
              <div
                className="mt-3 rounded-lg overflow-hidden"
                dangerouslySetInnerHTML={{
                  __html: DOMPurify.sanitize(c.question_image_url, { USE_PROFILES: { svg: true, svgFilters: true } }),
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

export default function MyCommentsPage() {
  const [comments, setComments] = useState<UserComment[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [sortKey,  setSortKey]  = useState<SortKey>("newest");

  useEffect(() => {
    const raw    = localStorage.getItem("openschools_user");
    const userId = raw ? JSON.parse(raw).id : null;
    if (!userId) { setLoading(false); return; }
    fetch(`${API}/practice/my-comments?user_id=${userId}`)
      .then((r) => r.json())
      .then((data: UserComment[]) => setComments(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const sorted = useMemo(() => {
    const copy = [...comments];
    if (sortKey === "oldest") copy.sort((a, b) => new Date(a.commented_at).getTime() - new Date(b.commented_at).getTime());
    if (sortKey === "newest") copy.sort((a, b) => new Date(b.commented_at).getTime() - new Date(a.commented_at).getTime());
    return copy;
  }, [comments, sortKey]);

  return (
    <div className="flex-1 p-6 md:p-10">
      <div className="max-w-3xl mx-auto">

        {/* Page header */}
        <div className="mb-6 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-xl font-semibold text-[var(--foreground)]">My Comments</h1>
            <p className="text-[12px] text-[var(--muted)] mt-0.5">
              {loading ? "Loading…" : `${comments.length} comment${comments.length !== 1 ? "s" : ""}`}
            </p>
          </div>

          {!loading && comments.length > 1 && (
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
        {!loading && comments.length === 0 && (
          <div
            className="rounded-2xl p-12 flex flex-col items-center justify-center text-center"
            style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
          >
            <MessageSquare size={36} className="text-blue-400 opacity-30 mb-3" />
            <p className="text-sm font-medium text-[var(--foreground)] mb-1">No comments yet</p>
            <p className="text-[12px] text-[var(--muted)] mb-5">
              Comments you leave on questions while practising will appear here.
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

        {/* Comments list */}
        {!loading && sorted.length > 0 && (
          <div className="flex flex-col gap-3">
            {sorted.map((c, i) => (
              <CommentCard key={c.comment_id} c={c} index={i} />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
