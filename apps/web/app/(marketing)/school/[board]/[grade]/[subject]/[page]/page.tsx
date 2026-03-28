import Link from "next/link";
import { notFound } from "next/navigation";
import { marked } from "marked";
import "github-markdown-css/github-markdown-dark.css";
import type { Metadata } from "next";

export const revalidate = 3600;

/* ─── Types ───────────────────────────────────────────────── */

type SubPageFaq      = { id: number; question: string; answer: string };
type SiblingPage     = { slug: string; page_type: string; title: string };
type QuestionSummary = { slug: string; question_number: number; meta_title: string };
type ChildPage       = { id: number; slug: string; title: string; page_type: string; sort_order: number };

type SubPageDetail = {
  id:               number;
  slug:             string;
  page_type:        string;
  title:            string;
  meta_title:       string;
  meta_description: string;
  content:          string;
  faqs:             SubPageFaq[];
  questions:        QuestionSummary[];
  children:         ChildPage[];
  syllabus: {
    id:             number;
    title:          string;
    container_slug: string;
    board:          { name: string; slug: string };
    grade:          { name: string; slug: string };
    subject:        { name: string; slug: string };
    syllabus_sub_pages: SiblingPage[];
  };
};

/* ─── Page type labels (for breadcrumb + headings) ────────── */

const PAGE_TYPE_LABEL: Record<string, string> = {
  "syllabus":             "Syllabus",
  "chapters":             "Chapters",
  "important-questions":  "Important Questions",
  "revision-notes":       "Revision Notes",
  "previous-year-papers": "Previous Year Papers",
  "sample-papers":        "Sample Papers",
  "ncert-solutions":      "NCERT Solutions",
  "author-solutions":     "Solutions",
  "generic":              "Study Material",
};

/* ─── Data fetching ───────────────────────────────────────── */

async function getSubPage(
  boardSlug: string,
  gradeSlug: string,
  subjectSlug: string,
  pageSlug: string,
): Promise<SubPageDetail | null> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  const res = await fetch(
    `${apiUrl}/academic/school/boards/${boardSlug}/grades/${gradeSlug}/subjects/${subjectSlug}/sub-pages/${pageSlug}`,
    { next: { revalidate: 3600 } },
  );
  if (!res.ok) return null;
  return res.json();
}

/* ─── generateStaticParams ────────────────────────────────── */

export async function generateStaticParams() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  try {
    const res = await fetch(`${apiUrl}/academic/seo/sub-pages/sitemap`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const rows: { slug: string; syllabus: { board: { slug: string }; grade: { slug: string }; subject: { slug: string } } }[] =
      await res.json();
    return rows.map((r) => ({
      board:   r.syllabus.board.slug,
      grade:   r.syllabus.grade.slug,
      subject: r.syllabus.subject.slug,
      page:    r.slug,
    }));
  } catch {
    return [];
  }
}

/* ─── Metadata ────────────────────────────────────────────── */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ board: string; grade: string; subject: string; page: string }>;
}): Promise<Metadata> {
  const { board, grade, subject, page } = await params;
  const subPage = await getSubPage(board, grade, subject, page);
  if (!subPage) return { title: "Not found | OpenSchools" };
  return {
    title:       subPage.meta_title       || subPage.title || "OpenSchools",
    description: subPage.meta_description || undefined,
    alternates:  { canonical: `https://openschools.space/school/${board}/${grade}/${subject}/${page}` },
    openGraph: {
      title:       subPage.meta_title       || subPage.title,
      description: subPage.meta_description || undefined,
      type:        "website",
    },
  };
}

/* ─── Page ────────────────────────────────────────────────── */

