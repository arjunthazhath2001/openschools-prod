"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { marked } from "marked";
import DOMPurify from "dompurify";
import katex from "katex";
import { X } from "lucide-react";

const YT_LOGO = "https://res.cloudinary.com/dnque9ctb/image/upload/v1773171467/YouTube_full-color_icon__2017.svg_daffmc.webp";
import { motion, AnimatePresence } from "framer-motion";
import TogglePill from "./TogglePill";
import "github-markdown-css/github-markdown.css";
import "katex/dist/katex.min.css";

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
  exam_probability:     "LOW" | "MEDIUM" | "HIGH" | null;
  is_competency_based:  boolean;
};

type Props = {
  question:       Question;
  questionNumber: number;
  isSeen:         boolean;
  view:           "question" | "answer";
  onToggle:       () => void;
  onVideoClick?:  () => void;
  onPrev:         () => void;
  onNext:         () => void;
  hasPrev:        boolean;
  hasNext:        boolean;
  totalCount:     number;
  nav:            React.ReactNode;
};

// Extract $$...$$ and $...$ math before marked runs (so marked can't mangle LaTeX syntax),
// replace with safe placeholder tokens, then restore KaTeX-rendered HTML after DOMPurify.
function extractMath(content: string): { text: string; blocks: string[] } {
  const blocks: string[] = [];
  let text = content;

  // Display math $$...$$ (must come before inline $...$)
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_, math) => {
    const idx = blocks.length;
    try {
      blocks.push(katex.renderToString(math.trim(), { displayMode: true, throwOnError: false }));
    } catch {
      blocks.push(`<span>$$${math}$$</span>`);
    }
    return `KATEX_${idx}_END`;
  });

  // Inline math $...$
  text = text.replace(/\$([^\$\n]+?)\$/g, (_, math) => {
    const idx = blocks.length;
    try {
      blocks.push(katex.renderToString(math.trim(), { displayMode: false, throwOnError: false }));
    } catch {
      blocks.push(`<span>$${math}$</span>`);
    }
    return `KATEX_${idx}_END`;
  });

  return { text, blocks };
}

function restoreMath(html: string, blocks: string[]): string {
  return html.replace(/KATEX_(\d+)_END/g, (_, i) => blocks[parseInt(i, 10)] ?? "");
}

