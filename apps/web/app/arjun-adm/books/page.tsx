"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

const API      = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

function academicYear(): string {
  const now = new Date(); const y = now.getFullYear(); const m = now.getMonth() + 1;
  return m >= 4 ? `${y}-${String(y + 1).slice(2)}` : `${y - 1}-${String(y).slice(2)}`;
}
const inputCls = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500 w-full";
const labelCls = "block text-xs text-gray-500 mb-1";
const btnCls   = "px-3 py-1.5 rounded-md text-xs font-medium transition-colors disabled:opacity-50";

interface Syllabus {
  id: number;
  title: string;
  container_slug: string;
  board: { name: string };
  grade: { name: string };
  subject: { name: string };
}

interface Book {
  id: number;
  slug: string;
  name: string;
  author: string;
  edition: string;
  meta_title: string;
  meta_description: string;
  is_active: boolean;
  sort_order: number;
  _count?: { chapters: number };
}

const EMPTY_FORM = {
  name: "", author: "", edition: "", slug: "",
  meta_title: "", meta_description: "", content: "",
  sort_order: "0",
};

function BookRow({ book, syllabusId, onRefresh }: { book: Book; syllabusId: number; onRefresh: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name:             book.name,
    author:           book.author,
    edition:          book.edition,
    slug:             book.slug,
    meta_title:       book.meta_title,
    meta_description: book.meta_description,
    sort_order:       String(book.sort_order),
    is_active:        book.is_active,
  });

  const handleSave = async () => {
    setSaving(true);
    await fetch(`${API}/academic/books/${book.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name:             form.name.trim(),
        author:           form.author.trim(),
        edition:          form.edition.trim(),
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
    if (!confirm(`Delete book "${book.name}"? This will also delete all its chapters and questions.`)) return;
    await fetch(`${API}/academic/books/${book.id}`, { method: "DELETE" });
    onRefresh();
  };

  return (
    <div className={`rounded-xl border ${book.is_active ? "border-gray-700" : "border-gray-800 opacity-60"} bg-gray-900 overflow-hidden`}>
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-100">{book.name}</p>
          <p className="text-xs text-gray-500 mt-0.5">
            by {book.author}
            {book.edition && ` · ${book.edition}`}
            {book._count ? ` · ${book._count.chapters} chapters` : ""}
            <span className="font-mono ml-2 text-gray-600">/{book.slug}</span>
          </p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Link
            href={`/arjun-adm/books/${book.id}`}
            className={`${btnCls} bg-blue-600/20 text-blue-400 hover:bg-blue-600/30`}
          >
            Chapters →
          </Link>
          <button onClick={() => setExpanded((v) => !v)} className={`${btnCls} bg-gray-800 text-gray-300 hover:bg-gray-700`}>
            {expanded ? "Close" : "Edit"}
          </button>
          <button onClick={handleDelete} className={`${btnCls} bg-red-700/20 text-red-400 hover:bg-red-700/30`}>✕</button>
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 pt-3 border-t border-gray-800 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Book Name*</label>
              <input className={inputCls} value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Author*</label>
              <input className={inputCls} value={form.author} onChange={(e) => setForm((p) => ({ ...p, author: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Edition / Year</label>
              <input className={inputCls} value={form.edition} onChange={(e) => setForm((p) => ({ ...p, edition: e.target.value }))} placeholder={`e.g. ${academicYear()}`} />
            </div>
            <div>
              <label className={labelCls}>Slug (URL)*</label>
              <input className={inputCls} value={form.slug} onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))} placeholder={`e.g. ts-grewal-${academicYear()}`} />
            </div>
            <div>
              <label className={labelCls}>Meta Title</label>
              <input className={inputCls} value={form.meta_title} onChange={(e) => setForm((p) => ({ ...p, meta_title: e.target.value }))} />
            </div>
            <div>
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
              <input type="checkbox" id={`active-b-${book.id}`} checked={form.is_active} onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))} className="accent-blue-500" />
              <label htmlFor={`active-b-${book.id}`} className="text-xs text-gray-400">Active</label>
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

export default function BooksAdmin() {
  const [syllabi,     setSyllabi]     = useState<Syllabus[]>([]);
  const [syllabusId,  setSyllabusId]  = useState<number | null>(null);
  const [books,       setBooks]       = useState<Book[]>([]);
  const [loading,     setLoading]     = useState(false);
  const [adding,      setAdding]      = useState(false);
  const [saving,      setSaving]      = useState(false);
  const [form,        setForm]        = useState(EMPTY_FORM);

  useEffect(() => {
    fetch(`${API}/academic/syllabi`)
      .then((r) => r.json())
      .then(setSyllabi)
      .catch(() => {});
  }, []);

  const loadBooks = useCallback(async (sid: number) => {
    setLoading(true);
    const r = await fetch(`${API}/academic/syllabi/${sid}/books`);
    if (r.ok) setBooks(await r.json());
    setLoading(false);
  }, []);

  const handleSyllabusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const sid = Number(e.target.value);
    setSyllabusId(sid || null);
    setBooks([]);
    if (sid) loadBooks(sid);
  };

  const handleAdd = async () => {
    if (!syllabusId || !form.name.trim() || !form.author.trim() || !form.slug.trim()) return;
    setSaving(true);
    const r = await fetch(`${API}/academic/syllabi/${syllabusId}/books`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name:             form.name.trim(),
        author:           form.author.trim(),
        edition:          form.edition.trim(),
        slug:             form.slug.trim(),
        meta_title:       form.meta_title.trim(),
        meta_description: form.meta_description.trim(),
        content:          form.content.trim(),
        sort_order:       Number(form.sort_order || 0),
      }),
    });
    if (r.ok) {
      setForm(EMPTY_FORM);
      setAdding(false);
      loadBooks(syllabusId);
    }
    setSaving(false);
  };

  // Auto-generate slug from book name + author
  const autoSlug = () => {
    const raw = `${form.name} ${form.author} ${form.edition}`.trim();
    const slug = raw.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    setForm((p) => ({ ...p, slug }));
  };

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-lg font-bold text-white">Books</h1>
        <p className="text-xs text-gray-500 mt-1">Manage textbooks for each syllabus. Each book has chapters and questions.</p>
      </div>

      {/* Syllabus picker */}
      <div className="space-y-1">
        <label className={labelCls}>Select Syllabus</label>
        <select
          className={`${inputCls} max-w-md`}
          value={syllabusId ?? ""}
          onChange={handleSyllabusChange}
        >
          <option value="">— pick a syllabus —</option>
          {syllabi.map((s) => (
            <option key={s.id} value={s.id}>
              {s.board.name} · {s.grade.name} · {s.subject.name}
            </option>
          ))}
        </select>
      </div>

      {syllabusId && (
        <>
          <div className="flex justify-end">
            <button onClick={() => setAdding((v) => !v)} className={`${btnCls} bg-blue-600 hover:bg-blue-500 text-white`}>
              {adding ? "Cancel" : "+ Add Book"}
            </button>
          </div>

          {adding && (
            <div className="rounded-xl border border-blue-500/30 bg-blue-600/5 p-4 space-y-3">
              <p className="text-xs font-semibold text-blue-400">New Book</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Book Name*</label>
                  <input className={inputCls} value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Double Entry Book Keeping" />
                </div>
                <div>
                  <label className={labelCls}>Author*</label>
                  <input className={inputCls} value={form.author} onChange={(e) => setForm((p) => ({ ...p, author: e.target.value }))} placeholder="e.g. T.S. Grewal" />
                </div>
                <div>
                  <label className={labelCls}>Edition / Year</label>
                  <input className={inputCls} value={form.edition} onChange={(e) => setForm((p) => ({ ...p, edition: e.target.value }))} placeholder={`e.g. ${academicYear()}`} />
                </div>
                <div>
                  <label className={labelCls}>Slug (URL)*</label>
                  <div className="flex gap-2">
                    <input className={inputCls} value={form.slug} onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))} placeholder={`e.g. ts-grewal-${academicYear()}`} />
                    <button onClick={autoSlug} className={`${btnCls} bg-gray-700 text-gray-300 hover:bg-gray-600 flex-shrink-0`}>Auto</button>
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Meta Title</label>
                  <input className={inputCls} value={form.meta_title} onChange={(e) => setForm((p) => ({ ...p, meta_title: e.target.value }))} placeholder={`e.g. T.S. Grewal Solutions Class 12 Accountancy ${academicYear()}`} />
                </div>
                <div>
                  <label className={labelCls}>Meta Description</label>
                  <input className={inputCls} value={form.meta_description} onChange={(e) => setForm((p) => ({ ...p, meta_description: e.target.value }))} />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-24">
                  <label className={labelCls}>Sort Order</label>
                  <input type="number" className={inputCls} value={form.sort_order} onChange={(e) => setForm((p) => ({ ...p, sort_order: e.target.value }))} />
                </div>
                <button onClick={handleAdd} disabled={saving} className={`${btnCls} bg-green-600 hover:bg-green-500 text-white mt-3`}>
                  {saving ? "Saving…" : "Save Book"}
                </button>
              </div>
            </div>
          )}

          {loading ? (
            <p className="text-xs text-gray-600">Loading…</p>
          ) : books.length === 0 ? (
            <p className="text-xs text-gray-600">No books yet. Add the first one above.</p>
          ) : (
            <div className="space-y-3">
              {books.map((b) => (
                <BookRow key={b.id} book={b} syllabusId={syllabusId} onRefresh={() => loadBooks(syllabusId)} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
