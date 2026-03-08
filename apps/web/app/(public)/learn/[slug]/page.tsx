import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { marked } from "marked";
import "github-markdown-css/github-markdown.css";

export const revalidate = 3600;

// ─── Types ────────────────────────────────────────────────────────────────────

interface YearlyPaper {
  id:                 number;
  year:               number;
  label:              string;
  question_paper_url: string | null;
  answer_key_url:     string | null;
  sort_order:         number;
}

interface Faq     { id: number; question: string; answer: string; sort_order: number; }
interface Chapter { id: number; name: string; }
interface Unit    { id: number; name: string; chapters: Chapter[]; }

interface LandingData {
  id:               number;
  container_slug:   string;
  title:            string;
  meta_title:       string;
  meta_description: string;
  content:          string;
  ncert_book_url:   string | null;
  hero_image_url:   string | null;
  board?:           { name: string; slug: string } | null;
  grade?:           { name: string; slug: string } | null;
  subject?:         { name: string; slug: string } | null;
  institution?:     { name: string } | null;
  syllabus_allowed_marks: { mark: { id: number; value: number } }[];
  syllabus_yearly_papers: YearlyPaper[];
  syllabus_faqs:    Faq[];
  units:            Unit[];
}

// ─── Data fetching ────────────────────────────────────────────────────────────

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

async function fetchLanding(slug: string): Promise<LandingData | null> {
  try {
    const res = await fetch(`${API}/academic/seo/${slug}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

// ─── Static params (build all slugs at build time) ───────────────────────────

export async function generateStaticParams() {
  try {
    const res  = await fetch(`${API}/academic/seo/syllabi`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const list: { container_slug: string }[] = await res.json();
    return list.map((s) => ({ slug: s.container_slug }));
  } catch {
    return [];
  }
}

// ─── Metadata ─────────────────────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data     = await fetchLanding(slug);
  if (!data) return { title: "Not found | OpenSchools" };
  return {
    title:       data.meta_title       || `${data.title} | OpenSchools`,
    description: data.meta_description || undefined,
    alternates:  { canonical: `https://openschools.space/learn/${slug}` },
    openGraph: {
      title:       data.meta_title || data.title,
      description: data.meta_description || undefined,
      type:        "website",
    },
  };
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function DownloadButton({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--card-border)] bg-[var(--card)] hover:bg-[var(--card-hover)] text-sm font-medium text-[var(--foreground)] transition-colors"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
      {label}
    </a>
  );
}

