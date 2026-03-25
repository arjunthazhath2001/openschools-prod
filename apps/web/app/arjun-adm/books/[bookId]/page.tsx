"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

const API      = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const inputCls = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500 w-full";
const labelCls = "block text-xs text-gray-500 mb-1";
const btnCls   = "px-3 py-1.5 rounded-md text-xs font-medium transition-colors disabled:opacity-50";

interface Chapter {
  id: number;
  slug: string;
  chapter_number: number;
  name: string;
  meta_title: string;
  meta_description: string;
  is_active: boolean;
  sort_order: number;
  _count?: { questions: number };
}

interface BookInfo {
  id: number;
  name: string;
  author: string;
  edition: string;
}

const EMPTY_FORM = {
  chapter_number: "",
  name: "",
  slug: "",
  meta_title: "",
  meta_description: "",
  sort_order: "",
};

function ChapterRow({ chapter, bookId, onRefresh }: { chapter: Chapter; bookId: number; onRefresh: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    chapter_number:   String(chapter.chapter_number),
    name:             chapter.name,
    slug:             chapter.slug,
    meta_title:       chapter.meta_title,
    meta_description: chapter.meta_description,
    sort_order:       String(chapter.sort_order),
    is_active:        chapter.is_active,
  });

  const handleSave = async () => {
    setSaving(true);
    await fetch(`${API}/academic/book-chapters/${chapter.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chapter_number:   Number(form.chapter_number),
        name:             form.name.trim(),
        slug:             form.slug.trim(),
        meta_title:       form.meta_title.trim(),
        meta_description: form.meta_description.trim(),
        sort_order:       Number(form.sort_order),
        is_active:        form.is_active,
      }),
    });
    setSaving(false);
    setExpanded(false);
    onRefresh();
  };

  const handleDelete = async () => {
    if (!confirm(`Delete Chapter ${chapter.chapter_number}: "${chapter.name}"? This will also delete all its questions.`)) return;
    await fetch(`${API}/academic/book-chapters/${chapter.id}`, { method: "DELETE" });
    onRefresh();
  };

  return (
    <div className={`rounded-xl border ${chapter.is_active ? "border-gray-700" : "border-gray-800 opacity-60"} bg-gray-900 overflow-hidden`}>
      <div className="flex items-center gap-3 px-4 py-3">
        <span className="font-mono text-sm font-bold text-blue-400 w-8 flex-shrink-0">{chapter.chapter_number}</span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-100">{chapter.name}</p>
          <p className="text-xs text-gray-500 mt-0.5">
            {chapter._count ? `${chapter._count.questions} questions` : ""}
            <span className="font-mono ml-2 text-gray-600">/{chapter.slug}</span>
          </p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Link
            href={`/arjun-adm/books/${bookId}/${chapter.id}`}
            className={`${btnCls} bg-blue-600/20 text-blue-400 hover:bg-blue-600/30`}
          >
            Questions →
          </Link>
          <button onClick={() => setExpanded((v) => !v)} className={`${btnCls} bg-gray-800 text-gray-300 hover:bg-gray-700`}>
            {expanded ? "Close" : "Edit"}
          </button>
          <button onClick={handleDelete} className={`${btnCls} bg-red-700/20 text-red-400 hover:bg-red-700/30`}>✕</button>
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 pt-3 border-t border-gray-800 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className={labelCls}>Chapter No.*</label>
              <input type="number" className={inputCls} value={form.chapter_number} onChange={(e) => setForm((p) => ({ ...p, chapter_number: e.target.value }))} />
            </div>
            <div className="col-span-3">
              <label className={labelCls}>Chapter Name*</label>
              <input className={inputCls} value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Slug*</label>
              <input className={inputCls} value={form.slug} onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))} />
            </div>
            <div className="col-span-3">
              <label className={labelCls}>Meta Title</label>
              <input className={inputCls} value={form.meta_title} onChange={(e) => setForm((p) => ({ ...p, meta_title: e.target.value }))} />
            </div>
            <div className="col-span-4">
              <label className={labelCls}>Meta Description</label>
              <input className={inputCls} value={form.meta_description} onChange={(e) => setForm((p) => ({ ...p, meta_description: e.target.value }))} />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-24">
              <label className={labelCls}>Sort Order</label>
              <input type="number" className={inputCls} value={form.sort_order} onChange={(e) => setForm((p) => ({ ...p, sort_order: e.target.value }))} />
            </div>
            <div className="flex items-center gap-2 mt-3">
              <input type="checkbox" id={`active-ch-${chapter.id}`} checked={form.is_active} onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))} className="accent-blue-500" />
              <label htmlFor={`active-ch-${chapter.id}`} className="text-xs text-gray-400">Active</label>
            </div>
            <button onClick={handleSave} disabled={saving} className={`${btnCls} bg-green-600 hover:bg-green-500 text-white mt-3`}>
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ChaptersAdmin() {
  const params = useParams();
  const bookId = Number(params.bookId);

  const [bookInfo,  setBookInfo]  = useState<BookInfo | null>(null);
  const [chapters,  setChapters]  = useState<Chapter[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [adding,    setAdding]    = useState(false);
  const [saving,    setSaving]    = useState(false);
  const [form,      setForm]      = useState(EMPTY_FORM);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetch(`${API}/academic/books/${bookId}/chapters`);
    if (r.ok) {
      const data = await r.json();
      // API returns { book: {...}, chapters: [...] } or just array — handle both
      if (Array.isArray(data)) {
        setChapters(data);
      } else {
        setChapters(data.chapters ?? []);
        if (data.book) setBookInfo(data.book);
      }
    }
    setLoading(false);
  }, [bookId]);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async () => {
    if (!form.chapter_number || !form.name.trim() || !form.slug.trim()) return;
    setSaving(true);
    const chNum = Number(form.chapter_number);
    const r = await fetch(`${API}/academic/books/${bookId}/chapters`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chapter_number:   chNum,
        name:             form.name.trim(),
        slug:             form.slug.trim(),
        meta_title:       form.meta_title.trim(),
        meta_description: form.meta_description.trim(),
        content:          "",
        sort_order:       Number(form.sort_order || chNum),
      }),
    });
    if (r.ok) { setForm(EMPTY_FORM); setAdding(false); load(); }
    setSaving(false);
  };

  const autoSlug = () => {
    const raw = `chapter-${form.chapter_number}-${form.name}`;
    const slug = raw.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    setForm((p) => ({ ...p, slug }));
  };

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Link href="/arjun-adm/books" className="text-xs text-gray-500 hover:text-gray-300 transition-colors">
          ← Books
        </Link>
      </div>

      <div>
        <h1 className="text-lg font-bold text-white">
          Chapters {bookInfo ? `— ${bookInfo.name}` : `— Book #${bookId}`}
        </h1>
        {bookInfo && (
          <p className="text-xs text-gray-500 mt-0.5">by {bookInfo.author}{bookInfo.edition ? ` · ${bookInfo.edition}` : ""}</p>
        )}
        <p className="text-xs text-gray-500 mt-1">{chapters.length} chapters</p>
      </div>

      <div className="flex justify-end">
        <button onClick={() => setAdding((v) => !v)} className={`${btnCls} bg-blue-600 hover:bg-blue-500 text-white`}>
          {adding ? "Cancel" : "+ Add Chapter"}
        </button>
      </div>

      {adding && (
        <div className="rounded-xl border border-blue-500/30 bg-blue-600/5 p-4 space-y-3">
          <p className="text-xs font-semibold text-blue-400">New Chapter</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className={labelCls}>Chapter No.*</label>
              <input type="number" className={inputCls} value={form.chapter_number} onChange={(e) => setForm((p) => ({ ...p, chapter_number: e.target.value }))} placeholder="1" />
            </div>
            <div className="col-span-3">
              <label className={labelCls}>Chapter Name*</label>
              <input className={inputCls} value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Fundamentals of Partnership" />
            </div>
            <div>
              <label className={labelCls}>Slug*</label>
              <div className="flex gap-2">
                <input className={inputCls} value={form.slug} onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))} placeholder="e.g. chapter-1-fundamentals" />
                <button onClick={autoSlug} className={`${btnCls} bg-gray-700 text-gray-300 hover:bg-gray-600 flex-shrink-0`}>Auto</button>
              </div>
            </div>
            <div className="col-span-3">
              <label className={labelCls}>Meta Title</label>
              <input className={inputCls} value={form.meta_title} onChange={(e) => setForm((p) => ({ ...p, meta_title: e.target.value }))} placeholder="e.g. Fundamentals of Partnership Solutions — TS Grewal Class 12" />
            </div>
            <div className="col-span-4">
              <label className={labelCls}>Meta Description</label>
              <input className={inputCls} value={form.meta_description} onChange={(e) => setForm((p) => ({ ...p, meta_description: e.target.value }))} />
            </div>
          </div>
          <button onClick={handleAdd} disabled={saving} className={`${btnCls} bg-green-600 hover:bg-green-500 text-white`}>
            {saving ? "Saving…" : "Save Chapter"}
          </button>
        </div>
      )}

      {loading ? (
        <p className="text-xs text-gray-600">Loading…</p>
      ) : chapters.length === 0 ? (
        <p className="text-xs text-gray-600">No chapters yet. Add the first one above.</p>
      ) : (
        <div className="space-y-3">
          {chapters.map((ch) => (
            <ChapterRow key={ch.id} chapter={ch} bookId={bookId} onRefresh={load} />
          ))}
        </div>
      )}
    </div>
  );
}
