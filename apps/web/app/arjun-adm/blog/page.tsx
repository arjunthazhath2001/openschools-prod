"use client";

import { useState, useEffect, useCallback } from "react";

const API      = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const inputCls = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500 w-full";
const labelCls = "block text-xs text-gray-500 mb-1";

// ─── Types ────────────────────────────────────────────────────────────────────

interface PostSummary {
  id: number; title: string; slug: string; excerpt: string;
  published: boolean; publishedAt: string | null;
  createdAt: string; updatedAt: string;
}

interface PostFull extends PostSummary {
  content: string; metaTitle: string; metaDescription: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function StatusDot({ active }: { active: boolean }) {
  return <span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${active ? "bg-green-500" : "bg-gray-600"}`} />;
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// ─── Editor ───────────────────────────────────────────────────────────────────

interface EditorProps {
  post: PostFull | null; // null = new post
  onSaved: (p: PostSummary) => void;
  onBack:  () => void;
}

function BlogEditor({ post, onSaved, onBack }: EditorProps) {
  const [title,           setTitle]           = useState(post?.title           ?? "");
  const [slug,            setSlug]            = useState(post?.slug            ?? "");
  const [content,         setContent]         = useState(post?.content         ?? "");
  const [metaTitle,       setMetaTitle]       = useState(post?.metaTitle       ?? "");
  const [metaDescription, setMetaDescription] = useState(post?.metaDescription ?? "");
  const [excerpt,         setExcerpt]         = useState(post?.excerpt         ?? "");
  const [published,       setPublished]       = useState(post?.published       ?? false);
  const [saving,          setSaving]          = useState(false);
  const [error,           setError]           = useState<string | null>(null);

  // Auto-fill slug from title when creating a new post
  function handleTitleChange(val: string) {
    setTitle(val);
    if (!post) setSlug(slugify(val));
  }

  async function handleSave() {
    if (!title.trim() || !slug.trim() || !content.trim() || !metaTitle.trim() || !metaDescription.trim() || !excerpt.trim()) {
      setError("All fields are required."); return;
    }
    setSaving(true); setError(null);
    try {
      const body   = { title: title.trim(), slug: slug.trim(), content, metaTitle: metaTitle.trim(), metaDescription: metaDescription.trim(), excerpt: excerpt.trim(), published };
      const url    = post ? `${API}/blog/${post.id}` : `${API}/blog`;
      const method = post ? "PATCH" : "POST";
      const res    = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error((b as any).message ?? `Error ${res.status}`); }
      onSaved(await res.json());
    } catch (e: any) { setError(e.message ?? "Failed to save"); }
    finally { setSaving(false); }
  }

  return (
    <div className="flex flex-col h-full gap-0">
      {/* Editor header */}
      <div className="flex-shrink-0 flex items-center justify-between px-6 py-4 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="text-xs text-gray-500 hover:text-gray-300 transition-colors">
            ← Back to list
          </button>
          <span className="text-gray-700">|</span>
          <h2 className="text-sm font-semibold text-white">{post ? "Edit Post" : "New Post"}</h2>
        </div>
        <div className="flex items-center gap-3">
          {/* Published toggle */}
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <span className="text-xs text-gray-400">Published</span>
            <button
              type="button"
              onClick={() => setPublished((p) => !p)}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${published ? "bg-green-600" : "bg-gray-700"}`}
            >
              <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${published ? "translate-x-4" : "translate-x-1"}`} />
            </button>
          </label>
          <button
            onClick={handleSave} disabled={saving}
            className="text-xs px-4 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-md transition-colors font-medium"
          >
            {saving ? "Saving..." : "Save Post"}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex-shrink-0 flex items-center justify-between mx-6 mt-4 px-4 py-2.5 bg-red-950 border border-red-800 text-red-400 text-xs rounded-lg">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-400 ml-4">✕</button>
        </div>
      )}

      {/* Two-column form */}
      <div className="flex flex-1 min-h-0 gap-0">
        {/* Left: title + slug + content */}
        <div className="flex flex-col flex-1 min-w-0 gap-4 p-6 overflow-y-auto border-r border-gray-800">
          <div>
            <label className={labelCls}>Title</label>
            <input value={title} onChange={(e) => handleTitleChange(e.target.value)} placeholder="How to Score 95+ in Accountancy" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Slug <span className="text-gray-700">(auto-generated, editable)</span></label>
            <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="how-to-score-95-in-accountancy" className={`${inputCls} font-mono`} />
          </div>
          <div className="flex flex-col flex-1 min-h-0">
            <label className={labelCls}>Content <span className="text-gray-700">(Markdown)</span></label>
            <textarea
              value={content} onChange={(e) => setContent(e.target.value)}
              placeholder="Write your blog post in Markdown..."
              className={`${inputCls} flex-1 resize-none font-mono text-xs leading-relaxed`}
              style={{ minHeight: "400px" }}
            />
          </div>
        </div>

        {/* Right: meta + excerpt */}
        <div className="flex flex-col w-80 flex-shrink-0 gap-4 p-6 overflow-y-auto">
          <div>
            <label className={labelCls}>Excerpt <span className="text-gray-700">(short summary)</span></label>
            <textarea
              value={excerpt} onChange={(e) => setExcerpt(e.target.value)}
              placeholder="A brief summary shown in blog listings..."
              rows={4}
              className={`${inputCls} resize-none`}
            />
          </div>
          <div>
            <label className={labelCls}>Meta Title</label>
            <input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} placeholder="SEO page title" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Meta Description</label>
            <textarea
              value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)}
              placeholder="SEO description shown in search results..."
              rows={4}
              className={`${inputCls} resize-none`}
            />
          </div>
          {post && (
            <div className="mt-2 space-y-1 text-xs text-gray-600">
              <p>Created: {fmtDate(post.createdAt)}</p>
              <p>Updated: {fmtDate(post.updatedAt)}</p>
              {post.publishedAt && <p>Published: {fmtDate(post.publishedAt)}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type View = "list" | "editor";

export default function BlogPage() {
  const [view,         setView]         = useState<View>("list");
  const [posts,        setPosts]        = useState<PostSummary[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [editingPost,  setEditingPost]  = useState<PostFull | null>(null);
  const [loadingEdit,  setLoadingEdit]  = useState(false);
  const [togglingId,   setTogglingId]   = useState<number | null>(null);
  const [error,        setError]        = useState<string | null>(null);

  const loadPosts = useCallback(() => {
    setLoading(true);
    fetch(`${API}/blog`)
      .then((r) => r.json()).then(setPosts).catch(() => setError("Failed to load posts")).finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadPosts(); }, [loadPosts]);

  async function openEdit(id: number) {
    setLoadingEdit(true);
    try {
      const res = await fetch(`${API}/blog/${id}`);
      if (!res.ok) throw new Error("Failed to load post");
      setEditingPost(await res.json());
      setView("editor");
    } catch { setError("Failed to load post"); }
    finally { setLoadingEdit(false); }
  }

  function openNew() {
    setEditingPost(null);
    setView("editor");
  }

  function handleSaved(saved: PostSummary) {
    setPosts((prev) => {
      const idx = prev.findIndex((p) => p.id === saved.id);
      return idx >= 0
        ? prev.map((p) => p.id === saved.id ? saved : p)
        : [saved, ...prev];
    });
    setView("list");
  }

  async function togglePublished(id: number, current: boolean) {
    setTogglingId(id);
    const res = await fetch(`${API}/blog/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !current }),
    });
    if (res.ok) {
      const updated = await res.json();
      setPosts((p) => p.map((post) => post.id === id ? { ...post, published: updated.published, publishedAt: updated.publishedAt } : post));
    }
    setTogglingId(null);
  }

  if (view === "editor") {
    return (
      <div className="flex flex-col h-full bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
        <BlogEditor
          post={editingPost}
          onSaved={handleSaved}
          onBack={() => setView("list")}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex-shrink-0 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Blog</h1>
          <p className="text-sm text-gray-500 mt-1">Manage blog posts for the website</p>
        </div>
        <button onClick={openNew} className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-md transition-colors font-medium">
          + New Post
        </button>
      </div>

      {error && (
        <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 bg-red-950 border border-red-800 text-red-400 text-sm rounded-lg">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-400 ml-4">✕</button>
        </div>
      )}

      <div className="flex flex-col flex-1 min-h-0 bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 flex-shrink-0">
          <p className="text-xs text-gray-500">{posts.length} post{posts.length !== 1 ? "s" : ""}</p>
        </div>

        <div className="flex-1 overflow-auto">
          {loading ? (
            <p className="text-xs text-gray-600 p-4">Loading...</p>
          ) : posts.length === 0 ? (
            <p className="text-xs text-gray-600 p-4">No posts yet. Click "+ New Post" to get started.</p>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800 bg-gray-800/30">
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">ID</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Title</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Slug</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Status</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Published</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Created</th>
                  <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((p) => (
                  <tr key={p.id} className="border-b border-gray-800 hover:bg-gray-800/30 transition-colors">
                    <td className="px-4 py-3 text-xs text-gray-500 font-mono">{p.id}</td>
                    <td className="px-4 py-3">
                      <div className="text-xs text-gray-200 max-w-[240px] truncate">{p.title}</div>
                      <div className="text-xs text-gray-600 max-w-[240px] truncate mt-0.5">{p.excerpt}</div>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-gray-500 max-w-[200px] truncate">{p.slug}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <StatusDot active={p.published} />
                        <span className="text-xs text-gray-500">{p.published ? "Published" : "Draft"}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{p.publishedAt ? fmtDate(p.publishedAt) : "—"}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{fmtDate(p.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEdit(p.id)} disabled={loadingEdit}
                          className="text-xs px-2 py-0.5 text-gray-500 hover:text-gray-300 border border-transparent hover:border-gray-700 rounded transition-colors disabled:opacity-40"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => togglePublished(p.id, p.published)} disabled={togglingId === p.id}
                          className={`text-xs px-1.5 py-0.5 rounded border transition-colors disabled:opacity-40 ${
                            p.published
                              ? "border-yellow-800 text-yellow-400 hover:bg-yellow-950"
                              : "border-green-800 text-green-400 hover:bg-green-950"
                          }`}
                        >
                          {togglingId === p.id ? "..." : p.published ? "Unpublish" : "Publish"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