function PracticeButton({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors"
    >
      {label}
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12h14M12 5l7 7-7 7" />
      </svg>
    </Link>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function LearnPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data     = await fetchLanding(slug);
  if (!data) notFound();

  const contentHtml = data.content ? await marked(data.content) : null;
  const faqs        = data.syllabus_faqs ?? [];

  // Build dynamic labels from syllabus data
  const boardName   = data.board?.name   ?? "";
  const gradeName   = data.grade?.name   ?? "";
  const subjectName = data.subject?.name ?? "";
  const qualifier   = [boardName, gradeName, subjectName].filter(Boolean).join(" ");

  // Marks available for practice
  const marks = data.syllabus_allowed_marks.map((m) => m.mark.value).sort((a, b) => a - b);

  // Practice URL builder — links to practice page pre-filtered by syllabus
  const practiceBase = `/practice?syllabus=${data.id}`;

  const faqJsonLd = faqs.length > 0 ? {
    "@context": "https://schema.org",
    "@type":    "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type":        "Question",
      name:           f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  } : null;

  return (
    <div className="min-h-screen" style={{ background: "var(--background)" }}>
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}
      <div className="max-w-5xl mx-auto px-4 pt-24 pb-24 space-y-16">

        {/* ── Hero Section ─────────────────────────────────────────────── */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
          {/* Left: text */}
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {boardName   && <span className="px-2.5 py-0.5 rounded-full text-xs bg-blue-500/15 text-blue-400 border border-blue-500/20">{boardName}</span>}
              {gradeName   && <span className="px-2.5 py-0.5 rounded-full text-xs bg-purple-500/15 text-purple-400 border border-purple-500/20">{gradeName}</span>}
              {subjectName && <span className="px-2.5 py-0.5 rounded-full text-xs bg-green-500/15 text-green-400 border border-green-500/20">{subjectName}</span>}
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-[var(--foreground)] leading-tight">
              {data.title || `${qualifier} Questions`}
            </h1>
            <p className="text-[var(--muted-foreground)] text-base leading-relaxed">
              {data.meta_description || `Practice ${qualifier} questions, download study materials, and ace your exams with OpenSchools.`}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <PracticeButton href={practiceBase} label={`Practice ${qualifier} Questions`} />
            </div>
          </div>

          {/* Right: image */}
          {data.hero_image_url ? (
            <div className="rounded-2xl overflow-hidden border border-[var(--card-border)] aspect-video">
              <img
                src={data.hero_image_url}
                alt={`${qualifier} study material`}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--card-border)] bg-[var(--card)] aspect-video flex items-center justify-center">
              <span className="text-4xl opacity-20">📚</span>
            </div>
          )}
        </section>

        {/* ── NCERT Book Download ──────────────────────────────────────── */}
        {data.ncert_book_url && (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-[var(--foreground)]">
              Download {qualifier} NCERT Book (PDF)
            </h2>
            <p className="text-sm text-[var(--muted-foreground)]">
              Get the official NCERT textbook for {qualifier} — free to download.
            </p>
            <DownloadButton href={data.ncert_book_url} label={`Download ${qualifier} NCERT Book PDF`} />
          </section>
        )}

        {/* ── Previous Year Papers ─────────────────────────────────────── */}
        {data.syllabus_yearly_papers.length > 0 && (
          <section className="space-y-5">
            <h2 className="text-xl font-semibold text-[var(--foreground)]">
              {qualifier} Previous Year Question Papers
            </h2>
            <p className="text-sm text-[var(--muted-foreground)]">
              Download past board exam question papers and answer keys for {qualifier}.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {data.syllabus_yearly_papers.map((paper) => (
                <div
                  key={paper.id}
                  className="rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-4 space-y-3"
                >
                  <h3 className="font-medium text-[var(--foreground)] text-sm">
                    {qualifier} {paper.label}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {paper.question_paper_url && (
                      <DownloadButton
                        href={paper.question_paper_url}
                        label={`${paper.year} Question Paper`}
                      />
                    )}
                    {paper.answer_key_url && (
                      <DownloadButton
                        href={paper.answer_key_url}
                        label={`${paper.year} Answer Key`}
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── Practice by Mark Type ────────────────────────────────────── */}
        {marks.length > 0 && (
          <section className="space-y-5">
            <h2 className="text-xl font-semibold text-[var(--foreground)]">
              Practice {qualifier} Important Questions
            </h2>
            <p className="text-sm text-[var(--muted-foreground)]">
              Filter by mark type to focus on the questions most likely to appear in your exam.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {marks.map((mark) => (
                <Link
                  key={mark}
                  href={`${practiceBase}&marks=${mark}`}
                  className="rounded-xl border border-[var(--card-border)] bg-[var(--card)] hover:bg-[var(--card-hover)] hover:border-blue-500/40 transition-all p-4 text-center group"
                >
                  <p className="text-2xl font-bold text-blue-400 group-hover:text-blue-300">{mark}</p>
                  <p className="text-xs text-[var(--muted-foreground)] mt-1">
                    {mark === 1 ? "1 mark" : `${mark} marks`}
                  </p>
                  <p className="text-xs text-blue-500 mt-2 group-hover:text-blue-400 transition-colors">
                    Practice →
                  </p>
                </Link>
              ))}
              <Link
                href={practiceBase}
                className="rounded-xl border border-blue-500/30 bg-blue-600/10 hover:bg-blue-600/20 transition-all p-4 text-center group"
              >
                <p className="text-2xl font-bold text-blue-400">All</p>
                <p className="text-xs text-[var(--muted-foreground)] mt-1">All marks</p>
                <p className="text-xs text-blue-500 mt-2 group-hover:text-blue-400">Practice →</p>
              </Link>
            </div>
          </section>
        )}

        {/* ── Syllabus (Units & Chapters) ──────────────────────────────── */}
        {data.units.length > 0 && (
          <section className="space-y-5">
            <h2 className="text-xl font-semibold text-[var(--foreground)]">
              {qualifier} Syllabus
            </h2>
            <p className="text-sm text-[var(--muted-foreground)]">
              Full unit and chapter breakdown for the {qualifier} curriculum.
            </p>
            <div className="space-y-3">
              {data.units.map((unit) => (
                <div key={unit.id} className="rounded-xl border border-[var(--card-border)] bg-[var(--card)] overflow-hidden">
                  <div className="px-4 py-3 border-b border-[var(--card-border)] bg-[var(--card-hover)]">
                    <p className="text-sm font-semibold text-[var(--foreground)]">{unit.name}</p>
                  </div>
                  <div className="px-4 py-3 flex flex-wrap gap-2">
                    {unit.chapters.map((ch) => (
                      <span
                        key={ch.id}
                        className="px-2.5 py-1 rounded-lg text-xs bg-[var(--card-hover)] text-[var(--muted-foreground)] border border-[var(--card-border)]"
                      >
                        {ch.name}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── About / SEO content ──────────────────────────────────────── */}
        {contentHtml && (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-[var(--foreground)]">
              About {qualifier}
            </h2>
            <div
              className="markdown-body text-sm leading-relaxed"
              dangerouslySetInnerHTML={{ __html: contentHtml }}
            />
          </section>
        )}

        {/* ── FAQ Section ──────────────────────────────────────────────── */}
        {faqs.length > 0 && (
          <section className="space-y-5">
            <h2 className="text-xl font-semibold text-[var(--foreground)]">
              Frequently Asked Questions — {qualifier}
            </h2>
            <div className="space-y-3">
              {faqs.map((faq) => (
                <details
                  key={faq.id}
                  className="rounded-xl border border-[var(--card-border)] bg-[var(--card)] group"
                >
                  <summary className="flex items-center justify-between px-5 py-4 cursor-pointer list-none select-none">
                    <span className="text-sm font-medium text-[var(--foreground)] pr-4">{faq.question}</span>
                    <svg
                      className="w-4 h-4 flex-shrink-0 text-[var(--muted-foreground)] transition-transform group-open:rotate-180"
                      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </summary>
                  <div className="px-5 pb-4 text-sm text-[var(--muted-foreground)] leading-relaxed">
                    {faq.answer}
                  </div>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* ── CTA footer ───────────────────────────────────────────────── */}
        <section className="rounded-2xl border border-blue-500/20 bg-blue-600/5 p-8 text-center space-y-4">
          <h2 className="text-xl font-bold text-[var(--foreground)]">
            Ready to practice {subjectName || "questions"}?
          </h2>
          <p className="text-sm text-[var(--muted-foreground)]">
            Join thousands of students practising {qualifier} questions on OpenSchools.
          </p>
          <PracticeButton href={practiceBase} label={`Start Practising ${qualifier}`} />
        </section>

      </div>
    </div>
  );
}
