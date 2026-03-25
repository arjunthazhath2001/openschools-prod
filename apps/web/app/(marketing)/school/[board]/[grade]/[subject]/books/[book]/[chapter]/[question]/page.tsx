import Link from "next/link";
import { notFound } from "next/navigation";
import { marked } from "marked";
import "github-markdown-css/github-markdown-dark.css";
import type { Metadata } from "next";

export const revalidate = 3600;

type BookQuestionDetail = {
  id: number; slug: string; question_number: number;
  question_text: string; answer_text: string;
  meta_title: string; meta_description: string;
  chapter: {
    id: number; slug: string; chapter_number: number; name: string;
    questions: { slug: string; question_number: number; meta_title: string }[];
    book: {
      id: number; slug: string; name: string; author: string; edition: string;
      syllabus: {
        board: { name: string; slug: string };
        grade: { name: string; slug: string };
        subject: { name: string; slug: string };
      };
    };
  };
};

async function getQuestion(
  board: string, grade: string, subject: string,
  book: string, chapter: string, question: string
): Promise<BookQuestionDetail | null> {
  const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  const res = await fetch(
    `${api}/academic/school/boards/${board}/grades/${grade}/subjects/${subject}/books/${book}/chapters/${chapter}/questions/${question}`,
    { next: { revalidate: 3600 } }
  );
  if (!res.ok) return null;
  return res.json();
}

export async function generateStaticParams() {
  const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  try {
    const res = await fetch(`${api}/academic/seo/book-questions/sitemap`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const rows: {
      slug: string;
      chapter: { slug: string; book: { slug: string; syllabus: { board: { slug: string }; grade: { slug: string }; subject: { slug: string } } } };
    }[] = await res.json();
    return rows.map((r) => ({
      board:    r.chapter.book.syllabus.board.slug,
      grade:    r.chapter.book.syllabus.grade.slug,
      subject:  r.chapter.book.syllabus.subject.slug,
      book:     r.chapter.book.slug,
      chapter:  r.chapter.slug,
      question: r.slug,
    }));
  } catch { return []; }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ board: string; grade: string; subject: string; book: string; chapter: string; question: string }>;
}): Promise<Metadata> {
  const { board, grade, subject, book, chapter, question } = await params;
  const data = await getQuestion(board, grade, subject, book, chapter, question);
  if (!data) return { title: "Not found | OpenSchools" };
  const title = data.meta_title || `Question ${data.question_number} — ${data.chapter.name} | ${data.chapter.book.name}`;
  return {
    title,
    description: data.meta_description || undefined,
    alternates: {
      canonical: `https://openschools.space/school/${board}/${grade}/${subject}/books/${book}/${chapter}/${question}`,
    },
    openGraph: { title, description: data.meta_description || undefined, type: "article" },
  };
}

