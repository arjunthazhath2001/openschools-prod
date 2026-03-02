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
    <div
      className="min-h-screen"
      style={{ background: "var(--background)" }}
    >
      {/* ── Hero ── */}
      <section className="pt-28 pb-16 px-4 text-center relative overflow-hidden">
        {/* Subtle glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 60% 40% at 50% 0%, rgba(37,99,235,0.12) 0%, transparent 70%)",
          }}
        />
        <div className="relative z-10 max-w-2xl mx-auto">
          <p className="text-xs font-semibold tracking-widest uppercase text-blue-400 mb-4">
            OpenSchools Blog
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4 leading-tight">
            Insights &amp; Updates
          </h1>
          <p className="text-[var(--muted-foreground)] text-base leading-relaxed">
            Tips, strategies, and stories for students, teachers, and educators.
          </p>
        </div>
      </section>

      {/* ── Posts grid ── */}
      <section className="max-w-5xl mx-auto px-4 pb-24">
        {posts.length === 0 ? (
          <div className="text-center py-24">
            <p className="text-[var(--muted-foreground)] text-base">
              No articles published yet. Check back soon.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.slug}`}
                className="group flex flex-col rounded-2xl glass p-6 transition-all duration-200 hover:shadow-[0_8px_32px_rgba(37,99,235,0.12)] hover:-translate-y-0.5"
              >
                {/* Date */}
                {post.publishedAt && (
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--muted-foreground)] mb-3">
                    <Calendar size={11} />
                    <span>{formatDate(post.publishedAt)}</span>
                  </div>
                )}

                {/* Title */}
                <h2 className="text-base font-semibold text-white leading-snug mb-3 group-hover:text-blue-400 transition-colors">
                  {post.title}
                </h2>

                {/* Excerpt */}
                <p className="text-sm text-[var(--muted-foreground)] leading-relaxed flex-1 line-clamp-3">
                  {post.excerpt}
                </p>

                {/* CTA */}
                <div className="flex items-center gap-1 mt-5 text-xs font-medium text-blue-400 group-hover:gap-2 transition-all">
                  Read article
                  <ArrowRight size={12} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
