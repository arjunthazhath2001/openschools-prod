"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

const API      = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const inputCls = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500 w-full";
const labelCls = "block text-xs text-gray-500 mb-1";
const btnCls   = "px-3 py-1.5 rounded-md text-xs font-medium transition-colors";
const areaCls  = `${inputCls} font-mono resize-y`;

// ─── Types ────────────────────────────────────────────────────────────────────

interface SyllabusSummary {
  id:            number;
  title:         string;
  container_slug: string;
  board?:  { name: string; slug: string } | null;
  grade?:  { name: string; slug: string } | null;
  subject?: { name: string; slug: string } | null;
}

interface SubPage {
  id:                 number;
  syllabus_id:        number;
  slug:               string;
  page_type:          string;
  title:              string;
  meta_title:         string;
  meta_description:   string;
  content:            string;
  is_active:          boolean;
  sort_order:         number;
  parent_sub_page_id: number | null;
  faqs:               SubPageFaq[];
  children:           { id: number; slug: string; title: string }[];
}

interface SubPageFaq {
  id:         number;
  sub_page_id: number;
  question:   string;
  answer:     string;
  sort_order: number;
  is_active:  boolean;
}

const PAGE_TYPES = [
  "syllabus", "chapters", "important-questions", "revision-notes",
  "previous-year-papers", "sample-papers", "ncert-solutions",
  "author-solutions", "generic",
];

// ─── FAQ sub-panel ────────────────────────────────────────────────────────────

