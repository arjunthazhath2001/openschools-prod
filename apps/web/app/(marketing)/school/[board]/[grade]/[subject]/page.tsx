import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { DottedGlowBackground } from "@/components/ui/dotted-glow-background";
import PracticeLink from "@/components/PracticeLink";
import InterestWidget from "@/components/InterestWidget";
import { marked } from "marked";
import "github-markdown-css/github-markdown-dark.css";
import type { Metadata } from "next";

export const revalidate = 3600;

/* ─── Types ───────────────────────────────────────────────── */

type Faq        = { id: number; question: string; answer: string };
type YearlyPaper = { id: number; year: number; label: string; question_paper_url: string | null; answer_key_url: string | null };
type Subtopic   = { id: number; name: string };
type Chapter    = { id: number; name: string; subtopics: Subtopic[] };
type Unit       = { id: number; name: string; chapters: Chapter[] };

type SubPageLink = { slug: string; page_type: string; title: string };
type NcertBook   = { title: string; url: string };

type SyllabusDetail = {
  id:               number;
  container_slug:   string;
  title:            string;
  meta_title:       string;
  meta_description: string;
  content:          string;
  ncert_books:      NcertBook[] | null;
  hero_image_url:   string | null;
  board:   { name: string; slug: string };
  grade:   { name: string; slug: string };
  subject: { name: string; slug: string };
  syllabus_allowed_marks: { mark: { id: number; value: number } }[];
  syllabus_yearly_papers: YearlyPaper[];
  syllabus_faqs:    Faq[];
  units:            Unit[];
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
    { next: { revalidate: 3600 } }
  );
  if (!res.ok) return null;
  return res.json();
}

async function getSubPages(boardSlug: string, gradeSlug: string, subjectSlug: string): Promise<SubPageLink[]> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  try {
    const res = await fetch(
      `${apiUrl}/academic/school/boards/${boardSlug}/grades/${gradeSlug}/subjects/${subjectSlug}/sub-pages`,
      { next: { revalidate: 3600 } },
    );
    if (!res.ok) return [];
    return res.json();
  } catch { return []; }
}

/* ─── Metadata ────────────────────────────────────────────── */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ board: string; grade: string; subject: string }>;
}): Promise<Metadata> {
  const { board, grade, subject } = await params;
  const syllabus = await getSyllabus(board, grade, subject);
  if (!syllabus) return { title: "Not found | OpenSchools" };
  const qualifier = [syllabus.board.name, syllabus.grade.name, syllabus.subject.name].filter(Boolean).join(" ");
  return {
    title:       syllabus.meta_title       || `${qualifier} | OpenSchools`,
    description: syllabus.meta_description || undefined,
    alternates:  { canonical: `https://openschools.space/school/${board}/${grade}/${subject}` },
    openGraph: {
      title:       syllabus.meta_title       || syllabus.title || qualifier,
      description: syllabus.meta_description || undefined,
      type:        "website",
    },
  };
}

/* ─── Sub-components ──────────────────────────────────────── */

