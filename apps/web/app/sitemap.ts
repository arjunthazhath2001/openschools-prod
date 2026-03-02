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

  const posts = await getPublishedPosts();
  const blogEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url:             `${BASE}/blog/${post.slug}`,
    lastModified:    post.updatedAt ? new Date(post.updatedAt) : new Date(post.publishedAt),
    changeFrequency: "monthly" as const,
    priority:        0.7,
  }));

  return [...staticPages, ...blogEntries];
}