function FaqsPanel({ subPageId }: { subPageId: number }) {
  const [faqs,    setFaqs]    = useState<SubPageFaq[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding,  setAdding]  = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [form, setForm] = useState({ question: "", answer: "", sort_order: "0" });

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetch(`${API}/academic/sub-pages/${subPageId}/faqs`);
    if (r.ok) setFaqs(await r.json());
    setLoading(false);
  }, [subPageId]);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async () => {
    if (!form.question || !form.answer) return;
    setSaving(true);
    const r = await fetch(`${API}/academic/sub-pages/${subPageId}/faqs`, {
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
      load();
    }
    setSaving(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this FAQ?")) return;
    await fetch(`${API}/academic/sub-page-faqs/${id}`, { method: "DELETE" });
    load();
  };

  const handleToggle = async (faq: SubPageFaq) => {
    await fetch(`${API}/academic/sub-page-faqs/${faq.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !faq.is_active }),
    });
    load();
  };

  return (
    <div className="mt-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-gray-400">FAQs ({faqs.length})</p>
        <button
          onClick={() => setAdding((v) => !v)}
          className={`${btnCls} bg-blue-600/20 text-blue-400 hover:bg-blue-600/30`}
        >
          {adding ? "Cancel" : "+ Add FAQ"}
        </button>
      </div>

      {adding && (
        <div className="space-y-2 p-3 bg-gray-800/50 rounded-lg border border-gray-700">
          <div>
            <label className={labelCls}>Question</label>
            <input className={inputCls} value={form.question} onChange={(e) => setForm((p) => ({ ...p, question: e.target.value }))} placeholder="e.g. What is goodwill?" />
          </div>
          <div>
            <label className={labelCls}>Answer</label>
            <textarea className={areaCls} rows={3} value={form.answer} onChange={(e) => setForm((p) => ({ ...p, answer: e.target.value }))} placeholder="Answer text..." />
          </div>
          <div className="flex items-center gap-3">
            <div className="w-20">
              <label className={labelCls}>Order</label>
              <input type="number" className={inputCls} value={form.sort_order} onChange={(e) => setForm((p) => ({ ...p, sort_order: e.target.value }))} />
            </div>
            <button
              onClick={handleAdd}
              disabled={saving}
              className={`${btnCls} bg-green-600 hover:bg-green-500 text-white mt-4`}
            >
              {saving ? "Saving…" : "Save FAQ"}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-xs text-gray-600">Loading…</p>
      ) : faqs.length === 0 ? (
        <p className="text-xs text-gray-600">No FAQs yet.</p>
      ) : (
        <div className="space-y-2">
          {faqs.map((faq) => (
            <div key={faq.id} className={`p-3 rounded-lg border text-xs space-y-1 ${faq.is_active ? "border-gray-700 bg-gray-800/30" : "border-gray-800 bg-gray-900 opacity-50"}`}>
              <p className="text-gray-200 font-medium">{faq.question}</p>
              <p className="text-gray-400">{faq.answer}</p>
              <div className="flex gap-2 pt-1">
                <button onClick={() => handleToggle(faq)} className={`${btnCls} ${faq.is_active ? "bg-gray-700 text-gray-300" : "bg-green-700/30 text-green-400"} hover:opacity-80`}>
                  {faq.is_active ? "Deactivate" : "Activate"}
                </button>
                <button onClick={() => handleDelete(faq.id)} className={`${btnCls} bg-red-700/20 text-red-400 hover:bg-red-700/30`}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Sub-page edit panel ──────────────────────────────────────────────────────

function SubPagePanel({ subPage, allSubPages, onRefresh, publicBaseUrl }: { subPage: SubPage; allSubPages: SubPage[]; onRefresh: () => void; publicBaseUrl: string }) {
  const [expanded,  setExpanded]  = useState(false);
  const [showFaqs,  setShowFaqs]  = useState(false);
  const [editing,   setEditing]   = useState(false);
  const [saving,    setSaving]    = useState(false);
  const [form, setForm] = useState({
    title:              subPage.title,
    meta_title:         subPage.meta_title,
    meta_description:   subPage.meta_description,
    content:            subPage.content,
    page_type:          subPage.page_type,
    sort_order:         String(subPage.sort_order),
    is_active:          subPage.is_active,
    parent_sub_page_id: subPage.parent_sub_page_id != null ? String(subPage.parent_sub_page_id) : "",
  });

  const handleSave = async () => {
    setSaving(true);
    const r = await fetch(`${API}/academic/sub-pages/${subPage.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title:              form.title.trim(),
        meta_title:         form.meta_title.trim(),
        meta_description:   form.meta_description.trim(),
        content:            form.content,
        page_type:          form.page_type,
        sort_order:         Number(form.sort_order),
        is_active:          form.is_active,
        parent_sub_page_id: form.parent_sub_page_id !== "" ? Number(form.parent_sub_page_id) : null,
      }),
    });
    if (r.ok) { setEditing(false); onRefresh(); }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!confirm(`Delete sub-page "${subPage.slug}"? This will also delete its FAQs.`)) return;
    await fetch(`${API}/academic/sub-pages/${subPage.id}`, { method: "DELETE" });
    onRefresh();
  };

  return (
    <div className={`rounded-xl border ${subPage.is_active ? "border-gray-700" : "border-gray-800 opacity-60"} bg-gray-900 overflow-hidden`}>
      {/* Row header */}
      <div className="flex items-center gap-3 px-4 py-3">
        <span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${subPage.is_active ? "bg-green-500" : "bg-gray-600"}`} />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-gray-100 truncate">{subPage.title}</p>
          <p className="text-xs text-gray-500">
            <span className="font-mono text-blue-400">/{subPage.slug}</span>
            &nbsp;·&nbsp;{subPage.page_type}&nbsp;·&nbsp;order {subPage.sort_order}
            {subPage.children.length > 0 && (
              <span className="ml-1 text-amber-400">({subPage.children.length} children)</span>
            )}
            {subPage.parent_sub_page_id != null && (
              <span className="ml-1 text-blue-300">↳ child</span>
            )}
          </p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <a
            href={`${publicBaseUrl}/${subPage.slug}`}
            target="_blank"
            rel="noreferrer"
            className={`${btnCls} bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white`}
          >
            View ↗
          </a>
          <button onClick={() => setExpanded((v) => !v)} className={`${btnCls} bg-gray-800 text-gray-300 hover:bg-gray-700`}>
            {expanded ? "Collapse" : "Edit"}
          </button>
          <Link href={`/arjun-adm/seo-sub-pages/questions/${subPage.id}`} className={`${btnCls} bg-green-700/20 text-green-400 hover:bg-green-700/30`}>
            Questions
          </Link>
          <button onClick={() => { setExpanded(true); setShowFaqs((v) => !v); }} className={`${btnCls} bg-indigo-700/20 text-indigo-400 hover:bg-indigo-700/30`}>
            FAQs
          </button>
          <button onClick={handleDelete} className={`${btnCls} bg-red-700/20 text-red-400 hover:bg-red-700/30`}>
            ✕
          </button>
        </div>
      </div>

      {/* Edit form */}
      {expanded && (
        <div className="px-4 pb-4 border-t border-gray-800 pt-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Title (H1)</label>
              <input className={inputCls} value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Meta Title (Google)</label>
              <input className={inputCls} value={form.meta_title} onChange={(e) => setForm((p) => ({ ...p, meta_title: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Meta Description</label>
            <textarea className={areaCls} rows={2} value={form.meta_description} onChange={(e) => setForm((p) => ({ ...p, meta_description: e.target.value }))} />
          </div>
          <div>
            <label className={labelCls}>Content (Markdown)</label>
            <textarea className={areaCls} rows={14} value={form.content} onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Page Type</label>
              <select className={inputCls} value={form.page_type} onChange={(e) => setForm((p) => ({ ...p, page_type: e.target.value }))}>
                {PAGE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Parent Sub-page (optional)</label>
              <select className={inputCls} value={form.parent_sub_page_id} onChange={(e) => setForm((p) => ({ ...p, parent_sub_page_id: e.target.value }))}>
                <option value="">— none (top-level) —</option>
                {allSubPages
                  .filter((sp) => sp.id !== subPage.id && !sp.parent_sub_page_id)
                  .map((sp) => (
                    <option key={sp.id} value={sp.id}>{sp.title} (/{sp.slug})</option>
                  ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className={labelCls}>Sort Order</label>
              <input type="number" className={inputCls} value={form.sort_order} onChange={(e) => setForm((p) => ({ ...p, sort_order: e.target.value }))} />
            </div>
            <div className="flex items-center gap-2 pb-1">
              <input type="checkbox" id={`active-${subPage.id}`} checked={form.is_active} onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))} className="accent-blue-500" />
              <label htmlFor={`active-${subPage.id}`} className="text-xs text-gray-400">Active</label>
            </div>
            <button onClick={handleSave} disabled={saving} className={`${btnCls} bg-green-600 hover:bg-green-500 text-white`}>
              {saving ? "Saving…" : "Save Changes"}
            </button>
          </div>

          {showFaqs && <FaqsPanel subPageId={subPage.id} />}
        </div>
      )}

      {/* FAQs panel when expanded from header button */}
      {!expanded && showFaqs && (
        <div className="px-4 pb-4 border-t border-gray-800 pt-3">
          <FaqsPanel subPageId={subPage.id} />
        </div>
      )}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function SeoSubPagesAdmin() {
  const [syllabi,       setSyllabi]       = useState<SyllabusSummary[]>([]);
  const [selectedId,    setSelectedId]    = useState<number | null>(null);
  const [subPages,      setSubPages]      = useState<SubPage[]>([]);
  const [loadingSyl,    setLoadingSyl]    = useState(true);
  const [loadingSub,    setLoadingSub]    = useState(false);
  const [adding,        setAdding]        = useState(false);
  const [savingNew,     setSavingNew]     = useState(false);
  const [newForm, setNewForm] = useState({
    slug: "", page_type: "generic", title: "", meta_title: "", meta_description: "", content: "", sort_order: "0", parent_sub_page_id: "",
  });

  // Load syllabi list
  useEffect(() => {
    (async () => {
      setLoadingSyl(true);
      const r = await fetch(`${API}/academic/syllabi`);
      if (r.ok) setSyllabi(await r.json());
      setLoadingSyl(false);
    })();
  }, []);

  // Load sub-pages when syllabus selected
  const loadSubPages = useCallback(async () => {
    if (!selectedId) return;
    setLoadingSub(true);
    const r = await fetch(`${API}/academic/syllabi/${selectedId}/sub-pages`);
    if (r.ok) setSubPages(await r.json());
    setLoadingSub(false);
  }, [selectedId]);

  useEffect(() => { loadSubPages(); }, [loadSubPages]);

  const handleAddNew = async () => {
    if (!selectedId || !newForm.slug || !newForm.title) return;
    setSavingNew(true);
    const r = await fetch(`${API}/academic/syllabi/${selectedId}/sub-pages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug:             newForm.slug.trim().toLowerCase(),
        page_type:        newForm.page_type,
        title:            newForm.title.trim(),
        meta_title:       newForm.meta_title.trim(),
        meta_description: newForm.meta_description.trim(),
        content:          newForm.content,
        sort_order:       Number(newForm.sort_order),
        ...(newForm.parent_sub_page_id !== "" ? { parent_sub_page_id: Number(newForm.parent_sub_page_id) } : {}),
      }),
    });
    if (r.ok) {
      setNewForm({ slug: "", page_type: "generic", title: "", meta_title: "", meta_description: "", content: "", sort_order: "0", parent_sub_page_id: "" });
      setAdding(false);
      loadSubPages();
    }
    setSavingNew(false);
  };

  const selectedSyllabus = syllabi.find((s) => s.id === selectedId);
  const publicBaseUrl = selectedSyllabus?.board?.slug && selectedSyllabus?.grade?.slug && selectedSyllabus?.subject?.slug
    ? `/school/${selectedSyllabus.board.slug}/${selectedSyllabus.grade.slug}/${selectedSyllabus.subject.slug}`
    : null;

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-lg font-bold text-white">SEO Sub-pages</h1>
        <p className="text-xs text-gray-500 mt-1">
          Manage additional SEO pages per syllabus (syllabus, chapters, revision-notes, important-questions, etc.)
        </p>
      </div>

      {/* Syllabus picker */}
      <div>
        <label className={labelCls}>Select Syllabus</label>
        {loadingSyl ? (
          <p className="text-xs text-gray-600">Loading syllabi…</p>
        ) : (
          <select
            className={`${inputCls} max-w-md`}
            value={selectedId ?? ""}
            onChange={(e) => setSelectedId(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">— pick a syllabus —</option>
            {syllabi.map((s) => (
              <option key={s.id} value={s.id}>
                {[s.board?.name, s.grade?.name, s.subject?.name].filter(Boolean).join(" · ") || s.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {selectedId && (
        <>
          {/* URL preview */}
          {selectedSyllabus && (
            <div className="rounded-lg bg-gray-800/50 border border-gray-700 px-4 py-2 text-xs text-gray-400 font-mono">
              Sub-pages will live at: <span className="text-blue-400">
                /school/[board]/[grade]/[subject]/<strong>[slug]</strong>
              </span>
            </div>
          )}

          {/* Add new */}
          <div className="flex justify-end">
            <button onClick={() => setAdding((v) => !v)} className={`${btnCls} bg-blue-600 hover:bg-blue-500 text-white`}>
              {adding ? "Cancel" : "+ New Sub-page"}
            </button>
          </div>

          {adding && (
            <div className="rounded-xl border border-blue-500/30 bg-blue-600/5 p-4 space-y-3">
              <p className="text-xs font-semibold text-blue-400">New Sub-page</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Slug (URL segment)*</label>
                  <input className={inputCls} placeholder="e.g. ts-grewal-chapter-1" value={newForm.slug} onChange={(e) => setNewForm((p) => ({ ...p, slug: e.target.value }))} />
                </div>
                <div>
                  <label className={labelCls}>Page Type*</label>
                  <select className={inputCls} value={newForm.page_type} onChange={(e) => setNewForm((p) => ({ ...p, page_type: e.target.value }))}>
                    {PAGE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Parent Sub-page (optional)</label>
                  <select className={inputCls} value={newForm.parent_sub_page_id} onChange={(e) => setNewForm((p) => ({ ...p, parent_sub_page_id: e.target.value }))}>
                    <option value="">— none (top-level) —</option>
                    {subPages
                      .filter((sp) => !sp.parent_sub_page_id)
                      .map((sp) => (
                        <option key={sp.id} value={sp.id}>{sp.title} (/{sp.slug})</option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Title (H1)*</label>
                  <input className={inputCls} value={newForm.title} onChange={(e) => setNewForm((p) => ({ ...p, title: e.target.value }))} />
                </div>
                <div>
                  <label className={labelCls}>Meta Title</label>
                  <input className={inputCls} value={newForm.meta_title} onChange={(e) => setNewForm((p) => ({ ...p, meta_title: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className={labelCls}>Meta Description</label>
                <textarea className={areaCls} rows={2} value={newForm.meta_description} onChange={(e) => setNewForm((p) => ({ ...p, meta_description: e.target.value }))} />
              </div>
              <div>
                <label className={labelCls}>Content (Markdown)</label>
                <textarea className={areaCls} rows={8} value={newForm.content} onChange={(e) => setNewForm((p) => ({ ...p, content: e.target.value }))} placeholder="Write markdown content here..." />
              </div>
              <div className="flex items-center gap-3">
                <div className="w-24">
                  <label className={labelCls}>Sort Order</label>
                  <input type="number" className={inputCls} value={newForm.sort_order} onChange={(e) => setNewForm((p) => ({ ...p, sort_order: e.target.value }))} />
                </div>
                <button onClick={handleAddNew} disabled={savingNew} className={`${btnCls} bg-green-600 hover:bg-green-500 text-white mt-4`}>
                  {savingNew ? "Creating…" : "Create Sub-page"}
                </button>
              </div>
            </div>
          )}

          {/* Sub-pages list */}
          {loadingSub ? (
            <p className="text-xs text-gray-600">Loading sub-pages…</p>
          ) : subPages.length === 0 ? (
            <p className="text-xs text-gray-600">No sub-pages yet for this syllabus.</p>
          ) : (
            <div className="space-y-3">
              {subPages.map((sp) => (
                <SubPagePanel key={sp.id} subPage={sp} allSubPages={subPages} onRefresh={loadSubPages} publicBaseUrl={publicBaseUrl ?? ""} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
