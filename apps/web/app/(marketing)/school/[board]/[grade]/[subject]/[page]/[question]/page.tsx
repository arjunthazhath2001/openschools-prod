import Link from "next/link";
import { notFound } from "next/navigation";
import { marked } from "marked";
import "github-markdown-css/github-markdown-dark.css";
import type { Metadata } from "next";

export const revalidate = 3600;

/* ─── Types ───────────────────────────────────────────────── */

type QuestionSummary = { slug: string; question_number: number; meta_title: string };
type SiblingPage     = { slug: string; title: string; page_type: string };

type QuestionDetail = {
  id:               number;
  slug:             string;
  question_number:  number;
  question_text:    string;
  answer_text:      string;
  meta_title:       string;
  meta_description: string;
  sub_page: {
    id:        number;
    slug:      string;
    title:     string;
    page_type: string;
    questions: QuestionSummary[];
    syllabus: {
      board:   { name: string; slug: string };
      grade:   { name: string; slug: string };
      subject: { name: string; slug: string };
      syllabus_sub_pages: SiblingPage[];
    };
  };
};

/* ─── Data fetching ───────────────────────────────────────── */

async function getQuestion(
  boardSlug: string, gradeSlug: string, subjectSlug: string,
  pageSlug: string, questionSlug: string,
): Promise<QuestionDetail | null> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  const res = await fetch(
    `${apiUrl}/academic/school/boards/${boardSlug}/grades/${gradeSlug}/subjects/${subjectSlug}/sub-pages/${pageSlug}/questions/${questionSlug}`,
    { next: { revalidate: 3600 } },
  );
  if (!res.ok) return null;
  return res.json();
}

/* ─── generateStaticParams ────────────────────────────────── */

export async function generateStaticParams() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  try {
    const res = await fetch(`${apiUrl}/academic/seo/questions/sitemap`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const rows: {
      slug: string;
      sub_page: { slug: string; syllabus: { board: { slug: string }; grade: { slug: string }; subject: { slug: string } } };
    }[] = await res.json();
    return rows.map((r) => ({
      board:    r.sub_page.syllabus.board.slug,
      grade:    r.sub_page.syllabus.grade.slug,
      subject:  r.sub_page.syllabus.subject.slug,
      page:     r.sub_page.slug,
      question: r.slug,
    }));
  } catch {
    return [];
  }
}

/* ─── Metadata ────────────────────────────────────────────── */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ board: string; grade: string; subject: string; page: string; question: string }>;
}): Promise<Metadata> {
  const { board, grade, subject, page, question } = await params;
  const q = await getQuestion(board, grade, subject, page, question);
  if (!q) return { title: "Not found | OpenSchools" };
  return {
    title:       q.meta_title       || `Q.${q.question_number} Solution | OpenSchools`,
    description: q.meta_description || undefined,
    alternates:  { canonical: `https://openschools.space/school/${board}/${grade}/${subject}/${page}/${question}` },
    openGraph: {
      title:       q.meta_title       || `Q.${q.question_number} Solution`,
      description: q.meta_description || undefined,
      type:        "article",
    },
  };
}

/* ─── Page ────────────────────────────────────────────────── */

