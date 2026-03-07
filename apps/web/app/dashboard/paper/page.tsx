"use client";

import { useState, useEffect, useCallback } from "react";
import { useUser } from "@clerk/nextjs";
import { FileText, CheckSquare, Square, Download, Loader2, X, ChevronLeft, Shuffle } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

declare global {
  interface Window { Razorpay: any }
}

interface Question {
  id:            number;
  question_text: string;
  answer_text:   string;
  chapter:       { name: string } | null;
  subtopic:      { name: string } | null;
  mark:          { value: number } | null;
  question_type: { name: string } | null;
}

interface Syllabus  { id: number; title: string }
interface Unit      { id: number; name: string }
interface Chapter   { id: number; name: string }
interface AutoCount { mark_id: number; mark_value: number; available: number }

function downloadBase64Pdf(b64: string, filename: string) {
  const bytes  = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const blob   = new Blob([bytes], { type: "application/pdf" });
  const url    = URL.createObjectURL(blob);
  const a      = document.createElement("a");
  a.href       = url;
  a.download   = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function Steps({ step }: { step: 1 | 2 | 3 }) {
  const labels = ["Select Questions", "Paper Details", "Pay & Download"];
  return (
    <div className="flex items-center gap-2 mb-6 flex-wrap">
      {labels.map((label, i) => {
        const n      = i + 1;
        const active = n === step;
        const done   = n < step;
        return (
          <div key={n} className="flex items-center gap-2">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
              done   ? "bg-blue-600 text-white" :
              active ? "bg-blue-500 text-white" :
                       "bg-[var(--card-border)] text-[var(--muted)]"
            }`}>
              {done ? "✓" : n}
            </div>
            <span className={`text-xs ${active ? "text-[var(--foreground)] font-medium" : "text-[var(--muted)]"}`}>
              {label}
            </span>
            {i < labels.length - 1 && <div className="w-6 h-px bg-[var(--card-border)]" />}
          </div>
        );
      })}
    </div>
  );
}

export default function PaperPage() {
  const { user: clerkUser } = useUser();
  const [dbUserId,  setDbUserId]  = useState<number | null>(null);

  // ── Mode ──────────────────────────────────────────────────────────────────
  const [mode, setMode] = useState<"chapter" | "auto">("chapter");

  const [syllabi,      setSyllabi]      = useState<Syllabus[]>([]);
  const [units,        setUnits]        = useState<Unit[]>([]);
  const [chapters,     setChapters]     = useState<Chapter[]>([]);
  const [syllabusId,   setSyllabusId]   = useState("");
  const [unitId,       setUnitId]       = useState("");
  const [chapterId,    setChapterId]    = useState("");
  const [questions,    setQuestions]    = useState<Question[]>([]);
  const [selected,     setSelected]     = useState<Set<number>>(new Set());
  const [loadingQ,     setLoadingQ]     = useState(false);
  const [pricePerMark, setPricePerMark] = useState(0.5);
  const [step,         setStep]         = useState<1 | 2 | 3>(1);
  const [schoolName,   setSchoolName]   = useState("");
  const [examTitle,    setExamTitle]    = useState("Annual Examination");
  const [subject,      setSubject]      = useState("");
  const [className,    setClassName]    = useState("");
  const [timeAllowed,  setTimeAllowed]  = useState("3 Hours");
  const [paying,       setPaying]       = useState(false);
  const [error,        setError]        = useState<string | null>(null);
  const [done,         setDone]         = useState(false);

  // ── Full Exam (auto) state ─────────────────────────────────────────────────
  const [autoCounts,    setAutoCounts]    = useState<AutoCount[]>([]);
  const [markCounts,    setMarkCounts]    = useState<Record<number, number>>({});
  const [loadingCounts, setLoadingCounts] = useState(false);
  const [includeUsed,   setIncludeUsed]   = useState(false);

  // ── Chapter-wise used question tracking ───────────────────────────────────
  const [usedIds, setUsedIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    try {
      const stored = localStorage.getItem("openschools_user");
      if (stored) { const u = JSON.parse(stored); if (u?.id) setDbUserId(u.id); }
    } catch { /* ignore */ }
    const handler = (e: Event) => {
      const u = (e as CustomEvent).detail;
      if (u?.id) setDbUserId(u.id);
    };
    window.addEventListener("usersync", handler);
    return () => window.removeEventListener("usersync", handler);
  }, []);

  useEffect(() => {
    fetch(`${API}/academic/syllabi`)
      .then((r) => r.json())
      .then(setSyllabi)
      .catch(() => {});
    fetch(`${API}/papers/pricing`)
      .then((r) => r.json())
      .then((d) => setPricePerMark(d.price_per_mark ?? 0.5))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setUnits([]); setUnitId(""); setChapters([]); setChapterId("");
    if (!syllabusId) return;
    fetch(`${API}/academic/units?syllabus_id=${syllabusId}`)
      .then((r) => r.json())
      .then(setUnits)
      .catch(() => {});
  }, [syllabusId]);

  useEffect(() => {
    setChapters([]); setChapterId("");
    if (!unitId) return;
    fetch(`${API}/academic/chapters?unit_id=${unitId}`)
      .then((r) => r.json())
      .then(setChapters)
      .catch(() => {});
  }, [unitId]);

  const loadQuestions = useCallback(() => {
    if (!syllabusId) return;
    setLoadingQ(true);
    setSelected(new Set());
    const params = new URLSearchParams({ syllabus_id: syllabusId });
    if (unitId)    params.set("unit_id",    unitId);
    if (chapterId) params.set("chapter_id", chapterId);
    fetch(`${API}/papers/questions?${params}`)
      .then((r) => r.json())
      .then(setQuestions)
      .catch(() => {})
      .finally(() => setLoadingQ(false));
  }, [syllabusId, unitId, chapterId]);

  useEffect(() => {
    setQuestions([]); setSelected(new Set());
  }, [syllabusId, unitId, chapterId]);

  // ── Fetch used question IDs for chapter-wise "Used" badges ───────────────
  useEffect(() => {
    setUsedIds(new Set());
    if (!syllabusId || !dbUserId || mode !== "chapter") return;
    fetch(`${API}/papers/teacher/used-ids?teacher_id=${dbUserId}&syllabus_id=${syllabusId}`)
      .then((r) => r.json())
      .then((ids: number[]) => setUsedIds(new Set(ids)))
      .catch(() => {});
  }, [syllabusId, dbUserId, mode]);

  // ── Load auto counts ──────────────────────────────────────────────────────
  useEffect(() => {
    if (mode !== "auto" || !syllabusId || !dbUserId) { setAutoCounts([]); setMarkCounts({}); return; }
    setLoadingCounts(true);
    const params = new URLSearchParams({ syllabus_id: syllabusId, teacher_id: String(dbUserId) });
    if (includeUsed) params.set("include_used", "true");
    fetch(`${API}/papers/auto/counts?${params}`)
      .then((r) => r.json())
      .then((data: AutoCount[]) => {
        setAutoCounts(data);
        setMarkCounts(Object.fromEntries(data.map((c) => [c.mark_value, 0])));
      })
      .catch(() => {})
      .finally(() => setLoadingCounts(false));
  }, [syllabusId, mode, dbUserId, includeUsed]);

  const totalMarks = questions.filter((q) => selected.has(q.id)).reduce((s, q) => s + (q.mark?.value ?? 1), 0);
  const totalMarksAuto = autoCounts.reduce((s, c) => s + c.mark_value * (markCounts[c.mark_value] ?? 0), 0);
  const hasAnyAutoCount = autoCounts.some((c) => (markCounts[c.mark_value] ?? 0) > 0);

  const activeTotalMarks = mode === "chapter" ? totalMarks : totalMarksAuto;
  const totalPrice = parseFloat((activeTotalMarks * pricePerMark).toFixed(2));

  function toggleQuestion(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }
  function toggleAll() {
    setSelected(selected.size === questions.length ? new Set() : new Set(questions.map((q) => q.id)));
  }

  async function handlePayAndGenerate() {
    if (!dbUserId) return;
    if (mode === "chapter" && selected.size === 0) return;
    if (mode === "auto"    && !hasAnyAutoCount)    return;
    if (!schoolName.trim() || !subject.trim() || !className.trim()) {
      setError("Fill in School Name, Subject, and Class."); return;
    }
    setPaying(true); setError(null);

    const markCountsArr = mode === "auto"
      ? autoCounts.filter((c) => (markCounts[c.mark_value] ?? 0) > 0).map((c) => ({ mark_value: c.mark_value, count: markCounts[c.mark_value]! }))
      : [];

    try {
      // Create order
      const orderBody = mode === "chapter"
        ? { user_id: dbUserId, syllabus_id: Number(syllabusId), question_ids: [...selected] }
        : { user_id: dbUserId, syllabus_id: Number(syllabusId), mark_counts: markCountsArr };
      const orderEndpoint = mode === "chapter" ? "/papers/teacher/order" : "/papers/teacher/auto-order";

      const orderRes = await fetch(`${API}${orderEndpoint}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body:   JSON.stringify(orderBody),
      });
      if (!orderRes.ok) throw new Error("Failed to create payment order");
      const orderData = await orderRes.json() as { purchase_id: number; order_id: string; amount: number; key_id: string };

      await new Promise<void>((resolve, reject) => {
        const rzp = new window.Razorpay({
          key:         orderData.key_id,
          amount:      orderData.amount,
          currency:    "INR",
          name:        "OpenSchools",
          description: "Question Paper Generation",
          order_id:    orderData.order_id,
          prefill: {
            name:  clerkUser?.fullName ?? "",
            email: clerkUser?.primaryEmailAddress?.emailAddress ?? "",
          },
          theme: { color: "#3B82F6" },
          handler: async (response: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => {
            try {
              const genEndpoint = mode === "chapter" ? "/papers/teacher/generate" : "/papers/teacher/auto-generate";
              const genBody = mode === "chapter"
                ? {
                    user_id: dbUserId, purchase_id: orderData.purchase_id, syllabus_id: Number(syllabusId),
                    question_ids: [...selected],
                    razorpay_order_id: response.razorpay_order_id, razorpay_payment_id: response.razorpay_payment_id, razorpay_signature: response.razorpay_signature,
                    school_name: schoolName.trim(), exam_title: examTitle.trim() || "Examination",
                    subject: subject.trim(), class_name: className.trim(), time_allowed: timeAllowed.trim() || "3 Hours",
                  }
                : {
                    user_id: dbUserId, purchase_id: orderData.purchase_id, syllabus_id: Number(syllabusId),
                    mark_counts: markCountsArr,
                    include_used: includeUsed,
                    razorpay_order_id: response.razorpay_order_id, razorpay_payment_id: response.razorpay_payment_id, razorpay_signature: response.razorpay_signature,
                    school_name: schoolName.trim(), exam_title: examTitle.trim() || "Examination",
                    subject: subject.trim(), class_name: className.trim(), time_allowed: timeAllowed.trim() || "3 Hours",
                  };

              const genRes = await fetch(`${API}${genEndpoint}`, {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify(genBody),
              });
              if (!genRes.ok) { const d = await genRes.json().catch(() => ({})); throw new Error(d.error ?? "Generation failed"); }
              const genData = await genRes.json() as { question_pdf: string; answer_key_pdf: string };
              const safe = subject.trim().replace(/\s+/g, "_");
              downloadBase64Pdf(genData.question_pdf,   `${safe}_Question_Paper.pdf`);
              downloadBase64Pdf(genData.answer_key_pdf, `${safe}_Answer_Key.pdf`);
              setDone(true); resolve();
            } catch (err: any) { reject(err); }
          },
          modal: { ondismiss: () => reject(new Error("Payment cancelled")) },
        });
        rzp.open();
      });
    } catch (err: any) {
      const msg = err?.message ?? "Something went wrong";
      if (msg !== "Payment cancelled") setError(msg);
    } finally { setPaying(false); }
  }

  if (done) {
    return (
      <div className="flex-1 p-6 md:p-10">
        <div className="max-w-md mx-auto text-center pt-16">
          <div className="w-14 h-14 rounded-full bg-green-500/15 flex items-center justify-center mx-auto mb-4">
            <Download size={24} className="text-green-400" />
          </div>
          <h2 className="text-lg font-semibold text-[var(--foreground)] mb-2">Papers Downloaded!</h2>
          <p className="text-xs text-[var(--muted)] mb-6">
            Your question paper and answer key are in your downloads folder.
          </p>
          <button
            onClick={() => { setDone(false); setStep(1); setSelected(new Set()); setError(null); }}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Generate Another Paper
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 p-6 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 flex items-center gap-3">
          <div className="p-2.5 rounded-xl" style={{ background: "rgba(96,165,250,0.12)", border: "1px solid rgba(96,165,250,0.20)" }}>
            <FileText size={18} className="text-blue-400" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-[var(--foreground)]">Paper Generator</h1>
            <p className="text-[12px] text-[var(--muted)] mt-0.5">Select questions, pay ₹{pricePerMark}/mark, and download CBSE-format papers</p>
          </div>
        </div>

        <Steps step={step} />

        {/* Step 1 — Select questions */}
        {step === 1 && (
          <div className="rounded-2xl overflow-hidden" style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}>
            {/* Mode toggle */}
            <div className="px-5 pt-4 pb-3 flex items-center gap-3" style={{ borderBottom: "1px solid var(--card-border)" }}>
              <div className="flex gap-1 p-1 rounded-lg" style={{ background: "var(--card-hover)", border: "1px solid var(--card-border)" }}>
                {([["chapter", "Chapter-wise"], ["auto", "Full Exam"]] as const).map(([m, label]) => (
                  <button key={m} onClick={() => { setMode(m); setError(null); }}
                    className="flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium transition-colors"
                    style={{ background: mode === m ? "#2563EB" : "transparent", color: mode === m ? "#fff" : "var(--muted)" }}>
                    {m === "auto" && <Shuffle size={11} />}
                    {label}
                  </button>
                ))}
              </div>
              <select value={syllabusId} onChange={(e) => setSyllabusId(e.target.value)}
                className="bg-[var(--card-hover)] border border-[var(--card-border)] rounded-lg px-3 py-1.5 text-xs text-[var(--foreground)] focus:outline-none">
                <option value="">— Syllabus —</option>
                {syllabi.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
              {mode === "chapter" && <>
                <select value={unitId} onChange={(e) => setUnitId(e.target.value)} disabled={!syllabusId}
                  className="bg-[var(--card-hover)] border border-[var(--card-border)] rounded-lg px-3 py-1.5 text-xs text-[var(--foreground)] focus:outline-none disabled:opacity-40">
                  <option value="">— Unit —</option>
                  {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
                <select value={chapterId} onChange={(e) => setChapterId(e.target.value)} disabled={!unitId}
                  className="bg-[var(--card-hover)] border border-[var(--card-border)] rounded-lg px-3 py-1.5 text-xs text-[var(--foreground)] focus:outline-none disabled:opacity-40">
                  <option value="">— Chapter —</option>
                  {chapters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <button onClick={loadQuestions} disabled={!syllabusId || loadingQ}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-lg font-medium disabled:opacity-40 transition-colors">
                  {loadingQ ? "Loading…" : "Load Questions"}
                </button>
              </>}
            </div>

            {/* Chapter-wise: question list */}
            {mode === "chapter" && <>
              {questions.length > 0 && (
                <div className="px-4 py-2 flex items-center justify-between" style={{ borderBottom: "1px solid var(--card-border)", background: "var(--card-hover)" }}>
                  <button onClick={toggleAll} className="flex items-center gap-2 text-xs text-[var(--muted)] hover:text-[var(--foreground)] transition-colors">
                    {selected.size === questions.length ? <CheckSquare size={13} className="text-blue-400" /> : <Square size={13} />}
                    {selected.size === questions.length ? "Deselect all" : `Select all (${questions.length})`}
                  </button>
                  <span className="text-xs text-[var(--muted)]">{selected.size} selected · {totalMarks}M · ₹{(totalMarks * pricePerMark).toFixed(2)}</span>
                </div>
              )}
              <div style={{ maxHeight: "360px", overflowY: "auto" }}>
                {!syllabusId ? (
                  <p className="text-xs text-[var(--muted)] p-5">Select a syllabus and load questions.</p>
                ) : loadingQ ? (
                  <p className="text-xs text-[var(--muted)] p-5">Loading…</p>
                ) : questions.length === 0 ? (
                  <p className="text-xs text-[var(--muted)] p-5">No PAPER-mode questions found for these filters.</p>
                ) : questions.map((q) => {
                  const checked = selected.has(q.id);
                  return (
                    <div key={q.id} onClick={() => toggleQuestion(q.id)}
                      className="flex items-start gap-3 px-5 py-3 cursor-pointer transition-colors"
                      style={{ borderBottom: "1px solid var(--card-border)", background: checked ? "rgba(59,130,246,0.06)" : undefined }}>
                      <div className="mt-0.5 flex-shrink-0">
                        {checked ? <CheckSquare size={14} className="text-blue-400" /> : <Square size={14} className="text-[var(--muted)]" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-[var(--foreground)] leading-relaxed line-clamp-2">
                          {q.question_text.replace(/\*\*/g, "").replace(/\*/g, "")}
                        </p>
                        <div className="flex gap-3 mt-1 text-[10px] text-[var(--muted)]">
                          {q.chapter && <span>{q.chapter.name}</span>}
                          {q.question_type && <span>{q.question_type.name}</span>}
                          {usedIds.has(q.id) && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-medium" style={{ background: "var(--card-hover)", border: "1px solid var(--card-border)", color: "var(--muted)" }}>
                              Used
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="text-[10px] text-[var(--muted)] flex-shrink-0 mt-0.5">[{q.mark?.value ?? 1}M]</span>
                    </div>
                  );
                })}
              </div>
            </>}

            {/* Full Exam: mark count table */}
            {mode === "auto" && (
              <div>
                {!syllabusId ? (
                  <p className="text-xs text-[var(--muted)] p-5">Select a syllabus to see mark types.</p>
                ) : loadingCounts ? (
                  <p className="text-xs text-[var(--muted)] p-5">Loading…</p>
                ) : autoCounts.length === 0 ? (
                  <p className="text-xs text-[var(--muted)] p-5">No PAPER-mode questions for this syllabus.</p>
                ) : <>
                  <div className="px-5 py-2 grid grid-cols-4 text-[10px] text-[var(--muted)] uppercase tracking-wider font-semibold"
                    style={{ borderBottom: "1px solid var(--card-border)", background: "var(--card-hover)" }}>
                    <span>Mark Type</span>
                    <span className="text-center">Available</span>
                    <span className="text-center">Count</span>
                    <span className="text-right">Subtotal</span>
                  </div>
                  {autoCounts.map((c) => {
                    const cnt = markCounts[c.mark_value] ?? 0;
                    return (
                      <div key={c.mark_value} className="grid grid-cols-4 items-center px-5 py-3 gap-2"
                        style={{ borderBottom: "1px solid var(--card-border)" }}>
                        <span className="text-sm font-semibold text-[var(--foreground)]">{c.mark_value} Mark{c.mark_value > 1 ? "s" : ""}</span>
                        <span className="text-xs text-[var(--muted)] text-center">{c.available} ques.</span>
                        <div className="flex justify-center">
                          <input type="text" inputMode="numeric" pattern="[0-9]*"
                            value={cnt === 0 ? "" : cnt} placeholder="0"
                            onChange={(e) => {
                              const v = Math.max(0, Math.min(c.available, parseInt(e.target.value.replace(/\D/g, "")) || 0));
                              setMarkCounts((prev) => ({ ...prev, [c.mark_value]: v }));
                            }}
                            className="w-20 rounded-lg px-2 py-1 text-sm text-center focus:outline-none focus:ring-1 focus:ring-blue-500"
                            style={{ background: "var(--card-hover)", border: "1px solid var(--card-border)", color: "var(--foreground)" }} />
                        </div>
                        <span className="text-sm font-semibold text-right text-blue-400">
                          {cnt > 0 ? `${cnt * c.mark_value}M` : "—"}
                        </span>
                      </div>
                    );
                  })}
                  <div className="px-5 py-3 flex flex-wrap items-center justify-between gap-3"
                    style={{ borderTop: "1px solid var(--card-border)", background: "var(--card-hover)" }}>
                    <label className="flex items-center gap-2 text-xs text-[var(--muted)] cursor-pointer select-none">
                      <input type="checkbox" checked={includeUsed} onChange={(e) => setIncludeUsed(e.target.checked)}
                        className="rounded accent-blue-500" />
                      Include previously used questions
                    </label>
                    <div className="flex gap-4 text-xs text-[var(--muted)]">
                      <span>Total · <span className="text-blue-400 font-semibold">{totalMarksAuto}M</span></span>
                      <span>Est. · <span className="text-blue-400 font-semibold">₹{(totalMarksAuto * pricePerMark).toFixed(2)}</span></span>
                    </div>
                  </div>
                </>}
              </div>
            )}

            <div className="px-5 py-4 flex justify-end" style={{ borderTop: "1px solid var(--card-border)" }}>
              <button onClick={() => setStep(2)}
                disabled={mode === "chapter" ? selected.size === 0 : !hasAnyAutoCount}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-40 transition-colors">
                Next: Paper Details →
              </button>
            </div>
          </div>
        )}

        {/* Step 2 — Paper details */}
        {step === 2 && (
          <div className="rounded-2xl p-6" style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}>
            <button onClick={() => setStep(1)} className="flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--foreground)] mb-5 transition-colors">
              <ChevronLeft size={13} /> Back
            </button>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              {[
                { label: "School / Institution Name", value: schoolName,  set: setSchoolName,  placeholder: "e.g. Delhi Public School", full: true },
                { label: "Exam Title",                value: examTitle,   set: setExamTitle,   placeholder: "e.g. Annual Examination",  full: false },
                { label: "Subject",                   value: subject,     set: setSubject,     placeholder: "e.g. Mathematics",         full: false },
                { label: "Class",                     value: className,   set: setClassName,   placeholder: "e.g. Class 10",            full: false },
                { label: "Time Allowed",              value: timeAllowed, set: setTimeAllowed, placeholder: "e.g. 3 Hours",             full: false },
              ].map(({ label, value, set, placeholder, full }) => (
                <div key={label} className={full ? "md:col-span-2" : ""}>
                  <label className="block text-[10px] text-[var(--muted)] mb-1 uppercase tracking-wide font-medium">{label}</label>
                  <input value={value} onChange={(e) => set(e.target.value)} placeholder={placeholder}
                    className="w-full bg-[var(--card-hover)] border border-[var(--card-border)] rounded-lg px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-1 focus:ring-blue-500/50" />
                </div>
              ))}
            </div>
            {error && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-lg mb-4" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)" }}>
                <X size={13} className="text-red-400 flex-shrink-0" />
                <p className="text-xs text-red-400">{error}</p>
              </div>
            )}
            <div className="flex justify-end">
              <button onClick={() => { setError(null); setStep(3); }} disabled={!schoolName.trim() || !subject.trim() || !className.trim()}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg disabled:opacity-40 transition-colors">
                Next: Review & Pay →
              </button>
            </div>
          </div>
        )}

        {/* Step 3 — Pay */}
        {step === 3 && (
          <div className="rounded-2xl p-6" style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}>
            <button onClick={() => setStep(2)} className="flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--foreground)] mb-5 transition-colors">
              <ChevronLeft size={13} /> Back
            </button>
            <h3 className="text-sm font-semibold text-[var(--foreground)] mb-4">Order Summary</h3>
            <div className="rounded-xl p-4 mb-4 space-y-2" style={{ background: "var(--card-hover)", border: "1px solid var(--card-border)" }}>
              {([["School", schoolName], ["Exam", examTitle], ["Subject", subject], ["Class", className], ["Time Allowed", timeAllowed], ["Mode", mode === "chapter" ? `${selected.size} questions selected` : "Full Exam (random)"], ["Total Marks", `${activeTotalMarks} marks`]] as [string, string][]).map(([label, val]) => (
                <div key={label} className="flex justify-between text-xs">
                  <span className="text-[var(--muted)]">{label}</span>
                  <span className="text-[var(--foreground)] font-medium">{val}</span>
                </div>
              ))}
              <div className="flex justify-between text-sm font-semibold pt-2" style={{ borderTop: "1px solid var(--card-border)" }}>
                <span className="text-[var(--foreground)]">Total Amount</span>
                <span className="text-blue-400">₹{totalPrice.toFixed(2)}</span>
              </div>
            </div>
            <p className="text-[11px] text-[var(--muted)] mb-4">
              ₹{pricePerMark}/mark × {activeTotalMarks} marks = ₹{totalPrice.toFixed(2)}. PDFs download automatically after payment.
            </p>
            {error && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-lg mb-4" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)" }}>
                <X size={13} className="text-red-400 flex-shrink-0" />
                <p className="text-xs text-red-400">{error}</p>
              </div>
            )}
            <button onClick={handlePayAndGenerate} disabled={paying || !dbUserId}
              className="w-full flex items-center justify-center gap-2 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl disabled:opacity-40 transition-colors">
              {paying
                ? <><Loader2 size={15} className="animate-spin" /> Processing…</>
                : <><Download size={15} /> Pay ₹{totalPrice.toFixed(2)} &amp; Download Papers</>}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
