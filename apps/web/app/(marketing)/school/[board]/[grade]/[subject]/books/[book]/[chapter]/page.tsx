import Link from "next/link";
import { notFound } from "next/navigation";
import { marked } from "marked";
import "github-markdown-css/github-markdown-dark.css";
import type { Metadata } from "next";

export const revalidate = 3600;

type QuestionSummary = { slug: string; question_number: number; meta_title: string };

type ChapterDetail = {
  id: number; slug: string; chapter_number: number; name: string;
  meta_title: string; meta_description: string; content: string;
  questions: QuestionSummary[];
  book: {
    id: number; slug: string; name: string; author: string; edition: string;
    chapters: { slug: string; chapter_number: number; name: string }[];
    syllabus: {
      board: { name: string; slug: string };
      grade: { name: string; slug: string };
      subject: { name: string; slug: string };
    };
  };
};

async function getChapter(
  board: string, grade: string, subject: string, book: string, chapter: string
): Promise<ChapterDetail | null> {
  const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  const res = await fetch(
    `${api}/academic/school/boards/${board}/grades/${grade}/subjects/${subject}/books/${book}/chapters/${chapter}`,
    { next: { revalidate: 3600 } }
  );
  if (!res.ok) return null;
  return res.json();
}

export async function generateStaticParams() {
  const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  try {
    const res = await fetch(`${api}/academic/seo/chapters/sitemap`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const rows: {
      slug: string;
      book: { slug: string; syllabus: { board: { slug: string }; grade: { slug: string }; subject: { slug: string } } };
    }[] = await res.json();
    return rows.map((r) => ({
      board:   r.book.syllabus.board.slug,
      grade:   r.book.syllabus.grade.slug,
      subject: r.book.syllabus.subject.slug,
      book:    r.book.slug,
      chapter: r.slug,
    }));
  } catch { return []; }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ board: string; grade: string; subject: string; book: string; chapter: string }>;
}): Promise<Metadata> {
  const { board, grade, subject, book, chapter } = await params;
  const data = await getChapter(board, grade, subject, book, chapter);
  if (!data) return { title: "Not found | OpenSchools" };
  return {
    title:       data.meta_title       || `${data.name} — ${data.book.name}`,
    description: data.meta_description || undefined,
    alternates:  { canonical: `https://openschools.space/school/${board}/${grade}/${subject}/books/${book}/${chapter}` },
  };
}

export default async function ChapterPage({
  params,
}: {
  params: Promise<{ board: string; grade: string; subject: string; book: string; chapter: string }>;
}) {
  const { board: boardSlug, grade: gradeSlug, subject: subjectSlug, book: bookSlug, chapter: chapterSlug } = await params;
  const data = await getChapter(boardSlug, gradeSlug, subjectSlug, bookSlug, chapterSlug);
  if (!data) notFound();

  const { book } = data;
  const { syllabus } = book;
  const contentHtml = data.content ? await marked(data.content) : null;

  // sort sibling chapters
  const siblings = [...book.chapters].sort((a, b) => a.chapter_number - b.chapter_number);

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Breadcrumb */}
      <div className="max-w-6xl mx-auto px-4 pt-24 pb-2">
        <nav className="text-xs text-gray-500 flex flex-wrap gap-1 items-center">
          <Link href="/school" className="hover:text-gray-300">School</Link><span>/</span>
          <Link href={`/school/${boardSlug}`} className="hover:text-gray-300">{syllabus.board.name}</Link><span>/</span>
          <Link href={`/school/${boardSlug}/${gradeSlug}`} className="hover:text-gray-300">{syllabus.grade.name}</Link><span>/</span>
          <Link href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}`} className="hover:text-gray-300">{syllabus.subject.name}</Link><span>/</span>
          <Link href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/books/${bookSlug}`} className="hover:text-gray-300">{book.name}</Link><span>/</span>
          <span className="text-gray-400">{data.name}</span>
        </nav>
      </div>

      <div className="max-w-6xl mx-auto px-4 pt-8 pb-24">
        <div className="flex gap-8">

          {/* ── Main content ── */}
          <div className="flex-1 min-w-0 space-y-10">

            {/* Hero */}
            <section className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30">{syllabus.board.name}</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs bg-blue-600/20 text-blue-300 border border-blue-600/30">{syllabus.grade.name}</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs bg-violet-600/20 text-violet-300 border border-violet-600/30">by {book.author}</span>
              </div>
              <p className="text-sm text-gray-500">Chapter {data.chapter_number}</p>
              <h1 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
                {data.meta_title || data.name}
              </h1>
              {data.meta_description && (
                <p className="text-gray-400 text-base leading-relaxed max-w-2xl">{data.meta_description}</p>
              )}
            </section>

            {/* Questions table */}
            {data.questions.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-xl font-semibold text-white">All Questions & Solutions</h2>
                <p className="text-sm text-gray-400">
                  Click any question to view the complete step-by-step solution.
                </p>
                <div className="rounded-xl border border-gray-800 bg-gray-900 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-800 bg-gray-800/60">
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 w-16">Q. No</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400">Question</th>
                        <th className="px-4 py-3 w-20"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.questions.map((q) => (
                        <tr key={q.slug} className="border-b border-gray-800/50 last:border-0 hover:bg-gray-800/40 transition-colors group">
                          <td className="px-4 py-3.5 text-gray-500 font-mono text-xs">{q.question_number}</td>
                          <td className="px-4 py-3.5">
                            <Link
                              href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/books/${bookSlug}/${chapterSlug}/${q.slug}`}
                              className="text-blue-400 hover:text-blue-300 hover:underline transition-colors"
                            >
                              {q.meta_title || `Question ${q.question_number}`}
                            </Link>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <Link
                              href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/books/${bookSlug}/${chapterSlug}/${q.slug}`}
                              className="text-xs text-blue-500 hover:text-blue-400 font-medium"
                            >
                              View →
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Markdown content */}
            {contentHtml && (
              <section>
                <div className="markdown-body text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: contentHtml }} />
              </section>
            )}

            {/* CTA */}
            <section className="rounded-2xl border border-blue-500/20 bg-blue-600/5 p-6 text-center space-y-3">
              <p className="text-sm font-semibold text-white">
                Explore all chapters of {book.name}
              </p>
              <Link
                href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/books/${bookSlug}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors"
              >
                ← Back to {book.name}
              </Link>
            </section>
          </div>

          {/* ── Sidebar: chapter list ── */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="sticky top-24 space-y-2">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Chapters in {book.name}
              </p>
              <div className="rounded-xl border border-gray-800 bg-gray-900 overflow-hidden">
                {siblings.map((ch) => (
                  <Link
                    key={ch.slug}
                    href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/books/${bookSlug}/${ch.slug}`}
                    className={`flex items-center gap-3 px-4 py-3 border-b border-gray-800/50 last:border-0 transition-colors text-xs ${
                      ch.slug === chapterSlug
                        ? "bg-blue-600/10 text-blue-400 border-l-2 border-l-blue-500"
                        : "text-gray-400 hover:bg-gray-800/50 hover:text-gray-200"
                    }`}
                  >
                    <span className="font-mono text-gray-600 w-5 flex-shrink-0">{ch.chapter_number}</span>
                    <span className="truncate">{ch.name}</span>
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
