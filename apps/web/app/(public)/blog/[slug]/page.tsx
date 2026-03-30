import { notFound } from "next/navigation";
import Link from "next/link";
import { marked } from "marked";
import type { Metadata } from "next";
import { ArrowLeft, Calendar } from "lucide-react";
import "github-markdown-css/github-markdown.css";

// ISR: cache each blog post for 1 hour then revalidate in the background.
// Avoids hitting the API on every Googlebot request (was force-dynamic / no-store).
export const revalidate = 3600;

/* ─── Types ───────────────────────────────────────────────── */

type BlogPost = {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  metaTitle: string;
  metaDescription: string;
  publishedAt: string | null;
};

/* ─── Data fetching ───────────────────────────────────────── */

async function getPost(slug: string): Promise<BlogPost | null> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
  try {
    const res = await fetch(`${apiUrl}/blog/slug/${slug}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/* ─── Metadata ────────────────────────────────────────────── */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: "Post not found | OpenSchools" };
  return {
    title: post.metaTitle || `${post.title} | OpenSchools Blog`,
    description: post.metaDescription || post.excerpt,
    alternates: {
      canonical: `https://openschools.space/blog/${post.slug}`,
    },
    openGraph: {
      title: post.metaTitle || post.title,
      description: post.metaDescription || post.excerpt,
      type: "article",
      publishedTime: post.publishedAt ?? undefined,
    },
  };
}

/* ─── Page ────────────────────────────────────────────────── */

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const contentHtml = await marked(post.content);

  return (
    <div
      className="min-h-screen"
      style={{ background: "var(--background)" }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: post.metaTitle || post.title,
            description: post.metaDescription || post.excerpt,
            ...(post.publishedAt ? { datePublished: post.publishedAt } : {}),
            author: { "@type": "Organization", name: "OpenSchools" },
            publisher: {
              "@type": "Organization",
              name: "OpenSchools",
              url: "https://openschools.space",
              logo: {
                "@type": "ImageObject",
                url: "https://i.ibb.co/CsYGpy75/oopenschools-logo-3.png",
              },
            },
            mainEntityOfPage: {
              "@type": "WebPage",
              "@id": `https://openschools.space/blog/${post.slug}`,
            },
          }),
        }}
      />
      <article className="max-w-3xl mx-auto px-4 pt-28 pb-24">
        {/* Back link */}
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--muted-foreground)] hover:text-white transition-colors mb-10"
        >
          <ArrowLeft size={13} />
          All articles
        </Link>

        {/* Header */}
        <header className="mb-10">
          {post.publishedAt && (
            <div className="flex items-center gap-1.5 text-[11px] text-blue-400 mb-4">
              <Calendar size={11} />
              <span>{formatDate(post.publishedAt)}</span>
            </div>
          )}
          <h1 className="text-3xl sm:text-4xl font-bold text-white leading-tight mb-4">
            {post.title}
          </h1>
          <p className="text-[var(--muted-foreground)] text-base leading-relaxed border-l-2 border-blue-500/40 pl-4">
            {post.excerpt}
          </p>
        </header>

        {/* Divider */}
        <div
          className="mb-10 h-px"
          style={{ background: "var(--card-border)" }}
        />

        {/* Content */}
        <div
          className="markdown-body"
          dangerouslySetInnerHTML={{ __html: contentHtml }}
        />

        {/* Footer nav */}
        <div
          className="mt-16 pt-8"
          style={{ borderTop: "1px solid var(--card-border)" }}
        >
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-sm text-blue-400 hover:text-blue-300 transition-colors"
          >
            <ArrowLeft size={14} />
            Back to all articles
          </Link>
        </div>
      </article>
    </div>
  );
}
