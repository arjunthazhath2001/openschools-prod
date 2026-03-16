"use client";

import { useState, useEffect, useCallback } from "react";

const API      = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const inputCls = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500 w-full";
const labelCls = "block text-xs text-gray-500 mb-1";
const btnCls   = "px-3 py-1.5 rounded-md text-xs font-medium transition-colors";

// ─── Types ────────────────────────────────────────────────────────────────────

interface NcertBook { title: string; url: string }

interface SyllabusSummary {
  id:               number;
  container_slug:   string;
  title:            string;
  meta_title:       string;
  meta_description: string;
  ncert_books:      NcertBook[] | null;
  hero_image_url:   string | null;
  content:          string;
  board?:           { name: string; slug: string } | null;
  grade?:           { name: string; slug: string } | null;
  subject?:         { name: string; slug: string } | null;
  institution?:     { name: string } | null;
  syllabus_yearly_papers: { id: number }[];
}

interface YearlyPaper {
  id:                 number;
  syllabus_id:        number;
  year:               number;
  label:              string;
  question_paper_url: string | null;
  answer_key_url:     string | null;
  sort_order:         number;
  is_active:          boolean;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function Dot({ filled }: { filled: boolean }) {
  return <span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${filled ? "bg-green-500" : "bg-gray-600"}`} />;
}

// ─── Yearly Papers Sub-Panel ─────────────────────────────────────────────────

function YearlyPapersPanel({ syllabusId }: { syllabusId: number }) {
  const [papers,  setPapers]  = useState<YearlyPaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding,  setAdding]  = useState(false);
  const [form, setForm] = useState({ year: "", label: "", question_paper_url: "", answer_key_url: "", sort_order: "0" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetch(`${API}/academic/syllabi/${syllabusId}/yearly-papers`);
    if (r.ok) setPapers(await r.json());
    setLoading(false);
  }, [syllabusId]);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async () => {
    if (!form.year || !form.label) return;
    setSaving(true);
    const r = await fetch(`${API}/academic/syllabi/${syllabusId}/yearly-papers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        year:               Number(form.year),
        label:              form.label.trim(),
        question_paper_url: form.question_paper_url.trim() || null,
        answer_key_url:     form.answer_key_url.trim()     || null,
        sort_order:         Number(form.sort_order),
      }),
    });
    if (r.ok) {
      setForm({ year: "", label: "", question_paper_url: "", answer_key_url: "", sort_order: "0" });
      setAdding(false);
      await load();
    }
    setSaving(false);
  };

  const handleToggle = async (p: YearlyPaper) => {
    await fetch(`${API}/academic/yearly-papers/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !p.is_active }),
    });
    await load();
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this paper entry?")) return;
    await fetch(`${API}/academic/yearly-papers/${id}`, { method: "DELETE" });
    await load();
  };

  if (loading) return <p className="text-xs text-gray-500 py-2">Loading papers…</p>;

  return (
    <div className="space-y-3">
      {papers.length === 0 && !adding && (
        <p className="text-xs text-gray-600 italic">No previous year papers added yet.</p>
      )}

      {papers.map((p) => (
        <div key={p.id} className="bg-gray-900 rounded-lg p-3 text-xs space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-gray-200">{p.year} — {p.label}</span>
            <div className="flex gap-1.5">
              <button
                onClick={() => handleToggle(p)}
                className={`${btnCls} ${p.is_active ? "bg-gray-700 text-gray-300 hover:bg-gray-600" : "bg-gray-800 text-gray-500 hover:bg-gray-700"}`}
              >
                {p.is_active ? "Active" : "Hidden"}
              </button>
              <button onClick={() => handleDelete(p.id)} className={`${btnCls} bg-red-900/40 text-red-400 hover:bg-red-900/70`}>Delete</button>
            </div>
          </div>
          {p.question_paper_url && (
            <a href={p.question_paper_url} target="_blank" rel="noreferrer" className="text-blue-400 hover:underline truncate block">
              Q Paper: {p.question_paper_url}
            </a>
          )}
          {p.answer_key_url && (
            <a href={p.answer_key_url} target="_blank" rel="noreferrer" className="text-blue-400 hover:underline truncate block">
              Answer Key: {p.answer_key_url}
            </a>
          )}
        </div>
      ))}

      {adding ? (
        <div className="bg-gray-900 rounded-lg p-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>Year *</label>
              <input className={inputCls} type="number" placeholder="2024" value={form.year}
                onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Sort order</label>
              <input className={inputCls} type="number" value={form.sort_order}
                onChange={(e) => setForm((p) => ({ ...p, sort_order: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Label * (e.g. "2024 Board Exam")</label>
            <input className={inputCls} placeholder="2024 Board Exam" value={form.label}
              onChange={(e) => setForm((p) => ({ ...p, label: e.target.value }))} />
          </div>
          <div>
            <label className={labelCls}>Question Paper URL</label>
            <input className={inputCls} placeholder="https://..." value={form.question_paper_url}
              onChange={(e) => setForm((p) => ({ ...p, question_paper_url: e.target.value }))} />
          </div>
          <div>
            <label className={labelCls}>Answer Key URL</label>
            <input className={inputCls} placeholder="https://..." value={form.answer_key_url}
              onChange={(e) => setForm((p) => ({ ...p, answer_key_url: e.target.value }))} />
          </div>
          <div className="flex gap-2 pt-1">
            <button onClick={handleAdd} disabled={saving} className={`${btnCls} bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-50`}>
              {saving ? "Saving…" : "Save Paper"}
            </button>
            <button onClick={() => setAdding(false)} className={`${btnCls} bg-gray-700 text-gray-300 hover:bg-gray-600`}>Cancel</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setAdding(true)} className={`${btnCls} bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white`}>
          + Add Previous Year Paper
        </button>
      )}
    </div>
  );
}

// ─── FAQs Sub-Panel ──────────────────────────────────────────────────────────

interface Faq {
  id:         number;
  question:   string;
  answer:     string;
  sort_order: number;
  is_active:  boolean;
}

function FaqsPanel({ syllabusId }: { syllabusId: number }) {
  const [faqs,      setFaqs]      = useState<Faq[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [adding,    setAdding]    = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm,  setEditForm]  = useState({ question: "", answer: "", sort_order: "0" });
  const [form,      setForm]      = useState({ question: "", answer: "", sort_order: "0" });
  const [saving,    setSaving]    = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetch(`${API}/academic/syllabi/${syllabusId}/faqs`);
    if (r.ok) setFaqs(await r.json());
    setLoading(false);
  }, [syllabusId]);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async () => {
    if (!form.question.trim() || !form.answer.trim()) return;
    setSaving(true);
    const r = await fetch(`${API}/academic/syllabi/${syllabusId}/faqs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question:   form.question.trim(),
        answer:     form.answer.trim(),
        sort_order: Number(form.sort_order),
      }),
    });
    if (r.ok) {
      setForm({ question: "", answer: "", sort_order: "0" });
      setAdding(false);
      await load();
    }
    setSaving(false);
  };

  const startEdit = (faq: Faq) => {
    setEditingId(faq.id);
    setEditForm({ question: faq.question, answer: faq.answer, sort_order: String(faq.sort_order) });
    setAdding(false);
  };

  const handleSaveEdit = async () => {
    if (!editForm.question.trim() || !editForm.answer.trim() || editingId === null) return;
    setSaving(true);
    const r = await fetch(`${API}/academic/faqs/${editingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question:   editForm.question.trim(),
        answer:     editForm.answer.trim(),
        sort_order: Number(editForm.sort_order),
      }),
    });
    if (r.ok) {
      setEditingId(null);
      await load();
    }
    setSaving(false);
  };

  const handleToggle = async (faq: Faq) => {
    await fetch(`${API}/academic/faqs/${faq.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !faq.is_active }),
    });
    await load();
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this FAQ?")) return;
    await fetch(`${API}/academic/faqs/${id}`, { method: "DELETE" });
    await load();
  };

  if (loading) return <p className="text-xs text-gray-500 py-2">Loading FAQs…</p>;

  return (
    <div className="space-y-3">
      <p className="text-xs text-gray-500">
        FAQs appear on the landing page and get indexed as Google rich results (FAQ schema). Aim for 4–6 questions.
      </p>

      {faqs.length === 0 && !adding && (
        <p className="text-xs text-gray-600 italic">No FAQs added yet.</p>
      )}

      {faqs.map((faq) => (
        <div key={faq.id} className="bg-gray-900 rounded-lg p-3 space-y-2">
          {editingId === faq.id ? (
            <div className="space-y-2">
              <div>
                <label className={labelCls}>Question *</label>
                <input className={inputCls} value={editForm.question}
                  onChange={(e) => setEditForm((p) => ({ ...p, question: e.target.value }))} />
              </div>
              <div>
                <label className={labelCls}>Answer *</label>
                <textarea className={inputCls} rows={3} value={editForm.answer}
                  onChange={(e) => setEditForm((p) => ({ ...p, answer: e.target.value }))} />
              </div>
              <div className="w-24">
                <label className={labelCls}>Sort order</label>
                <input className={inputCls} type="number" value={editForm.sort_order}
                  onChange={(e) => setEditForm((p) => ({ ...p, sort_order: e.target.value }))} />
              </div>
              <div className="flex gap-2 pt-1">
                <button onClick={handleSaveEdit} disabled={saving} className={`${btnCls} bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-50`}>
                  {saving ? "Saving…" : "Save"}
                </button>
                <button onClick={() => setEditingId(null)} className={`${btnCls} bg-gray-700 text-gray-300 hover:bg-gray-600`}>Cancel</button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium text-gray-200 leading-snug">{faq.question}</p>
                <div className="flex gap-1.5 flex-shrink-0">
                  <button onClick={() => startEdit(faq)} className={`${btnCls} bg-gray-700 text-gray-300 hover:bg-gray-600`}>Edit</button>
                  <button
                    onClick={() => handleToggle(faq)}
                    className={`${btnCls} ${faq.is_active ? "bg-gray-700 text-gray-300 hover:bg-gray-600" : "bg-gray-800 text-gray-500 hover:bg-gray-700"}`}
                  >
                    {faq.is_active ? "Active" : "Hidden"}
                  </button>
                  <button onClick={() => handleDelete(faq.id)} className={`${btnCls} bg-red-900/40 text-red-400 hover:bg-red-900/70`}>Delete</button>
                </div>
              </div>
              <p className="text-sm text-gray-400 leading-relaxed">{faq.answer}</p>
              <p className="text-xs text-gray-700">Sort: {faq.sort_order}</p>
            </>
          )}
        </div>
      ))}

      {adding ? (
        <div className="bg-gray-900 rounded-lg p-3 space-y-2">
          <div>
            <label className={labelCls}>Question *</label>
            <input className={inputCls} placeholder="e.g. What is the syllabus for CBSE Class 10 Maths?" value={form.question}
              onChange={(e) => setForm((p) => ({ ...p, question: e.target.value }))} />
          </div>
          <div>
            <label className={labelCls}>Answer *</label>
            <textarea className={inputCls} rows={3} placeholder="Detailed answer…" value={form.answer}
              onChange={(e) => setForm((p) => ({ ...p, answer: e.target.value }))} />
          </div>
          <div className="w-24">
            <label className={labelCls}>Sort order</label>
            <input className={inputCls} type="number" value={form.sort_order}
              onChange={(e) => setForm((p) => ({ ...p, sort_order: e.target.value }))} />
          </div>
          <div className="flex gap-2 pt-1">
            <button onClick={handleAdd} disabled={saving} className={`${btnCls} bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-50`}>
              {saving ? "Saving…" : "Save FAQ"}
            </button>
            <button onClick={() => setAdding(false)} className={`${btnCls} bg-gray-700 text-gray-300 hover:bg-gray-600`}>Cancel</button>
          </div>
        </div>
      ) : (
        <button onClick={() => { setAdding(true); setEditingId(null); }} className={`${btnCls} bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white`}>
          + Add FAQ
        </button>
      )}
    </div>
  );
}