export default async function SyllabusSubPage({
  params,
}: {
  params: Promise<{ board: string; grade: string; subject: string; page: string }>;
}) {
  const { board: boardSlug, grade: gradeSlug, subject: subjectSlug, page: pageSlug } = await params;
  const subPage = await getSubPage(boardSlug, gradeSlug, subjectSlug, pageSlug);

  if (!subPage) notFound();

  const { syllabus } = subPage;
  const boardName   = syllabus.board.name;
  const gradeName   = syllabus.grade.name;
  const subjectName = syllabus.subject.name;

  const contentHtml = subPage.content ? await marked(subPage.content) : null;
  const faqs        = subPage.faqs ?? [];
  const questions   = subPage.questions ?? [];
  const children    = subPage.children ?? [];

  const faqJsonLd = faqs.length > 0 ? {
    "@context": "https://schema.org",
    "@type":    "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type":        "Question",
      name:           f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  } : null;

  // Sibling sub-pages for nav (exclude current)
  const siblings = syllabus.syllabus_sub_pages.filter((s) => s.slug !== pageSlug);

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
          <Link href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}`} className="hover:text-gray-300 transition-colors">{subjectName}</Link>
          <span>/</span>
          <span className="text-gray-400">{PAGE_TYPE_LABEL[subPage.page_type] ?? subPage.title}</span>
        </nav>
      </div>

      <div className="max-w-5xl mx-auto px-4 pt-8 pb-24 space-y-14">

        {/* ── Hero ──────────────────────────────────────────── */}
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {boardName   && <span className="px-2.5 py-0.5 rounded-full text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30">{boardName}</span>}
            {gradeName   && <span className="px-2.5 py-0.5 rounded-full text-xs bg-blue-600/20 text-blue-300 border border-blue-600/30">{gradeName}</span>}
            {subjectName && <span className="px-2.5 py-0.5 rounded-full text-xs bg-blue-700/20 text-blue-200 border border-blue-700/30">{subjectName}</span>}
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
            {subPage.title}
          </h1>
          {subPage.meta_description && (
            <p className="text-gray-400 text-base leading-relaxed max-w-2xl">
              {subPage.meta_description}
            </p>
          )}
        </section>

        {/* ── Main content (markdown) ───────────────────────── */}
        {contentHtml && (
          <section>
            <style>{`
              .markdown-body { width: 100% !important; max-width: 100% !important; }
              .markdown-body table { display: table !important; width: 100% !important; max-width: 100% !important; overflow: visible !important; white-space: normal; border-collapse: collapse; border: 1px solid #4b5563; }
              .markdown-body table th { white-space: normal; word-break: break-word; vertical-align: top; background-color: #1f2937; color: #f9fafb; border: 1px solid #4b5563; padding: 10px 14px; }
              .markdown-body table td { white-space: normal; word-break: break-word; vertical-align: top; border: 1px solid #374151; padding: 10px 14px; }
              .markdown-body table tr:nth-child(even) td { background-color: #111827; }
            `}</style>
            <div className="markdown-body text-sm leading-relaxed w-full" dangerouslySetInnerHTML={{ __html: contentHtml }} />
          </section>
        )}

        {/* ── Child sub-pages (hub pages listing chapters) ────────── */}
        {children.length > 0 && (
          <section className="space-y-5">
            <h2 className="text-xl font-semibold text-white">
              Chapters — {subPage.title}
            </h2>
            <p className="text-sm text-gray-400">
              Select a chapter to view its questions and solutions.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {children.map((child) => (
                <Link
                  key={child.slug}
                  href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/${child.slug}`}
                  className="group flex items-center gap-3 rounded-xl border border-gray-800 bg-gray-900 px-4 py-3.5 hover:border-blue-500/50 hover:bg-gray-800/60 transition-colors"
                >
                  <span className="text-sm font-medium text-gray-200 group-hover:text-white transition-colors flex-1">
                    {child.title}
                  </span>
                  <svg className="w-4 h-4 text-gray-600 group-hover:text-blue-400 flex-shrink-0 transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ── Questions list (for chapter/author-solutions pages) ──── */}
        {questions.length > 0 && (
          <section className="space-y-5">
            <h2 className="text-xl font-semibold text-white">
              All Questions — {subPage.title}
            </h2>
            <p className="text-sm text-gray-400">
              Click any question to view its complete step-by-step solution.
            </p>
            <div className="rounded-xl border border-gray-800 bg-gray-900 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800 bg-gray-800/60">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 w-16">Q. No</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400">Question</th>
                  </tr>
                </thead>
                <tbody>
                  {questions.map((q) => (
                    <tr key={q.slug} className="border-b border-gray-800/50 last:border-0 hover:bg-gray-800/40 transition-colors">
                      <td className="px-4 py-3 text-gray-500 font-mono text-xs">{q.question_number}</td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/${pageSlug}/${q.slug}`}
                          className="text-blue-400 hover:text-blue-300 hover:underline transition-colors"
                        >
                          {q.meta_title || `Question ${q.question_number} Solution`}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* ── FAQ Section ──────────────────────────────────── */}
        {faqs.length > 0 && (
          <section className="space-y-5">
            <h2 className="text-xl font-semibold text-white">Frequently Asked Questions</h2>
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

        {/* ── Sibling navigation ────────────────────────────── */}
        {siblings.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">
              More {subjectName} Resources
            </h2>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}`}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-900 border border-gray-700 text-gray-300 hover:border-blue-500/50 hover:text-white transition-colors"
              >
                Overview
              </Link>
              {siblings.map((s) => (
                <Link
                  key={s.slug}
                  href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/${s.slug}`}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-900 border border-gray-700 text-gray-300 hover:border-blue-500/50 hover:text-white transition-colors"
                >
                  {s.title}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ── CTA footer ──────────────────────────────────── */}
        <section className="rounded-2xl border border-blue-500/20 bg-blue-600/5 p-8 text-center space-y-4">
          <h2 className="text-xl font-bold text-white">Practice {subjectName} Questions</h2>
          <p className="text-sm text-gray-400">
            Put your knowledge to the test with {boardName} {gradeName} {subjectName} practice questions on OpenSchools.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link
              href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors"
            >
              Go to {subjectName} Hub →
            </Link>
            <Link
              href={`/school/${boardSlug}/${gradeSlug}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-700 bg-gray-900 hover:bg-gray-800 text-sm font-medium text-gray-300 transition-colors"
            >
              Other {gradeName} Subjects
            </Link>
          </div>
        </section>

      </div>
    </div>
  );
}