function DownloadButton({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-gray-100 text-sm font-semibold text-gray-900 transition-colors"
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

/* ─── Page ────────────────────────────────────────────────── */

export default async function SchoolSubjectPage({
  params,
}: {
  params: Promise<{ board: string; grade: string; subject: string }>;
}) {
  const { board: boardSlug, grade: gradeSlug, subject: subjectSlug } = await params;
  const [syllabus, subPages] = await Promise.all([
    getSyllabus(boardSlug, gradeSlug, subjectSlug),
    getSubPages(boardSlug, gradeSlug, subjectSlug),
  ]);

  if (!syllabus) notFound();

  const boardName   = syllabus.board.name;
  const gradeName   = syllabus.grade.name;
  const subjectName = syllabus.subject.name;
  const qualifier   = [boardName, gradeName, subjectName].filter(Boolean).join(" ");

  const contentHtml = syllabus.content ? await marked(syllabus.content) : null;
  const faqs        = syllabus.syllabus_faqs ?? [];
  const markItems   = syllabus.syllabus_allowed_marks
    .map((m) => ({ id: m.mark.id, value: m.mark.value }))
    .sort((a, b) => a.value - b.value);

  const firstUnit    = syllabus.units[0]          ?? null;
  const firstChapter = firstUnit?.chapters[0]     ?? null;
  const base = {
    syllabusId:    syllabus.id,
    syllabusTitle: syllabus.title || qualifier,
    unitId:        firstUnit?.id    ?? null,
    chapterId:     firstChapter?.id ?? null,
  };

  const faqJsonLd = faqs.length > 0 ? {
    "@context": "https://schema.org",
    "@type":    "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type":        "Question",
      name:           f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  } : null;

  const btnCls   = "inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors";
  const arrowSvg = (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  );

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}

      {/* ── Breadcrumb ──────────────────────────────────────── */}
      <div className="max-w-5xl mx-auto px-4 pt-24 pb-2">
        <nav className="text-xs text-gray-500 flex flex-wrap gap-1 items-center">
          <Link href="/school" className="hover:text-gray-300 transition-colors">School</Link>
          <span>/</span>
          <Link href={`/school/${boardSlug}`} className="hover:text-gray-300 transition-colors">{boardName}</Link>
          <span>/</span>
          <Link href={`/school/${boardSlug}/${gradeSlug}`} className="hover:text-gray-300 transition-colors">{gradeName}</Link>
          <span>/</span>
          <span className="text-gray-400">{subjectName}</span>
        </nav>
      </div>

      <div className="max-w-5xl mx-auto px-4 pt-8 pb-24 space-y-16">

        {/* ── Hero ──────────────────────────────────────────── */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {boardName   && <span className="px-2.5 py-0.5 rounded-full text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30">{boardName}</span>}
              {gradeName   && <span className="px-2.5 py-0.5 rounded-full text-xs bg-blue-600/20 text-blue-300 border border-blue-600/30">{gradeName}</span>}
              {subjectName && <span className="px-2.5 py-0.5 rounded-full text-xs bg-blue-700/20 text-blue-200 border border-blue-700/30">{subjectName}</span>}
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
              {syllabus.title || `${qualifier} Questions`}
            </h1>
            <p className="text-gray-400 text-base leading-relaxed">
              {syllabus.meta_description || `Practice ${qualifier} questions, download study materials, and ace your exams with OpenSchools.`}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <PracticeLink {...base} label={`Practice ${qualifier} Questions`} className={btnCls}>
                {`Practice ${qualifier} Questions`} {arrowSvg}
              </PracticeLink>
            </div>
          </div>

          {syllabus.hero_image_url ? (
            <div className="rounded-2xl overflow-hidden border border-gray-800 aspect-video">
              <img src={syllabus.hero_image_url} alt={`${qualifier} study material`} className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="rounded-2xl border border-gray-800 bg-gray-900 aspect-video flex items-center justify-center">
              <span className="text-4xl opacity-20">📚</span>
            </div>
          )}
        </section>

        {/* ── Interest Widget ───────────────────────────────── */}
        <InterestWidget syllabusId={syllabus.id} subjectName={subjectName} />

        {/* ── Study Resources (SEO sub-pages) ─────────────── */}
        {subPages.length > 0 && (
          <section className="space-y-5">
            <h2 className="text-xl font-semibold text-white">{qualifier} Study Resources</h2>
            <p className="text-sm text-gray-400">Free study material for {qualifier} — syllabus, notes, solutions, and more.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {subPages.map((sp) => (
                <Link
                  key={sp.slug}
                  href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/${sp.slug}`}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-gray-800 bg-gray-900 px-4 py-3.5 hover:border-blue-500/50 hover:bg-gray-800/60 transition-colors"
                >
                  <span className="text-sm font-medium text-gray-200 group-hover:text-white transition-colors">{sp.title}</span>
                  <svg className="w-4 h-4 text-gray-600 group-hover:text-blue-400 flex-shrink-0 transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ── NCERT Book Download ──────────────────────────── */}
        {syllabus.ncert_books && syllabus.ncert_books.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-white">Download {qualifier} NCERT Book{syllabus.ncert_books.length > 1 ? "s" : ""} (PDF)</h2>
            <p className="text-sm text-gray-400">Get the official NCERT textbook{syllabus.ncert_books.length > 1 ? "s" : ""} for {qualifier} — free to download.</p>
            <div className="flex flex-wrap gap-3">
              {syllabus.ncert_books.map((book, i) => (
                <div key={i} className="flex flex-col gap-1.5">
                  {book.title && <p className="text-xs text-gray-400 font-medium">{book.title}</p>}
                  <DownloadButton href={book.url} label={`Download ${book.title || `${qualifier} NCERT Book`} PDF`} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── Previous Year Papers ─────────────────────────── */}
        {syllabus.syllabus_yearly_papers.length > 0 && (
          <section className="space-y-5">
            <h2 className="text-xl font-semibold text-white">{qualifier} Previous Year Question Papers</h2>
            <p className="text-sm text-gray-400">Download past board exam question papers and answer keys for {qualifier}.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {syllabus.syllabus_yearly_papers.map((paper) => (
                <div key={paper.id} className="rounded-xl border border-gray-800 bg-gray-900 p-4 space-y-3">
                  <h3 className="font-medium text-gray-100 text-sm">{qualifier} {paper.label}</h3>
                  <div className="flex flex-wrap gap-2">
                    {paper.question_paper_url && <DownloadButton href={paper.question_paper_url} label={`${paper.year} Question Paper`} />}
                    {paper.answer_key_url     && <DownloadButton href={paper.answer_key_url}     label={`${paper.year} Answer Key`} />}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── Practice by Mark Type ────────────────────────── */}
        {markItems.length > 0 && (
          <section className="space-y-5">
            <h2 className="text-xl font-semibold text-white">Practice {qualifier} Important Questions</h2>
            <p className="text-sm text-gray-400">Filter by mark type to focus on the questions most likely to appear in your exam.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {markItems.map((m) => (
                <PracticeLink
                  key={m.id}
                  {...base}
                  markId={m.id}
                  label={`Practice ${qualifier} ${m.value} Mark Questions`}
                  className="rounded-xl border border-gray-800 bg-gray-900 hover:bg-gray-800 hover:border-blue-500/40 transition-all p-5 text-left group flex flex-col gap-3"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-gray-100 leading-snug">
                      {qualifier} {m.value} Mark Questions
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">
                      {m.value === 1
                        ? "Short answer — 1 mark each"
                        : m.value <= 3
                        ? `Short answer — ${m.value} marks each`
                        : `Long answer — ${m.value} marks each`}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white bg-blue-600 group-hover:bg-blue-500 transition-colors px-3 py-1.5 rounded-lg self-start">
                    Practice {m.value} Mark Questions →
                  </span>
                </PracticeLink>
              ))}
              <PracticeLink
                {...base}
                label={`Practice all ${qualifier} questions`}
                className="rounded-xl border border-blue-500/30 bg-blue-600/10 hover:bg-blue-600/20 transition-all p-5 text-left group flex flex-col gap-3"
              >
                <div>
                  <h3 className="text-sm font-semibold text-gray-100 leading-snug">All {qualifier} Questions</h3>
                  <p className="text-xs text-gray-500 mt-1">Practice all mark types together</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white bg-blue-600 group-hover:bg-blue-500 transition-colors px-3 py-1.5 rounded-lg self-start">
                  Practice All Questions →
                </span>
              </PracticeLink>
            </div>
          </section>
        )}

        {/* ── Syllabus (Units & Chapters) ──────────────────── */}
        {syllabus.units.length > 0 && (
          <section className="space-y-5">
            <h2 className="text-xl font-semibold text-white">{qualifier} Syllabus</h2>
            <p className="text-sm text-gray-400">Full unit and chapter breakdown for the {qualifier} curriculum.</p>
            <div className="space-y-3">
              {syllabus.units.map((unit) => (
                <div key={unit.id} className="rounded-xl border border-gray-800 bg-gray-900 overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-800 bg-gray-800/60">
                    <p className="text-sm font-semibold text-gray-100">{unit.name}</p>
                  </div>
                  <div className="px-4 py-3 flex flex-wrap gap-2">
                    {unit.chapters.map((ch) => (
                      <span key={ch.id} className="px-2.5 py-1 rounded-lg text-xs bg-gray-800 text-gray-400 border border-gray-700">
                        {ch.name}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── About / SEO content ──────────────────────────── */}
        {contentHtml && (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-white">About {qualifier}</h2>
            <div className="markdown-body text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: contentHtml }} />
          </section>
        )}

        {/* ── FAQ Section ──────────────────────────────────── */}
        {faqs.length > 0 && (
          <section className="space-y-5">
            <h2 className="text-xl font-semibold text-white">Frequently Asked Questions — {qualifier}</h2>
            <div className="space-y-3">
              {faqs.map((faq) => (
                <details key={faq.id} className="rounded-xl border border-gray-800 bg-gray-900 group">
                  <summary className="flex items-center justify-between px-5 py-4 cursor-pointer list-none select-none">
                    <span className="text-sm font-medium text-gray-100 pr-4">{faq.question}</span>
                    <svg className="w-4 h-4 flex-shrink-0 text-gray-500 transition-transform group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </summary>
                  <div className="px-5 pb-4 text-sm text-gray-400 leading-relaxed">{faq.answer}</div>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* ── CTA footer ──────────────────────────────────── */}
        <section className="rounded-2xl border border-blue-500/20 bg-blue-600/5 p-8 text-center space-y-4">
          <h2 className="text-xl font-bold text-white">Ready to practice {subjectName || "questions"}?</h2>
          <p className="text-sm text-gray-400">Join thousands of students practising {qualifier} questions on OpenSchools.</p>
          <div className="flex flex-wrap gap-3 justify-center">
            <PracticeLink {...base} label={`Start Practising ${qualifier}`} className={btnCls}>
              {`Start Practising ${qualifier}`} {arrowSvg}
            </PracticeLink>
            <Link
              href={`/school/${boardSlug}/${gradeSlug}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-700 bg-gray-900 hover:bg-gray-800 text-sm font-medium text-gray-300 transition-colors"
            >
              Other {gradeName} Subjects <ArrowRight size={14} />
            </Link>
          </div>
        </section>

      </div>
    </div>
  );
}