function MarkdownBody({ content }: { content: string }) {
  // Extract math before marked so LaTeX syntax is never mangled by the Markdown parser.
  const { text: mathSafe, blocks } = useMemo(() => extractMath(content), [content]);
  const rawHtml = useMemo(() => marked(mathSafe, { async: false }) as string, [mathSafe]);

  // Initial render matches SSR (tokens still in HTML); DOMPurify + math restore happens after mount.
  const [html, setHtml] = useState(() => restoreMath(rawHtml, blocks));
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Sanitize the marked output (tokens are plain text — safe), then restore math after sanitization
    // so DOMPurify never strips KaTeX's generated HTML.
    window.__debugLog?.(`DOMPurify effect re-running (rawHtml.length=${rawHtml.length})`);
    console.log("[MarkdownBody] DOMPurify effect re-running — innerHTML will be replaced, scrollLeft resets to 0");
    let clean = DOMPurify.sanitize(rawHtml);
    clean = clean
      .replace(/<table/g, '<div class="table-scroll-wrapper"><table')
      .replace(/<\/table>/g, "</table></div>");
    setHtml(restoreMath(clean, blocks));
  }, [rawHtml, blocks]);

  // On mobile, prevent horizontal scroll chaining / browser-navigation snap-back.
  // CSS overscroll-behavior is unreliable when a vertical-scroll parent is present,
  // so we take full control of the touch gesture: detect horizontal intent, call
  // preventDefault() (blocks browser navigation), and drive scrollLeft manually.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const wrappers = Array.from(container.querySelectorAll<HTMLElement>(".table-scroll-wrapper"));
    console.log(`[MarkdownBody] touch/scroll effect — found ${wrappers.length} table wrapper(s)`);
    if (!wrappers.length) return;

    const cleanups: (() => void)[] = [];

    for (let wi = 0; wi < wrappers.length; wi++) {
      const wrapper = wrappers[wi]!;
      let startX = 0;
      let startY = 0;
      let startScrollLeft = 0;
      let direction: "h" | "v" | null = null;

      const onTouchStart = (e: TouchEvent) => {
        e.stopPropagation();
        startX = e.touches[0]!.clientX;
        startY = e.touches[0]!.clientY;
        startScrollLeft = wrapper.scrollLeft;
        direction = null;
        window.__debugLog?.(`[w${wi}] touchstart x=${startX.toFixed(0)} scrollLeft=${startScrollLeft.toFixed(0)} scrollW=${wrapper.scrollWidth} clientW=${wrapper.clientWidth} connected=${wrapper.isConnected}`);
      };

      const onTouchMove = (e: TouchEvent) => {
        e.stopPropagation();
        const dx = e.touches[0]!.clientX - startX;
        const dy = e.touches[0]!.clientY - startY;

        if (direction === null) {
          direction = Math.abs(dx) > Math.abs(dy) ? "h" : "v";
          window.__debugLog?.(`[w${wi}] direction=${direction} dx=${dx.toFixed(0)} dy=${dy.toFixed(0)} connected=${wrapper.isConnected}`);
        }

        if (direction === "h") {
          e.preventDefault();
          const max = wrapper.scrollWidth - wrapper.clientWidth;
          const next = Math.max(0, Math.min(max, startScrollLeft - dx));
          window.__debugLog?.(`[w${wi}] move dx=${dx.toFixed(0)} max=${max} next=${next.toFixed(0)} actual=${wrapper.scrollLeft.toFixed(0)} connected=${wrapper.isConnected}`);
          wrapper.scrollLeft = next;
        }
      };

      const onTouchEnd = () => {
        if (direction !== "h") return;
        const sl = wrapper.scrollLeft;
        window.__debugLog?.(`touchend scrollLeft=${sl.toFixed(0)}`);
        // Poll for 500ms to detect if browser resets scrollLeft
        let ticks = 0;
        const iv = setInterval(() => {
          const cur = wrapper.scrollLeft;
          window.__debugLog?.(`post-end +${(++ticks)*50}ms scrollLeft=${cur.toFixed(0)}`);
          if (ticks >= 10) clearInterval(iv);
        }, 50);
      };

      const onScroll = () => {
        const max = wrapper.scrollWidth - wrapper.clientWidth;
        window.__debugLog?.(`[w${wi}] scroll scrollLeft=${wrapper.scrollLeft.toFixed(0)} max=${max.toFixed(0)} scrollW=${wrapper.scrollWidth} clientW=${wrapper.clientWidth}`);
        console.log(`[TableWrapper w${wi}] scroll — scrollLeft=${wrapper.scrollLeft} max=${max} scrollWidth=${wrapper.scrollWidth} clientWidth=${wrapper.clientWidth}`);
      };

      wrapper.addEventListener("touchstart", onTouchStart, { passive: true });
      wrapper.addEventListener("touchmove",  onTouchMove,  { passive: false });
      wrapper.addEventListener("touchend",   onTouchEnd,   { passive: true });
      wrapper.addEventListener("scroll",     onScroll,     { passive: true });
      cleanups.push(() => {
        wrapper.removeEventListener("touchstart", onTouchStart);
        wrapper.removeEventListener("touchmove",  onTouchMove);
        wrapper.removeEventListener("touchend",   onTouchEnd);
        wrapper.removeEventListener("scroll",     onScroll);
      });
    }

    return () => cleanups.forEach((c) => c());
  }, [html]); // re-run after html updates so newly injected table wrappers get listeners

  return <div ref={containerRef} className="markdown-body" dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function QuestionViewer({ question, questionNumber, isSeen, view, onToggle, onVideoClick, onPrev, onNext, hasPrev, hasNext, totalCount, nav }: Props) {
  const content = view === "question" ? question.question_text : question.answer_text;
  const [cbTooltipOpen, setCbTooltipOpen] = useState(false);

  // Close CB tooltip when tapping anywhere outside it
  useEffect(() => {
    if (!cbTooltipOpen) return;
    const close = () => setCbTooltipOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [cbTooltipOpen]);

  return (
    <div className="space-y-3">
      {/* ── Top bar ── */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        {/* Left: badges */}
        <div className="flex items-center gap-1.5">
          <span className="px-3 py-1 rounded-md text-[13px] font-semibold tabular-nums"
            style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", color: "var(--foreground)" }}>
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
          {question.is_competency_based && (
            <div className="relative group inline-flex items-center">
              <span
                className="px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-default"
                style={{ background: "rgba(59,130,246,0.12)", border: "1px solid rgba(59,130,246,0.35)", color: "#60a5fa" }}
                onClick={(e) => { e.stopPropagation(); setCbTooltipOpen((v) => !v); }}
              >
                CB
              </span>
              <div className={`pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 transition-opacity duration-200 z-50 ${cbTooltipOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
                <div className="whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-semibold shadow-xl"
                  style={{ background: "var(--card-solid)", border: "1px solid rgba(59,130,246,0.4)", color: "#60a5fa" }}>
                  Competency-Based
                  <div className="absolute top-full left-1/2 -translate-x-1/2 w-2 h-2 rotate-45"
                    style={{ background: "var(--card-solid)", border: "1px solid rgba(59,130,246,0.4)", borderTop: "none", borderLeft: "none" }} />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Center: Q/A toggle pill — hidden on mobile (dock handles it) */}
        <div className="hidden md:block">
          <TogglePill active={view} onChange={(tab) => tab !== view && onToggle()} />
        </div>

        {/* Right: nav (desktop) / video button (mobile) */}
        <div className="hidden md:flex items-center">{nav}</div>
        {onVideoClick && (
          <button
            onClick={onVideoClick}
            className="flex md:hidden items-center gap-1.5 px-2.5 py-1.5 rounded-lg cursor-pointer transition-smooth"
            style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
          >
            <img src={YT_LOGO} alt="YouTube" className="w-4 h-4 object-contain shrink-0" />
            <span className="text-[11px] font-semibold" style={{ color: "#ff0000" }}>Watch</span>
          </button>
        )}
      </div>

      {/* Breadcrumb + probability + seen badge */}
      <div className="flex items-center justify-between gap-2">
        {question.chapter ? (
          <p className="text-[11px] text-[var(--muted)]">
            {question.chapter.name}
            {question.subtopic ? ` → ${question.subtopic.name}` : ""}
          </p>
        ) : <span />}
        <div className="flex items-center gap-1.5 shrink-0">
          {question.exam_probability === "HIGH" && (
            <div className="relative group">
              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-default"
                style={{ background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.35)", color: "#10b981" }}>
                High Probability
              </span>
              <div className="pointer-events-none absolute bottom-full right-0 mb-2 w-52 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-50">
                <div className="rounded-xl px-3 py-2 text-[11px] leading-relaxed text-[var(--foreground)] shadow-xl"
                  style={{ background: "var(--card-solid)", border: "1px solid rgba(16,185,129,0.4)" }}>
                  <span className="font-semibold" style={{ color: "#10b981" }}>High chance</span> — this question is very likely to appear in your exam.
                  <div className="absolute bottom-[-5px] right-3 w-2.5 h-2.5 rotate-45 rounded-sm"
                    style={{ background: "var(--card-solid)", border: "1px solid rgba(16,185,129,0.4)", borderTop: "none", borderLeft: "none" }} />
                </div>
              </div>
            </div>
          )}
          {question.exam_probability === "MEDIUM" && (
            <div className="relative group">
              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-default"
                style={{ background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.35)", color: "#f59e0b" }}>
                Medium Probability
              </span>
              <div className="pointer-events-none absolute bottom-full right-0 mb-2 w-52 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-50">
                <div className="rounded-xl px-3 py-2 text-[11px] leading-relaxed text-[var(--foreground)] shadow-xl"
                  style={{ background: "var(--card-solid)", border: "1px solid rgba(245,158,11,0.4)" }}>
                  <span className="font-semibold" style={{ color: "#f59e0b" }}>Medium chance</span> — this question has a moderate chance of appearing in your exam.
                  <div className="absolute bottom-[-5px] right-3 w-2.5 h-2.5 rotate-45 rounded-sm"
                    style={{ background: "var(--card-solid)", border: "1px solid rgba(245,158,11,0.4)", borderTop: "none", borderLeft: "none" }} />
                </div>
              </div>
            </div>
          )}
          {question.exam_probability === "LOW" && (
            <div className="relative group">
              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-[var(--muted)] cursor-default"
                style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}>
                Low Probability
              </span>
              <div className="pointer-events-none absolute bottom-full right-0 mb-2 w-52 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-50">
                <div className="rounded-xl px-3 py-2 text-[11px] leading-relaxed shadow-xl text-[var(--foreground)]"
                  style={{ background: "var(--card-solid)", border: "1px solid var(--card-border)" }}>
                  <span className="font-semibold">Low chance</span> — this question is less likely to appear in your exam.
                  <div className="absolute bottom-[-5px] right-3 w-2.5 h-2.5 rotate-45 rounded-sm"
                    style={{ background: "var(--card-solid)", border: "1px solid var(--card-border)", borderTop: "none", borderLeft: "none" }} />
                </div>
              </div>
            </div>
          )}
          {isSeen && (
            <span className="flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-md"
              style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", color: "var(--foreground)" }}>
              Seen
            </span>
          )}
        </div>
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
            className="h-[calc(100dvh-200px)] md:h-auto md:max-h-[70vh] overflow-y-auto [overflow-x:clip] p-5 space-y-4"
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