export default async function BookQuestionPage({
  params,
}: {
  params: Promise<{ board: string; grade: string; subject: string; book: string; chapter: string; question: string }>;
}) {
  const {
    board: boardSlug, grade: gradeSlug, subject: subjectSlug,
    book: bookSlug, chapter: chapterSlug, question: questionSlug,
  } = await params;

  const data = await getQuestion(boardSlug, gradeSlug, subjectSlug, bookSlug, chapterSlug, questionSlug);
  if (!data) notFound();

  const { chapter } = data;
  const { book } = chapter;
  const { syllabus } = book;

  const answerHtml = data.answer_text ? await marked(data.answer_text) : null;

  // sorted siblings for prev/next
  const siblings = [...chapter.questions].sort((a, b) => a.question_number - b.question_number);
  const currentIdx = siblings.findIndex((q) => q.slug === questionSlug);
  const prevQ = currentIdx > 0 ? siblings[currentIdx - 1] : null;
  const nextQ = currentIdx < siblings.length - 1 ? siblings[currentIdx + 1] : null;

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: data.meta_title || `Question ${data.question_number} Solution — ${chapter.name}`,
    description: data.meta_description || undefined,
    author: { "@type": "Organization", name: "OpenSchools" },
    publisher: { "@type": "Organization", name: "OpenSchools", url: "https://openschools.space" },
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />

      {/* Breadcrumb */}
      <div className="max-w-6xl mx-auto px-4 pt-24 pb-2">
        <nav className="text-xs text-gray-500 flex flex-wrap gap-1 items-center">
          <Link href="/school" className="hover:text-gray-300">School</Link><span>/</span>
          <Link href={`/school/${boardSlug}`} className="hover:text-gray-300">{syllabus.board.name}</Link><span>/</span>
          <Link href={`/school/${boardSlug}/${gradeSlug}`} className="hover:text-gray-300">{syllabus.grade.name}</Link><span>/</span>
          <Link href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}`} className="hover:text-gray-300">{syllabus.subject.name}</Link><span>/</span>
          <Link href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/books/${bookSlug}`} className="hover:text-gray-300">{book.name}</Link><span>/</span>
          <Link href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/books/${bookSlug}/${chapterSlug}`} className="hover:text-gray-300">{chapter.name}</Link><span>/</span>
          <span className="text-gray-400">Q. {data.question_number}</span>
        </nav>
      </div>

      <div className="max-w-6xl mx-auto px-4 pt-8 pb-24">
        <div className="flex gap-8">

          {/* ── Main content ── */}
          <div className="flex-1 min-w-0 space-y-8">

            {/* Header */}
            <section className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30">{syllabus.board.name}</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs bg-blue-600/20 text-blue-300 border border-blue-600/30">{syllabus.grade.name}</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs bg-violet-600/20 text-violet-300 border border-violet-600/30">by {book.author}</span>
              </div>
              <p className="text-sm text-gray-500">
                {chapter.name} &nbsp;·&nbsp; Question {data.question_number}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                {data.meta_title || `Question ${data.question_number} — ${chapter.name}`}
              </h1>
            </section>

            {/* Question box */}
            <section className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5 space-y-2">
              <p className="text-xs font-semibold text-amber-400 uppercase tracking-wider">Question</p>
              <div className="text-gray-100 text-sm leading-relaxed whitespace-pre-wrap">{data.question_text}</div>
            </section>

            {/* Answer box */}
            {answerHtml && (
              <section className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-5 space-y-3">
                <p className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Solution</p>
                <div
                  className="markdown-body text-sm leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: answerHtml }}
                />
              </section>
            )}

            {/* Prev / Next navigation */}
            <div className="flex items-center justify-between gap-4 pt-2">
              {prevQ ? (
                <Link
                  href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/books/${bookSlug}/${chapterSlug}/${prevQ.slug}`}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-700 bg-gray-900 hover:bg-gray-800 text-sm font-medium text-gray-300 transition-colors"
                >
                  ← Q. {prevQ.question_number}
                </Link>
              ) : <div />}
              <Link
                href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/books/${bookSlug}/${chapterSlug}`}
                className="px-3 py-2 rounded-xl border border-gray-700 bg-gray-900 hover:bg-gray-800 text-xs font-medium text-gray-400 transition-colors"
              >
                All Questions
              </Link>
              {nextQ ? (
                <Link
                  href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/books/${bookSlug}/${chapterSlug}/${nextQ.slug}`}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-700 bg-gray-900 hover:bg-gray-800 text-sm font-medium text-gray-300 transition-colors"
                >
                  Q. {nextQ.question_number} →
                </Link>
              ) : <div />}
            </div>
          </div>

          {/* ── Sidebar: questions in chapter ── */}
          <aside className="hidden lg:block w-60 flex-shrink-0">
            <div className="sticky top-24 space-y-2">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                {chapter.name}
              </p>
              <div className="rounded-xl border border-gray-800 bg-gray-900 overflow-hidden max-h-[70vh] overflow-y-auto">
                {siblings.map((q) => (
                  <Link
                    key={q.slug}
                    href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/books/${bookSlug}/${chapterSlug}/${q.slug}`}
                    className={`flex items-center gap-3 px-4 py-3 border-b border-gray-800/50 last:border-0 transition-colors text-xs ${
                      q.slug === questionSlug
                        ? "bg-blue-600/10 text-blue-400 border-l-2 border-l-blue-500"
                        : "text-gray-400 hover:bg-gray-800/50 hover:text-gray-200"
                    }`}
                  >
                    <span className="font-mono text-gray-600 w-6 flex-shrink-0">Q{q.question_number}</span>
                    <span className="truncate">{q.meta_title || `Question ${q.question_number}`}</span>
                  </Link>
                ))}
              </div>
            </div>
          </aside>

        </div>
      </div>
    </div>
  );
}
