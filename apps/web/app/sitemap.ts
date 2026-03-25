import { type MetadataRoute } from "next";

export const revalidate = 3600; // rebuild sitemap hourly so new blog posts appear

const BASE = "https://openschools.space";
const API  = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

type BlogPost = {
  slug:        string;
  publishedAt: string;
  updatedAt:   string;
};

async function getPublishedPosts(): Promise<BlogPost[]> {
  try {
    const res = await fetch(`${API}/blog?published=true`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    return (await res.json()) as BlogPost[];
  } catch {
    return [];
  }
}

async function getLearnSlugs(): Promise<string[]> {
  try {
    const res = await fetch(`${API}/academic/seo/syllabi`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const list: { container_slug: string }[] = await res.json();
    return list.map((s) => s.container_slug);
  } catch {
    return [];
  }
}

type SubPageSitemapRow = {
  slug:       string;
  updated_at: string;
  syllabus: {
    board:   { slug: string } | null;
    grade:   { slug: string } | null;
    subject: { slug: string } | null;
  };
};

type QuestionSitemapRow = {
  slug:       string;
  updated_at: string;
  sub_page: {
    slug: string;
    syllabus: {
      board:   { slug: string } | null;
      grade:   { slug: string } | null;
      subject: { slug: string } | null;
    };
  };
};

type BookSitemapRow = {
  slug: string; updated_at: string;
  syllabus: { board: { slug: string } | null; grade: { slug: string } | null; subject: { slug: string } | null };
};

type BookChapterSitemapRow = {
  slug: string; updated_at: string;
  book: { slug: string; syllabus: { board: { slug: string } | null; grade: { slug: string } | null; subject: { slug: string } | null } };
};

type BookQuestionSitemapRow = {
  slug: string; updated_at: string;
  chapter: { slug: string; book: { slug: string; syllabus: { board: { slug: string } | null; grade: { slug: string } | null; subject: { slug: string } | null } } };
};

async function getQuestionSlugs(): Promise<QuestionSitemapRow[]> {
  try {
    const res = await fetch(`${API}/academic/seo/questions/sitemap`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    return res.json();
  } catch { return []; }
}

async function getBookSlugs(): Promise<BookSitemapRow[]> {
  try {
    const res = await fetch(`${API}/academic/seo/books/sitemap`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    return res.json();
  } catch { return []; }
}

async function getBookChapterSlugs(): Promise<BookChapterSitemapRow[]> {
  try {
    const res = await fetch(`${API}/academic/seo/chapters/sitemap`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    return res.json();
  } catch { return []; }
}

async function getBookQuestionSlugs(): Promise<BookQuestionSitemapRow[]> {
  try {
    const res = await fetch(`${API}/academic/seo/book-questions/sitemap`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    return res.json();
  } catch { return []; }
}

async function getSubPageSlugs(): Promise<SubPageSitemapRow[]> {
  try {
    const res = await fetch(`${API}/academic/seo/sub-pages/sitemap`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${BASE}/`,              priority: 1.0, changeFrequency: "weekly",  lastModified: new Date() },
    { url: `${BASE}/practice`,      priority: 0.9, changeFrequency: "monthly", lastModified: new Date() },
    { url: `${BASE}/blog`,          priority: 0.8, changeFrequency: "weekly",  lastModified: new Date() },
    { url: `${BASE}/school`,        priority: 0.8, changeFrequency: "monthly", lastModified: new Date() },
    { url: `${BASE}/school/cbse`,   priority: 0.7, changeFrequency: "monthly", lastModified: new Date() },
    { url: `${BASE}/school/icse`,   priority: 0.7, changeFrequency: "monthly", lastModified: new Date() },
    { url: `${BASE}/school/ib`,     priority: 0.7, changeFrequency: "monthly", lastModified: new Date() },
    { url: `${BASE}/school/isc`,    priority: 0.7, changeFrequency: "monthly", lastModified: new Date() },
    { url: `${BASE}/school/igcse`,  priority: 0.7, changeFrequency: "monthly", lastModified: new Date() },
    { url: `${BASE}/school/nios`,   priority: 0.7, changeFrequency: "monthly", lastModified: new Date() },
    { url: `${BASE}/comp-exams`,    priority: 0.7, changeFrequency: "monthly", lastModified: new Date() },
    { url: `${BASE}/higher-ed`,     priority: 0.6, changeFrequency: "monthly", lastModified: new Date() },
    { url: `${BASE}/teach-earn`,    priority: 0.6, changeFrequency: "monthly", lastModified: new Date() },
    { url: `${BASE}/what-we-do`,    priority: 0.6, changeFrequency: "monthly", lastModified: new Date() },
  ];

  const [posts, learnSlugs, subPageRows, questionRows, bookRows, bookChapterRows, bookQuestionRows] = await Promise.all([
    getPublishedPosts(), getLearnSlugs(), getSubPageSlugs(), getQuestionSlugs(),
    getBookSlugs(), getBookChapterSlugs(), getBookQuestionSlugs(),
  ]);

  const blogEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url:             `${BASE}/blog/${post.slug}`,
    lastModified:    post.updatedAt ? new Date(post.updatedAt) : new Date(post.publishedAt),
    changeFrequency: "monthly" as const,
    priority:        0.7,
  }));

  const learnEntries: MetadataRoute.Sitemap = learnSlugs.map((slug) => ({
    url:             `${BASE}/learn/${slug}`,
    changeFrequency: "weekly" as const,
    priority:        0.85,
    lastModified:    new Date(),
  }));

  const subPageEntries: MetadataRoute.Sitemap = subPageRows
    .filter((r) => r.syllabus.board && r.syllabus.grade && r.syllabus.subject)
    .map((r) => ({
      url:             `${BASE}/school/${r.syllabus.board!.slug}/${r.syllabus.grade!.slug}/${r.syllabus.subject!.slug}/${r.slug}`,
      lastModified:    r.updated_at ? new Date(r.updated_at) : new Date(),
      changeFrequency: "weekly" as const,
      priority:        0.8,
    }));

  const questionEntries: MetadataRoute.Sitemap = questionRows
    .filter((r) => r.sub_page.syllabus.board && r.sub_page.syllabus.grade && r.sub_page.syllabus.subject)
    .map((r) => ({
      url:             `${BASE}/school/${r.sub_page.syllabus.board!.slug}/${r.sub_page.syllabus.grade!.slug}/${r.sub_page.syllabus.subject!.slug}/${r.sub_page.slug}/${r.slug}`,
      lastModified:    r.updated_at ? new Date(r.updated_at) : new Date(),
      changeFrequency: "monthly" as const,
      priority:        0.75,
    }));

  const bookEntries: MetadataRoute.Sitemap = bookRows
    .filter((r) => r.syllabus.board && r.syllabus.grade && r.syllabus.subject)
    .map((r) => ({
      url:             `${BASE}/school/${r.syllabus.board!.slug}/${r.syllabus.grade!.slug}/${r.syllabus.subject!.slug}/books/${r.slug}`,
      lastModified:    r.updated_at ? new Date(r.updated_at) : new Date(),
      changeFrequency: "weekly" as const,
      priority:        0.8,
    }));

  const bookChapterEntries: MetadataRoute.Sitemap = bookChapterRows
    .filter((r) => r.book.syllabus.board && r.book.syllabus.grade && r.book.syllabus.subject)
    .map((r) => ({
      url:             `${BASE}/school/${r.book.syllabus.board!.slug}/${r.book.syllabus.grade!.slug}/${r.book.syllabus.subject!.slug}/books/${r.book.slug}/${r.slug}`,
      lastModified:    r.updated_at ? new Date(r.updated_at) : new Date(),
      changeFrequency: "weekly" as const,
      priority:        0.78,
    }));

  const bookQuestionEntries: MetadataRoute.Sitemap = bookQuestionRows
    .filter((r) => r.chapter.book.syllabus.board && r.chapter.book.syllabus.grade && r.chapter.book.syllabus.subject)
    .map((r) => ({
      url:             `${BASE}/school/${r.chapter.book.syllabus.board!.slug}/${r.chapter.book.syllabus.grade!.slug}/${r.chapter.book.syllabus.subject!.slug}/books/${r.chapter.book.slug}/${r.chapter.slug}/${r.slug}`,
      lastModified:    r.updated_at ? new Date(r.updated_at) : new Date(),
      changeFrequency: "monthly" as const,
      priority:        0.75,
    }));

  return [...staticPages, ...learnEntries, ...subPageEntries, ...questionEntries, ...bookEntries, ...bookChapterEntries, ...bookQuestionEntries, ...blogEntries];
}