export default async function QuestionPage({
  params,
}: {
  params: Promise<{ board: string; grade: string; subject: string; page: string; question: string }>;
}) {
  const { board: boardSlug, grade: gradeSlug, subject: subjectSlug, page: pageSlug, question: questionSlug } = await params;
  const q = await getQuestion(boardSlug, gradeSlug, subjectSlug, pageSlug, questionSlug);

  if (!q) notFound();

  const { sub_page }  = q;
  const { syllabus }  = sub_page;
  const boardName     = syllabus.board.name;
  const gradeName     = syllabus.grade.name;
  const subjectName   = syllabus.subject.name;

  const questionHtml = q.question_text ? await marked(q.question_text) : null;
  const answerHtml   = q.answer_text   ? await marked(q.answer_text)   : null;

  // Schema: HowTo or Article for question solutions
  const articleJsonLd = {
    "@context":        "https://schema.org",
    "@type":           "Article",
    headline:          q.meta_title || `Q.${q.question_number} Solution`,
    description:       q.meta_description || undefined,
    author:            { "@type": "Organization", name: "OpenSchools" },
    publisher:         { "@type": "Organization", name: "OpenSchools", url: "https://openschools.space" },
    educationalLevel:  gradeName,
    about:             subjectName,
  };

  // All questions in same chapter — for the sidebar navigation table
  const allQuestions = sub_page.questions ?? [];
  const currentIndex = allQuestions.findIndex((x) => x.slug === questionSlug);
  const prevQ        = currentIndex > 0                    ? allQuestions[currentIndex - 1] : null;
  const nextQ        = currentIndex < allQuestions.length - 1 ? allQuestions[currentIndex + 1] : null;

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />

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
          <Link href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/${pageSlug}`} className="hover:text-gray-300 transition-colors">{sub_page.title}</Link>
          <span>/</span>
          <span className="text-gray-400">Q. {q.question_number}</span>
        </nav>
      </div>

      <div className="max-w-5xl mx-auto px-4 pt-8 pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_260px] gap-10">

          {/* ── Main column ─────────────────────────────────── */}
          <div className="space-y-10">

            {/* Hero */}
            <section className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30">{boardName}</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs bg-blue-600/20 text-blue-300 border border-blue-600/30">{gradeName}</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs bg-blue-700/20 text-blue-200 border border-blue-700/30">{subjectName}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                {q.meta_title || `Question ${q.question_number} Solution — ${sub_page.title}`}
              </h1>
            </section>

            {/* Question text */}
            {questionHtml && (
              <section className="space-y-3">
                <h2 className="text-base font-semibold text-gray-300 uppercase tracking-wide">Question {q.question_number}</h2>
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-5 py-4">
                  <div className="markdown-body text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: questionHtml }} />
                </div>
              </section>
            )}

            {/* Answer */}
            {answerHtml && (
              <section className="space-y-3">
                <h2 className="text-base font-semibold text-gray-300 uppercase tracking-wide">Solution</h2>
                <div className="rounded-xl border border-green-500/20 bg-green-500/5 px-5 py-4">
                  <div className="markdown-body text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: answerHtml }} />
                </div>
              </section>
            )}

            {/* Prev / Next navigation */}
            <div className="flex gap-3 pt-2">
              {prevQ ? (
                <Link
                  href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/${pageSlug}/${prevQ.slug}`}
                  className="flex-1 rounded-xl border border-gray-700 bg-gray-900 hover:bg-gray-800 px-4 py-3 text-left transition-colors"
                >
                  <p className="text-xs text-gray-500 mb-0.5">← Previous</p>
                  <p className="text-sm font-medium text-gray-200">Q. {prevQ.question_number}</p>
                </Link>
              ) : <div className="flex-1" />}
              {nextQ && (
                <Link
                  href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/${pageSlug}/${nextQ.slug}`}
                  className="flex-1 rounded-xl border border-gray-700 bg-gray-900 hover:bg-gray-800 px-4 py-3 text-right transition-colors"
                >
                  <p className="text-xs text-gray-500 mb-0.5">Next →</p>
                  <p className="text-sm font-medium text-gray-200">Q. {nextQ.question_number}</p>
                </Link>
              )}
            </div>

            {/* Back to chapter */}
            <div className="rounded-2xl border border-blue-500/20 bg-blue-600/5 p-6 text-center space-y-3">
              <p className="text-sm font-semibold text-white">See all questions in this chapter</p>
              <Link
                href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/${pageSlug}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors"
              >
                ← Back to {sub_page.title}
              </Link>
            </div>

          </div>

          {/* ── Sidebar — all questions in chapter ──────────── */}
          {allQuestions.length > 0 && (
            <aside className="lg:sticky lg:top-24 self-start space-y-3">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">All Questions</p>
              <div className="rounded-xl border border-gray-800 bg-gray-900 overflow-hidden">
                <div className="max-h-[70vh] overflow-y-auto">
                  {allQuestions.map((aq) => {
                    const isCurrent = aq.slug === questionSlug;
                    return (
                      <Link
                        key={aq.slug}
                        href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/${pageSlug}/${aq.slug}`}
                        className={`flex items-center gap-3 px-4 py-2.5 border-b border-gray-800/50 last:border-0 text-xs transition-colors ${
                          isCurrent
                            ? "bg-blue-600/20 text-blue-300 font-semibold"
                            : "text-gray-400 hover:bg-gray-800/60 hover:text-gray-200"
                        }`}
                      >
                        <span className="w-6 text-right font-mono text-gray-500 flex-shrink-0">{aq.question_number}</span>
                        <span className="truncate">Question {aq.question_number}</span>
                        {isCurrent && <span className="ml-auto text-blue-400">●</span>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            </aside>
          )}

        </div>
      </div>
    </div>
  );
}
