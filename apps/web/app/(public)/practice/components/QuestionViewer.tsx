"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";

export type Question = {
  id: number;
  question_text: string;
  answer_text: string;
  chapter:          { name: string } | null;
  subtopic:         { name: string } | null;
  mark:             { value: number } | null;
  difficulty_level: { level: string } | null;
  question_type:    { name: string } | null;
};

type Props = {
  question:       Question;
  questionNumber: number;
  view:           "question" | "answer";
  onToggle:       () => void;
  onPrev:         () => void;
  onNext:         () => void;
  hasPrev:        boolean;
  hasNext:        boolean;
};

const mdComponents: Components = {
  table: ({ children }) => (
    <div className="overflow-x-auto my-4">
      <table className="table table-sm table-border w-full text-sm border border-base-300">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-base-200">{children}</thead>,
  tbody: ({ children }) => <tbody>{children}</tbody>,
  tr:    ({ children }) => <tr className="border-b border-base-300">{children}</tr>,
  th:    ({ children }) => <th className="font-semibold text-base-content/80 px-3 py-2 whitespace-nowrap border-r border-base-300 last:border-r-0">{children}</th>,
  td:    ({ children }) => <td className="text-base-content/90 px-3 py-2 whitespace-nowrap border-r border-base-300 last:border-r-0">{children}</td>,
  code: ({ className, children }) => {
    const isBlock = className?.startsWith("language-");
    if (isBlock) return (
      <pre className="bg-base-200 border border-base-300 rounded-lg p-4 overflow-x-auto my-3 text-sm font-mono leading-relaxed">
        <code>{children}</code>
      </pre>
    );
    return <code className="bg-base-200 text-base-content rounded px-1.5 py-0.5 text-sm font-mono">{children}</code>;
  },
  h1:         ({ children }) => <h1 className="text-xl font-bold mt-5 mb-2">{children}</h1>,
  h2:         ({ children }) => <h2 className="text-lg font-semibold mt-4 mb-2">{children}</h2>,
  h3:         ({ children }) => <h3 className="text-base font-semibold mt-3 mb-1">{children}</h3>,
  p:          ({ children }) => <p className="mb-3 leading-relaxed">{children}</p>,
  strong:     ({ children }) => <strong className="font-semibold">{children}</strong>,
  ul:         ({ children }) => <ul className="list-disc list-outside ml-5 mb-3 space-y-1">{children}</ul>,
  ol:         ({ children }) => <ol className="list-decimal list-outside ml-5 mb-3 space-y-1">{children}</ol>,
  li:         ({ children }) => <li className="leading-relaxed">{children}</li>,
  blockquote: ({ children }) => <blockquote className="border-l-4 border-base-300 pl-4 my-3 italic opacity-70">{children}</blockquote>,
  hr:         ()             => <hr className="border-base-300 my-4" />,
};

export default function QuestionViewer({ question, questionNumber, view, onToggle, onPrev, onNext, hasPrev, hasNext }: Props) {
  const content = view === "question" ? question.question_text : question.answer_text;

  return (
    <div className="flex flex-col h-full overflow-hidden">

      {/* ── Top info bar ── */}
      <div className="flex items-center gap-2 mb-2 flex-wrap">
        {/* Question number */}
        <span className="badge badge-primary font-bold text-xs px-2.5">#{questionNumber}</span>

        {/* Mark */}
        {question.mark && (
          <span className="badge badge-neutral badge-sm font-mono text-xs">{question.mark.value}M</span>
        )}

        {/* Question type */}
        {question.question_type && (
          <span className="badge badge-outline badge-sm text-xs uppercase font-medium tracking-wide">
            {question.question_type.name}
          </span>
        )}

        {/* Difficulty */}
        {question.difficulty_level && (
          <span className="badge badge-outline badge-sm text-xs capitalize">
            {question.difficulty_level.level}
          </span>
        )}

        {/* Dot separator */}
        {question.chapter && <span className="text-base-content/20 text-xs">·</span>}

        {/* Breadcrumb */}
        {question.chapter && (
          <span className="text-xs text-base-content/40">
            {question.chapter.name}
            {question.subtopic ? ` → ${question.subtopic.name}` : ""}
          </span>
        )}

        <div className="flex-1" />

        {/* Q / A toggle */}
        <div className="join">
          <button
            className={`join-item btn btn-xs ${view === "question" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => view !== "question" && onToggle()}
          >
            Question
          </button>
          <button
            className={`join-item btn btn-xs ${view === "answer" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => view !== "answer" && onToggle()}
          >
            Answer
          </button>
        </div>

        {/* Navigation */}
        <div className="flex items-center gap-1">
          <button className="btn btn-ghost btn-xs btn-square" onClick={onPrev} disabled={!hasPrev}>
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
          <button className="btn btn-ghost btn-xs btn-square" onClick={onNext} disabled={!hasNext}>
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>
        </div>
      </div>

      {/* ── Question card ── */}
      <div className="flex-1 overflow-y-auto bg-base-100 border border-base-300 rounded-xl p-6 text-base-content text-sm leading-relaxed">
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
          {content}
        </ReactMarkdown>
      </div>

    </div>
  );
}