// ─── Edit Modal ───────────────────────────────────────────────────────────────

interface EditModalProps {
  syllabus: SyllabusSummary;
  onClose:  () => void;
  onSaved:  (updated: Partial<SyllabusSummary>) => void;
}

function EditModal({ syllabus, onClose, onSaved }: EditModalProps) {
  const [title,            setTitle]           = useState(syllabus.title            ?? "");
  const [metaTitle,        setMetaTitle]       = useState(syllabus.meta_title       ?? "");
  const [metaDescription,  setMetaDesc]        = useState(syllabus.meta_description ?? "");
  const [content,          setContent]         = useState(syllabus.content          ?? "");
  const [ncertBooks,       setNcertBooks]      = useState<NcertBook[]>(syllabus.ncert_books ?? []);
  const [heroUrl,          setHeroUrl]         = useState(syllabus.hero_image_url   ?? "");
  const [saving,           setSaving]          = useState(false);
  const [tab,              setTab]             = useState<"seo" | "papers" | "faqs">("seo");

  const addBook    = () => setNcertBooks((p) => [...p, { title: "", url: "" }]);
  const removeBook = (i: number) => setNcertBooks((p) => p.filter((_, idx) => idx !== i));
  const updateBook = (i: number, field: keyof NcertBook, value: string) =>
    setNcertBooks((p) => p.map((b, idx) => idx === i ? { ...b, [field]: value } : b));

  const handleSave = async () => {
    setSaving(true);
    const validBooks = ncertBooks.filter((b) => b.url.trim());
    const body = {
      title,
      meta_title:       metaTitle,
      meta_description: metaDescription,
      content,
      ncert_books:      validBooks.length > 0 ? validBooks : null,
      hero_image_url:   heroUrl.trim()   || null,
    };
    const r = await fetch(`${API}/academic/syllabi/${syllabus.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (r.ok) {
      // Bust ISR caches for the school subject page and grade page
      const paths: string[] = [];
      if (syllabus.board?.slug && syllabus.grade?.slug && syllabus.subject?.slug) {
        paths.push(
          `/school/${syllabus.board.slug}/${syllabus.grade.slug}/${syllabus.subject.slug}`,
          `/school/${syllabus.board.slug}/${syllabus.grade.slug}`,
        );
      }
      await fetch("/api/revalidate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paths }),
      }).catch(() => {});
      onSaved({ ...body, ncert_books: body.ncert_books ?? null });
      onClose();
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 overflow-y-auto py-8 px-4">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-3xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
          <div>
            <p className="text-xs text-gray-500">{syllabus.container_slug}</p>
            <h2 className="text-base font-semibold text-white mt-0.5">{syllabus.title || "(no title)"}</h2>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={syllabus.board?.slug && syllabus.grade?.slug && syllabus.subject?.slug
                ? `/school/${syllabus.board.slug}/${syllabus.grade.slug}/${syllabus.subject.slug}`
                : "#"}
              target="_blank"
              rel="noreferrer"
              className={`${btnCls} bg-gray-700 text-gray-300 hover:bg-gray-600`}
            >
              Preview ↗
            </a>
            <button onClick={onClose} className="text-gray-500 hover:text-white text-lg leading-none px-2">✕</button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-800 px-6">
          {(["seo", "papers", "faqs"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`py-3 px-4 text-xs font-medium border-b-2 transition-colors ${
                tab === t ? "border-blue-500 text-blue-400" : "border-transparent text-gray-500 hover:text-gray-300"
              }`}
            >
              {t === "seo" ? "SEO & Content" : t === "papers" ? "Previous Year Papers" : "FAQs"}
            </button>
          ))}
        </div>

        <div className="px-6 py-5 space-y-4">
          {tab === "seo" ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Page Title</label>
                  <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
                </div>
                <div>
                  <label className={labelCls}>Meta Title</label>
                  <input className={inputCls} value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} />
                </div>
              </div>

              <div>
                <label className={labelCls}>Meta Description</label>
                <textarea className={inputCls} rows={2} value={metaDescription} onChange={(e) => setMetaDesc(e.target.value)} />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className={labelCls} style={{ marginBottom: 0 }}>NCERT Book PDFs</label>
                  <button onClick={addBook} className={`${btnCls} bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white`}>+ Add Book</button>
                </div>
                {ncertBooks.length === 0 && (
                  <p className="text-xs text-gray-600 italic">No books added. Click "+ Add Book" to add one.</p>
                )}
                <div className="space-y-2">
                  {ncertBooks.map((book, i) => (
                    <div key={i} className="grid grid-cols-[1fr_2fr_auto] gap-2 items-center">
                      <input
                        className={inputCls}
                        placeholder="e.g. Accountancy Part 1"
                        value={book.title}
                        onChange={(e) => updateBook(i, "title", e.target.value)}
                      />
                      <input
                        className={inputCls}
                        placeholder="https://..."
                        value={book.url}
                        onChange={(e) => updateBook(i, "url", e.target.value)}
                      />
                      <button
                        onClick={() => removeBook(i)}
                        className={`${btnCls} bg-red-900/40 text-red-400 hover:bg-red-900/70`}
                      >✕</button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className={labelCls}>Hero Image URL</label>
                <input className={inputCls} placeholder="https://..." value={heroUrl} onChange={(e) => setHeroUrl(e.target.value)} />
              </div>

              {heroUrl && (
                <img src={heroUrl} alt="Hero preview" className="h-24 rounded-md object-cover border border-gray-700" />
              )}

              <div>
                <label className={labelCls}>Page Content (markdown — bottom "About" section)</label>
                <textarea className={inputCls} rows={10} value={content} onChange={(e) => setContent(e.target.value)}
                  style={{ fontFamily: "monospace", fontSize: "11px" }} />
              </div>

              <div className="flex gap-2 pt-1">
                <button onClick={handleSave} disabled={saving} className={`${btnCls} bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-50`}>
                  {saving ? "Saving…" : "Save"}
                </button>
                <button onClick={onClose} className={`${btnCls} bg-gray-700 text-gray-300 hover:bg-gray-600`}>Cancel</button>
              </div>
            </>
          ) : tab === "papers" ? (
            <YearlyPapersPanel syllabusId={syllabus.id} />
          ) : (
            <FaqsPanel syllabusId={syllabus.id} />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function SeoPages() {
  const [syllabi,  setSyllabi]  = useState<SyllabusSummary[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState("");
  const [editing,  setEditing]  = useState<SyllabusSummary | null>(null);

  useEffect(() => {
    fetch(`${API}/academic/seo/syllabi`)
      .then((r) => r.json())
      .then((data) => { setSyllabi(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const filtered = syllabi.filter((s) => {
    const q = search.toLowerCase();
    return (
      s.title.toLowerCase().includes(q) ||
      s.container_slug.toLowerCase().includes(q) ||
      (s.board?.name  ?? "").toLowerCase().includes(q) ||
      (s.grade?.name  ?? "").toLowerCase().includes(q) ||
      (s.subject?.name ?? "").toLowerCase().includes(q)
    );
  });

  const handleSaved = (updated: Partial<SyllabusSummary>) => {
    setSyllabi((prev) =>
      prev.map((s) => (s.id === editing?.id ? { ...s, ...updated } : s))
    );
  };

  return (
    <div className="flex-1 overflow-y-auto bg-gray-950 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">SEO Landing Pages</h1>
            <p className="text-xs text-gray-500 mt-1">
              Edit meta tags, content, NCERT book URLs, hero images, and previous year papers for each syllabus page.
            </p>
          </div>
          <div className="text-xs text-gray-500">{syllabi.length} syllabi</div>
        </div>

        {/* Search */}
        <input
          className="bg-gray-800 border border-gray-700 rounded-md px-3 py-2 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500 w-72"
          placeholder="Search by title, board, grade, subject…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {/* Table */}
        {loading ? (
          <p className="text-xs text-gray-500">Loading…</p>
        ) : (
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-800 text-gray-500">
                  <th className="px-4 py-3 text-left font-medium">Syllabus</th>
                  <th className="px-4 py-3 text-left font-medium">Slug</th>
                  <th className="px-3 py-3 text-center font-medium">Hero</th>
                  <th className="px-3 py-3 text-center font-medium">NCERT</th>
                  <th className="px-3 py-3 text-center font-medium">Content</th>
                  <th className="px-3 py-3 text-center font-medium">Papers</th>
                  <th className="px-4 py-3 text-right font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s, i) => (
                  <tr
                    key={s.id}
                    className={`border-b border-gray-800/60 hover:bg-gray-800/40 transition-colors ${i === filtered.length - 1 ? "border-b-0" : ""}`}
                  >
                    <td className="px-4 py-3">
                      <p className="text-gray-100 font-medium">{s.title || "(no title)"}</p>
                      <p className="text-gray-600 mt-0.5">
                        {[s.institution?.name, s.board?.name, s.grade?.name, s.subject?.name].filter(Boolean).join(" · ")}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-gray-500 font-mono">{s.container_slug}</td>
                    <td className="px-3 py-3 text-center"><Dot filled={!!s.hero_image_url} /></td>
                    <td className="px-3 py-3 text-center"><Dot filled={!!(s.ncert_books?.length)} /></td>
                    <td className="px-3 py-3 text-center"><Dot filled={s.content.length > 20} /></td>
                    <td className="px-3 py-3 text-center text-gray-400">{s.syllabus_yearly_papers.length || "—"}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setEditing(s)}
                        className={`${btnCls} bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white`}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-gray-600 text-xs">No syllabi found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <EditModal
          syllabus={editing}
          onClose={() => setEditing(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
