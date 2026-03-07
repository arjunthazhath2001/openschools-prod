import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Calendar } from "lucide-react";

export const metadata: Metadata = {
  title: "Blog | OpenSchools",
  description:
    "Insights, guides, and updates from OpenSchools — covering exam prep, board strategies, question bank tips, and more.",
};

export const dynamic = "force-dynamic"; // always SSR — admin publishes content at any time

/* ─── Types ───────────────────────────────────────────────── */

type PostSummary = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  publishedAt: string | null;
};

/* ─── Data fetching ───────────────────────────────────────── */

async function getPublishedPosts(): Promise<PostSummary[]> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  try {
    const res = await fetch(`${apiUrl}/blog?published=true`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/* ─── Page ────────────────────────────────────────────────── */

export default async function BlogPage() {
  const posts = await getPublishedPosts();

  return (
    <div className="flex min-h-screen" style={{ background: "var(--background)" }}>

      {/* ── Left: fixed image with overlay ── */}
      <div className="hidden lg:flex lg:w-1/2 fixed top-0 left-0 h-full flex-col justify-end">
        <img
          src="https://res.cloudinary.com/dnque9ctb/image/upload/v1772902684/download_1_hutf3k.jpg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(0,0,0,0.80) 0%, rgba(0,0,0,0.15) 55%, transparent 100%)" }}
        />
        <div className="relative z-10 px-10 pb-14">
          <p className="text-xs font-semibold tracking-widest uppercase text-blue-300 mb-3">
            OpenSchools Blog
          </p>
          <h1 className="text-4xl font-bold text-white leading-tight mb-5" style={{ textShadow: "0 2px 16px rgba(0,0,0,0.6)" }}>
            Insights &amp; Updates
          </h1>
          <ul className="space-y-3">
            {[
              "Tips and strategies for exam preparation",
              "Stories from students, teachers, and educators",
              "Updates on question banks and new features",
            ].map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-sm text-white/85">
                <span className="mt-0.5 text-blue-300 text-base leading-none">★</span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── Right: scrollable posts ── */}
      <div className="w-full lg:w-1/2 lg:ml-auto px-5 md:px-8 pb-16" style={{ paddingTop: "96px" }}>
        {/* Mobile heading */}
        <div className="lg:hidden mb-6">
          <p className="text-xs font-semibold tracking-widest uppercase text-blue-400 mb-1">OpenSchools Blog</p>
          <h1 className="text-2xl font-bold text-white">Insights &amp; Updates</h1>
        </div>

        {posts.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <p className="text-[var(--muted-foreground)] text-sm">No articles published yet. Check back soon.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.slug}`}
                className="group flex flex-col rounded-xl glass p-4 transition-all duration-200 hover:shadow-[0_8px_32px_rgba(37,99,235,0.12)] hover:-translate-y-0.5"
              >
                {post.publishedAt && (
                  <div className="flex items-center gap-1.5 text-[10px] text-[var(--muted-foreground)] mb-2">
                    <Calendar size={10} />
                    <span>{formatDate(post.publishedAt)}</span>
                  </div>
                )}
                <h2 className="text-sm font-semibold text-white leading-snug mb-2 group-hover:text-blue-400 transition-colors line-clamp-2">
                  {post.title}
                </h2>
                <p className="text-xs text-[var(--muted-foreground)] leading-relaxed flex-1 line-clamp-2">
                  {post.excerpt}
                </p>
                <div className="flex items-center gap-1 mt-3 text-[11px] font-medium text-blue-400 group-hover:gap-2 transition-all">
                  Read article
                  <ArrowRight size={11} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
