"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

const API      = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const inputCls = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500 w-full";
const labelCls = "block text-xs text-gray-500 mb-1";
const btnCls   = "px-3 py-1.5 rounded-md text-xs font-medium transition-colors disabled:opacity-50";
const areaCls  = `${inputCls} font-mono resize-y`;

interface Question {
  id: number;
  question_number: number;
  slug: string;
  question_text: string;
  answer_text: string;
  meta_title: string;
  meta_description: string;
  is_active: boolean;
  sort_order: number;
}

interface ChapterInfo {
  id: number;
  name: string;
  chapter_number: number;
  book: { id: number; name: string; author: string };
}

const EMPTY_FORM = {
  question_number: "", question_text: "", answer_text: "",
  meta_title: "", meta_description: "", sort_order: "",
};

async function generateAnswer(questionText: string, context: string): Promise<string> {
  const res = await fetch("/api/generate-answer", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question_text: questionText, context }),
  });
  if (!res.ok) throw new Error("Generation failed");
  const data = await res.json();
  return data.answer;
}

function QuestionRow({
  q,
  chapterContext,
  bookId,
  onRefresh,
}: {
  q: Question;
  chapterContext: string;
  bookId: number;
  onRefresh: () => void;
}) {
  const [expanded,   setExpanded]   = useState(false);
  const [saving,     setSaving]     = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genError,   setGenError]   = useState("");
  const [form, setForm] = useState({
    question_text:    q.question_text,
    answer_text:      q.answer_text,
    meta_title:       q.meta_title,
    meta_description: q.meta_description,
    sort_order:       String(q.sort_order),
    is_active:        q.is_active,
  });

  const handleSave = async () => {
    setSaving(true);
    await fetch(`${API}/academic/book-questions/${q.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question_text:    form.question_text.trim(),
        answer_text:      form.answer_text,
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
    if (!confirm(`Delete Question ${q.question_number}?`)) return;
    await fetch(`${API}/academic/book-questions/${q.id}`, { method: "DELETE" });
    onRefresh();
  };

  const handleGenerate = async () => {
    if (!form.question_text.trim()) { setGenError("Paste the question text first."); return; }
    setGenerating(true);
    setGenError("");
    try {
      const answer = await generateAnswer(form.question_text, chapterContext);
      setForm((p) => ({ ...p, answer_text: answer }));
    } catch {
      setGenError("Generation failed. Try again.");
    }
    setGenerating(false);
  };

  return (
    <div className={`rounded-xl border ${q.is_active ? "border-gray-700" : "border-gray-800 opacity-60"} bg-gray-900 overflow-hidden`}>
      <div className="flex items-center gap-3 px-4 py-3">
        <span className="font-mono text-sm font-bold text-blue-400 w-8 flex-shrink-0">Q{q.question_number}</span>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-gray-300 truncate">{q.meta_title || q.question_text.slice(0, 80) + "…"}</p>
          <p className="text-xs text-gray-600 mt-0.5">
            <span className="font-mono text-gray-500">/{q.slug}</span>
            {q.answer_text ? " · ✓ answered" : " · ⚠ no answer yet"}
          </p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <button onClick={() => setExpanded((v) => !v)} className={`${btnCls} bg-gray-800 text-gray-300 hover:bg-gray-700`}>
            {expanded ? "Close" : "Edit"}
          </button>
          <button onClick={handleDelete} className={`${btnCls} bg-red-700/20 text-red-400 hover:bg-red-700/30`}>✕</button>
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 pt-3 border-t border-gray-800 space-y-3">
          <div>
            <label className={labelCls}>Question Text (markdown supported)</label>
            <textarea
              className={areaCls}
              rows={4}
              value={form.question_text}
              onChange={(e) => setForm((p) => ({ ...p, question_text: e.target.value }))}
              placeholder="Paste the exact question from the textbook..."
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className={labelCls} style={{ marginBottom: 0 }}>Answer / Solution (markdown)</label>
              <button
                onClick={handleGenerate}
                disabled={generating}
                className={`${btnCls} bg-violet-600 hover:bg-violet-500 text-white text-xs`}
              >
                {generating ? "⏳ Generating…" : "✨ Generate Answer with AI"}
              </button>
            </div>
            {genError && <p className="text-xs text-red-400 mb-1">{genError}</p>}
            <textarea
              className={areaCls}
              rows={14}
              value={form.answer_text}
              onChange={(e) => setForm((p) => ({ ...p, answer_text: e.target.value }))}
              placeholder="Step-by-step solution will appear here after AI generation, or type manually..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Meta Title (Google snippet)</label>
              <input className={inputCls} value={form.meta_title} onChange={(e) => setForm((p) => ({ ...p, meta_title: e.target.value }))} placeholder="e.g. Q.3 Solution — Chapter 1 TS Grewal Class 12" />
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
              <input type="checkbox" id={`active-bq-${q.id}`} checked={form.is_active} onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))} className="accent-blue-500" />
              <label htmlFor={`active-bq-${q.id}`} className="text-xs text-gray-400">Active (visible on site)</label>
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

export default function BookQuestionsAdmin() {
  const params    = useParams();
  const chapterId = Number(params.chapterId);
  const bookId    = Number(params.bookId);

  const [chapterInfo, setChapterInfo] = useState<ChapterInfo | null>(null);
  const [questions,   setQuestions]   = useState<Question[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [adding,      setAdding]      = useState(false);
  const [saving,      setSaving]      = useState(false);
  const [generating,  setGenerating]  = useState(false);
  const [genError,    setGenError]    = useState("");
  const [form,        setForm]        = useState(EMPTY_FORM);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetch(`${API}/academic/book-chapters/${chapterId}/questions`);
    if (r.ok) {
      const data = await r.json();
      if (Array.isArray(data)) {
        setQuestions(data);
      } else {
        setQuestions(data.questions ?? []);
        if (data.chapter) setChapterInfo(data.chapter);
      }
    }
    setLoading(false);
  }, [chapterId]);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async () => {
    if (!form.question_number || !form.question_text.trim()) return;
    setSaving(true);
    const qNum = Number(form.question_number);
    const r = await fetch(`${API}/academic/book-chapters/${chapterId}/questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question_number:  qNum,
        slug:             `q-${qNum}`,
        question_text:    form.question_text.trim(),
        answer_text:      form.answer_text,
        meta_title:       form.meta_title.trim(),
        meta_description: form.meta_description.trim(),
        sort_order:       Number(form.sort_order || qNum),
      }),
    });
    if (r.ok) { setForm(EMPTY_FORM); setAdding(false); load(); }
    setSaving(false);
  };

  const handleGenerateNew = async () => {
    if (!form.question_text.trim()) { setGenError("Paste the question text first."); return; }
    setGenerating(true);
    setGenError("");
    try {
      const ctx = chapterInfo ? `${chapterInfo.book.name} by ${chapterInfo.book.author}, ${chapterInfo.name}` : "";
      const answer = await generateAnswer(form.question_text, ctx);
      setForm((p) => ({ ...p, answer_text: answer }));
    } catch {
      setGenError("Generation failed.");
    }
    setGenerating(false);
  };

  const chapterContext = chapterInfo
    ? `${chapterInfo.book.name} by ${chapterInfo.book.author}, ${chapterInfo.name}`
    : "";

  const answeredCount = questions.filter((q) => q.answer_text).length;

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Link href={`/arjun-adm/books/${bookId}`} className="text-xs text-gray-500 hover:text-gray-300 transition-colors">
          ← Chapters
        </Link>
      </div>

      <div>
        <h1 className="text-lg font-bold text-white">
          {chapterInfo
            ? `Questions — ${chapterInfo.name}`
            : `Questions — Chapter #${chapterId}`}
        </h1>
        {chapterInfo && (
          <p className="text-xs text-gray-500 mt-0.5">{chapterInfo.book.name} by {chapterInfo.book.author}</p>
        )}
        <p className="text-xs text-gray-500 mt-1">
          {questions.length} questions total · {answeredCount} answered · {questions.length - answeredCount} pending
        </p>
      </div>

      {/* Progress bar */}
      {questions.length > 0 && (
        <div>
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>Answer completion</span>
            <span>{answeredCount}/{questions.length}</span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-1.5">
            <div
              className="bg-green-500 h-1.5 rounded-full transition-all"
              style={{ width: `${questions.length ? (answeredCount / questions.length) * 100 : 0}%` }}
            />
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button onClick={() => setAdding((v) => !v)} className={`${btnCls} bg-blue-600 hover:bg-blue-500 text-white`}>
          {adding ? "Cancel" : "+ Add Question"}
        </button>
      </div>

      {adding && (
        <div className="rounded-xl border border-blue-500/30 bg-blue-600/5 p-4 space-y-3">
          <p className="text-xs font-semibold text-blue-400">New Question</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className={labelCls}>Q. Number*</label>
              <input type="number" className={inputCls} value={form.question_number} onChange={(e) => setForm((p) => ({ ...p, question_number: e.target.value }))} placeholder="e.g. 3" />
            </div>
            <div className="col-span-3">
              <label className={labelCls}>Meta Title (Google)</label>
              <input className={inputCls} value={form.meta_title} onChange={(e) => setForm((p) => ({ ...p, meta_title: e.target.value }))} placeholder="e.g. Q.3 Solution — Fundamentals of Partnership TS Grewal Class 12" />
            </div>
          </div>
          <div>
            <label className={labelCls}>Question Text* (paste from book — markdown ok)</label>
            <textarea className={areaCls} rows={4} value={form.question_text} onChange={(e) => setForm((p) => ({ ...p, question_text: e.target.value }))} placeholder="Paste or type the exact question text here..." />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className={labelCls} style={{ marginBottom: 0 }}>Answer / Solution</label>
              <button onClick={handleGenerateNew} disabled={generating} className={`${btnCls} bg-violet-600 hover:bg-violet-500 text-white`}>
                {generating ? "⏳ Generating…" : "✨ Generate with AI"}
              </button>
            </div>
            {genError && <p className="text-xs text-red-400 mb-1">{genError}</p>}
            <textarea className={areaCls} rows={12} value={form.answer_text} onChange={(e) => setForm((p) => ({ ...p, answer_text: e.target.value }))} placeholder="AI-generated or manually written solution..." />
          </div>
          <div>
            <label className={labelCls}>Meta Description</label>
            <input className={inputCls} value={form.meta_description} onChange={(e) => setForm((p) => ({ ...p, meta_description: e.target.value }))} />
          </div>
          <button onClick={handleAdd} disabled={saving} className={`${btnCls} bg-green-600 hover:bg-green-500 text-white`}>
            {saving ? "Saving…" : "Save Question"}
          </button>
        </div>
      )}

      {loading ? (
        <p className="text-xs text-gray-600">Loading…</p>
      ) : questions.length === 0 ? (
        <p className="text-xs text-gray-600">No questions yet. Add the first one above.</p>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => (
            <QuestionRow
              key={q.id}
              q={q}
              chapterContext={chapterContext}
              bookId={bookId}
              onRefresh={load}
            />
          ))}
        </div>
      )}
    </div>
  );
}
