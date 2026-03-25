import Link from "next/link";
import { notFound } from "next/navigation";
import { marked } from "marked";
import "github-markdown-css/github-markdown-dark.css";
import type { Metadata } from "next";

export const revalidate = 3600;

type ChapterSummary = { slug: string; chapter_number: number; name: string; meta_title: string; meta_description: string };

type BookDetail = {
  id: number; slug: string; name: string; author: string; edition: string;
  meta_title: string; meta_description: string; content: string;
  chapters: ChapterSummary[];
  syllabus: { board: { name: string; slug: string }; grade: { name: string; slug: string }; subject: { name: string; slug: string } };
};

async function getBook(board: string, grade: string, subject: string, book: string): Promise<BookDetail | null> {
  const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  const res = await fetch(`${api}/academic/school/boards/${board}/grades/${grade}/subjects/${subject}/books/${book}`, { next: { revalidate: 3600 } });
  if (!res.ok) return null;
  return res.json();
}

export async function generateStaticParams() {
  const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  try {
    const res = await fetch(`${api}/academic/seo/books/sitemap`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const rows: { slug: string; syllabus: { board: { slug: string }; grade: { slug: string }; subject: { slug: string } } }[] = await res.json();
    return rows.map((r) => ({ board: r.syllabus.board.slug, grade: r.syllabus.grade.slug, subject: r.syllabus.subject.slug, book: r.slug }));
  } catch { return []; }
}

export async function generateMetadata({ params }: { params: Promise<{ board: string; grade: string; subject: string; book: string }> }): Promise<Metadata> {
  const { board, grade, subject, book } = await params;
  const data = await getBook(board, grade, subject, book);
  if (!data) return { title: "Not found | OpenSchools" };
  return {
    title:       data.meta_title       || data.name,
    description: data.meta_description || undefined,
    alternates:  { canonical: `https://openschools.space/school/${board}/${grade}/${subject}/books/${book}` },
  };
}

export default async function BookPage({ params }: { params: Promise<{ board: string; grade: string; subject: string; book: string }> }) {
  const { board: boardSlug, grade: gradeSlug, subject: subjectSlug, book: bookSlug } = await params;
  const data = await getBook(boardSlug, gradeSlug, subjectSlug, bookSlug);
  if (!data) notFound();

  const { syllabus } = data;
  const contentHtml = data.content ? await marked(data.content) : null;

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <div className="max-w-5xl mx-auto px-4 pt-24 pb-2">
        <nav className="text-xs text-gray-500 flex flex-wrap gap-1 items-center">
          <Link href="/school" className="hover:text-gray-300">School</Link><span>/</span>
          <Link href={`/school/${boardSlug}`} className="hover:text-gray-300">{syllabus.board.name}</Link><span>/</span>
          <Link href={`/school/${boardSlug}/${gradeSlug}`} className="hover:text-gray-300">{syllabus.grade.name}</Link><span>/</span>
          <Link href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}`} className="hover:text-gray-300">{syllabus.subject.name}</Link><span>/</span>
          <span className="text-gray-400">{data.name}</span>
        </nav>
      </div>

      <div className="max-w-5xl mx-auto px-4 pt-8 pb-24 space-y-12">
        <section className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30">{syllabus.board.name}</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs bg-blue-600/20 text-blue-300 border border-blue-600/30">{syllabus.grade.name}</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs bg-violet-600/20 text-violet-300 border border-violet-600/30">by {data.author}</span>
            {data.edition && <span className="px-2.5 py-0.5 rounded-full text-xs bg-gray-700/50 text-gray-400 border border-gray-600/30">{data.edition}</span>}
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white">{data.meta_title || data.name}</h1>
          {data.meta_description && <p className="text-gray-400 text-base leading-relaxed max-w-2xl">{data.meta_description}</p>}
        </section>

        {data.chapters.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-white">Chapters</h2>
            <div className="rounded-xl border border-gray-800 bg-gray-900 overflow-hidden">
              {data.chapters.map((ch) => (
                <Link
                  key={ch.slug}
                  href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}/books/${bookSlug}/${ch.slug}`}
                  className="flex items-center gap-4 px-5 py-4 border-b border-gray-800/50 last:border-0 hover:bg-gray-800/50 transition-colors group"
                >
                  <span className="font-mono text-sm text-gray-500 w-8 flex-shrink-0">{ch.chapter_number}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-100 group-hover:text-white">{ch.name}</p>
                    {ch.meta_description && <p className="text-xs text-gray-500 mt-0.5 truncate">{ch.meta_description}</p>}
                  </div>
                  <svg className="w-4 h-4 text-gray-600 group-hover:text-blue-400 transition-colors flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </Link>
              ))}
            </div>
          </section>
        )}

        {contentHtml && (
          <section>
            <div className="markdown-body text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: contentHtml }} />
          </section>
        )}

        <section className="rounded-2xl border border-blue-500/20 bg-blue-600/5 p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-white">Practice {syllabus.subject.name} Questions</p>
          <Link href={`/school/${boardSlug}/${gradeSlug}/${subjectSlug}`} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors">
            ← Back to {syllabus.subject.name} Hub
          </Link>
        </section>
      </div>
    </div>
  );
}
