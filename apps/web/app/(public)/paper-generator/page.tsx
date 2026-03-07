"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Moon, Sun, FileText, CheckSquare, Square, Download, Loader2, X, ChevronLeft, Shuffle, Sparkles } from "lucide-react";
import { useUser } from "@clerk/nextjs";
import UserMenu from "../practice/components/UserMenu";
import StarBackground from "../practice/components/StarBackground";
import AuthGateModal from "../practice/components/AuthGateModal";
import SessionTracker from "@/app/components/SessionTracker";

declare global {
  interface Window { Razorpay: any }
}

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

// ─── Types ────────────────────────────────────────────────────────────────────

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

// ─── Helpers ──────────────────────────────────────────────────────────────────

function downloadBase64Pdf(b64: string, filename: string) {
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const blob  = new Blob([bytes], { type: "application/pdf" });
  const url   = URL.createObjectURL(blob);
  const a     = document.createElement("a");
  a.href      = url;
  a.download  = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function useTheme() {
  const [theme, setThemeState] = useState<"dark" | "light">("dark");
  useEffect(() => {
    const saved = (localStorage.getItem("theme") as "dark" | "light") || "dark";
    setThemeState(saved);
    document.documentElement.setAttribute("data-theme", saved);
  }, []);
  const toggle = useCallback(() => {
    const next = theme === "dark" ? "light" : "dark";
    setThemeState(next);
    localStorage.setItem("theme", next);
    document.documentElement.setAttribute("data-theme", next);
  }, [theme]);
  return { theme, toggle };
}

// ─── Step indicator ───────────────────────────────────────────────────────────

function Steps({ step }: { step: 1 | 2 | 3 }) {
  const labels = ["Select Questions", "Paper Details", "Review & Download"];
  return (
    <div className="flex items-center gap-2 mb-6 flex-wrap">
      {labels.map((label, i) => {
        const n      = i + 1;
        const active = n === step;
        const done   = n < step;
        return (
          <div key={n} className="flex items-center gap-2">
            <div
              className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
              style={{
                background: done ? "#2563EB" : active ? "rgba(59,130,246,0.2)" : "var(--card-border)",
                color:      done || active ? (done ? "#fff" : "#60a5fa") : "var(--muted)",
                border:     active ? "1px solid rgba(59,130,246,0.5)" : "none",
              }}
            >
              {done ? "✓" : n}
            </div>
            <span className="text-xs" style={{ color: active ? "var(--foreground)" : "var(--muted)", fontWeight: active ? 500 : 400 }}>
              {label}
            </span>
            {i < labels.length - 1 && <div className="w-8 h-px" style={{ background: "var(--card-border)" }} />}
          </div>
        );
      })}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PaperGeneratorPage() {
  const { theme, toggle: toggleTheme } = useTheme();
  const { user: clerkUser, isSignedIn } = useUser();

  const [dbUserId,      setDbUserId]      = useState<number | null>(null);
  const [showAuthGate,  setShowAuthGate]  = useState(false);
  const [onlineCount,   setOnlineCount]   = useState(120);

  // Free paper state
  const [isFirstFree,   setIsFirstFree]   = useState<boolean | null>(null); // null = loading

  // Mode
  const [mode,          setMode]          = useState<"chapter" | "auto">("chapter");

  // Filters
  const [syllabi,       setSyllabi]       = useState<Syllabus[]>([]);
  const [units,         setUnits]         = useState<Unit[]>([]);
  const [chapters,      setChapters]      = useState<Chapter[]>([]);
  const [syllabusId,    setSyllabusId]    = useState("");
  const [unitId,        setUnitId]        = useState("");
  const [chapterId,     setChapterId]     = useState("");

  // Chapter-wise questions
  const [questions,     setQuestions]     = useState<Question[]>([]);
  const [selected,      setSelected]      = useState<Set<number>>(new Set());
  const [loadingQ,      setLoadingQ]      = useState(false);
  const [usedIds,       setUsedIds]       = useState<Set<number>>(new Set());

  // Auto (full exam)
  const [autoCounts,    setAutoCounts]    = useState<AutoCount[]>([]);
  const [markCounts,    setMarkCounts]    = useState<Record<number, number>>({});
  const [loadingCounts, setLoadingCounts] = useState(false);
  const [includeUsed,   setIncludeUsed]   = useState(false);

  // Paper details
  const [step,          setStep]          = useState<1 | 2 | 3>(1);
  const [schoolName,    setSchoolName]    = useState("");
  const [examTitle,     setExamTitle]     = useState("Annual Examination");
  const [subject,       setSubject]       = useState("");
  const [className,     setClassName]     = useState("");
  const [timeAllowed,   setTimeAllowed]   = useState("3 Hours");

  // Payment / generation
  const [pricePerMark,  setPricePerMark]  = useState(0.5);
  const [paying,        setPaying]        = useState(false);
  const [error,         setError]         = useState<string | null>(null);
  const [done,          setDone]          = useState(false);

  // ── Derived totals ─────────────────────────────────────────────────────────
  const totalMarksChapter = questions.filter((q) => selected.has(q.id)).reduce((s, q) => s + (q.mark?.value ?? 1), 0);
  const totalMarksAuto    = autoCounts.reduce((s, c) => s + c.mark_value * (markCounts[c.mark_value] ?? 0), 0);
  const hasAnyAutoCount   = autoCounts.some((c) => (markCounts[c.mark_value] ?? 0) > 0);
  const activeTotalMarks  = mode === "chapter" ? totalMarksChapter : totalMarksAuto;
  const totalPrice        = parseFloat((activeTotalMarks * pricePerMark).toFixed(2));

  // ── User sync ──────────────────────────────────────────────────────────────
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

  // ── Check if this teacher's first paper (free) ─────────────────────────────
  useEffect(() => {
    if (!dbUserId) { setIsFirstFree(null); return; }
    fetch(`${API}/papers/teacher/history?user_id=${dbUserId}`)
      .then((r) => r.json())
      .then((history: unknown[]) => setIsFirstFree(history.length === 0))
      .catch(() => setIsFirstFree(false));
  }, [dbUserId]);

  // ── Fluctuating online count ────────────────────────────────────────────────
  useEffect(() => {
    const schedule = () => setTimeout(() => {
      setOnlineCount((n) => Math.min(180, Math.max(100, n + (Math.random() < 0.5 ? 1 : -1) * (1 + Math.floor(Math.random() * 3)))));
      id = schedule();
    }, 2000 + Math.random() * 2000);
    let id = schedule();
    return () => clearTimeout(id);
  }, []);

  // ── Lookup data ────────────────────────────────────────────────────────────
  useEffect(() => {
    fetch(`${API}/academic/syllabi`)
      .then((r) => r.json()).then(setSyllabi).catch(() => {});
    fetch(`${API}/papers/pricing`)
      .then((r) => r.json()).then((d) => setPricePerMark(d.price_per_mark ?? 0.5)).catch(() => {});
  }, []);

  useEffect(() => {
    setUnits([]); setUnitId(""); setChapters([]); setChapterId("");
    if (!syllabusId) return;
    fetch(`${API}/academic/units?syllabus_id=${syllabusId}`)
      .then((r) => r.json()).then(setUnits).catch(() => {});
  }, [syllabusId]);

  useEffect(() => {
    setChapters([]); setChapterId("");
    if (!unitId) return;
    fetch(`${API}/academic/chapters?unit_id=${unitId}`)
      .then((r) => r.json()).then(setChapters).catch(() => {});
  }, [unitId]);

  // ── Used IDs (chapter mode) ────────────────────────────────────────────────
  useEffect(() => {
    setUsedIds(new Set());
    if (!syllabusId || !dbUserId || mode !== "chapter") return;
    fetch(`${API}/papers/teacher/used-ids?teacher_id=${dbUserId}&syllabus_id=${syllabusId}`)
      .then((r) => r.json()).then((ids: number[]) => setUsedIds(new Set(ids))).catch(() => {});
  }, [syllabusId, dbUserId, mode]);

  // ── Auto counts ────────────────────────────────────────────────────────────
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

  // ── Load chapter-wise questions ────────────────────────────────────────────
  useEffect(() => { setQuestions([]); setSelected(new Set()); }, [syllabusId, unitId, chapterId]);

  const loadQuestions = useCallback(() => {
    if (!syllabusId) return;
    setLoadingQ(true);
    setSelected(new Set());
    const params = new URLSearchParams({ syllabus_id: syllabusId });
    if (unitId)    params.set("unit_id",    unitId);
    if (chapterId) params.set("chapter_id", chapterId);
    fetch(`${API}/papers/questions?${params}`)
      .then((r) => r.json()).then(setQuestions).catch(() => {})
      .finally(() => setLoadingQ(false));
  }, [syllabusId, unitId, chapterId]);

  function toggleQuestion(id: number) {
    setSelected((prev) => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s; });
  }
  function toggleAll() {
    setSelected(selected.size === questions.length ? new Set() : new Set(questions.map((q) => q.id)));
  }

  // ── Generate (free or paid) ────────────────────────────────────────────────
  async function handleGenerate() {
    if (!dbUserId) { setShowAuthGate(true); return; }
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
      if (isFirstFree) {
        // ── Free path ────────────────────────────────────────────────────────
        const freeEndpoint = mode === "chapter"
          ? "/papers/teacher/free-generate"
          : "/papers/teacher/auto-free-generate";

        const freeBody = mode === "chapter"
          ? {
              user_id:      dbUserId,
              syllabus_id:  Number(syllabusId),
              question_ids: [...selected],
              school_name:  schoolName.trim(),
              exam_title:   examTitle.trim() || "Examination",
              subject:      subject.trim(),
              class_name:   className.trim(),
              time_allowed: timeAllowed.trim() || "3 Hours",
            }
          : {
              user_id:      dbUserId,
              syllabus_id:  Number(syllabusId),
              mark_counts:  markCountsArr,
              include_used: includeUsed,
              school_name:  schoolName.trim(),
              exam_title:   examTitle.trim() || "Examination",
              subject:      subject.trim(),
              class_name:   className.trim(),
              time_allowed: timeAllowed.trim() || "3 Hours",
            };

        const res  = await fetch(`${API}${freeEndpoint}`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body:   JSON.stringify(freeBody),
        });
        if (!res.ok) {
          const d = await res.json().catch(() => ({}));
          throw new Error(d.error ?? "Generation failed");
        }
        const genData = await res.json() as { question_pdf: string; answer_key_pdf: string };
        const safe    = subject.trim().replace(/\s+/g, "_");
        downloadBase64Pdf(genData.question_pdf,   `${safe}_Question_Paper.pdf`);
        downloadBase64Pdf(genData.answer_key_pdf, `${safe}_Answer_Key.pdf`);
        setDone(true);
      } else {
        // ── Paid path ────────────────────────────────────────────────────────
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
                      mark_counts: markCountsArr, include_used: includeUsed,
                      razorpay_order_id: response.razorpay_order_id, razorpay_payment_id: response.razorpay_payment_id, razorpay_signature: response.razorpay_signature,
                      school_name: schoolName.trim(), exam_title: examTitle.trim() || "Examination",
                      subject: subject.trim(), class_name: className.trim(), time_allowed: timeAllowed.trim() || "3 Hours",
                    };

                const genRes = await fetch(`${API}${genEndpoint}`, {
                  method: "POST", headers: { "Content-Type": "application/json" },
                  body:   JSON.stringify(genBody),
                });
                if (!genRes.ok) { const d = await genRes.json().catch(() => ({})); throw new Error(d.error ?? "Generation failed"); }
                const genData = await genRes.json() as { question_pdf: string; answer_key_pdf: string };
                const safe    = subject.trim().replace(/\s+/g, "_");
                downloadBase64Pdf(genData.question_pdf,   `${safe}_Question_Paper.pdf`);
                downloadBase64Pdf(genData.answer_key_pdf, `${safe}_Answer_Key.pdf`);
                setDone(true); resolve();
              } catch (err: any) { reject(err); }
            },
            modal: { ondismiss: () => reject(new Error("Payment cancelled")) },
          });
          rzp.open();
        });
      }
    } catch (err: any) {
      const msg = err?.message ?? "Something went wrong";
      if (msg !== "Payment cancelled") setError(msg);
    } finally { setPaying(false); }
  }

  function resetAll() {
    setDone(false); setStep(1); setSelected(new Set()); setError(null);
    setSchoolName(""); setExamTitle("Annual Examination"); setSubject(""); setClassName(""); setTimeAllowed("3 Hours");
    // Re-check free status
    if (dbUserId) {
      fetch(`${API}/papers/teacher/history?user_id=${dbUserId}`)
        .then((r) => r.json()).then((h: unknown[]) => setIsFirstFree(h.length === 0)).catch(() => {});
    }
  }

  // ─── Success screen ────────────────────────────────────────────────────────

  if (done) {
    return (
      <div className="flex min-h-screen relative" style={{ background: "var(--bg)" }}>
        <StarBackground />
        <SessionTracker userId={dbUserId} />
        <main className="flex-1 flex flex-col min-h-screen relative z-10">
          <PaperGenHeader theme={theme} toggleTheme={toggleTheme} onlineCount={onlineCount} />
          <div className="flex-1 flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-sm w-full text-center rounded-2xl p-8"
              style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
            >
              <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4"
                style={{ background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.25)" }}>
                <Download size={24} className="text-green-400" />
              </div>
              <h2 className="text-lg font-semibold mb-2" style={{ color: "var(--foreground)" }}>Papers Downloaded!</h2>
              <p className="text-xs mb-6" style={{ color: "var(--muted)" }}>
                Your question paper and answer key are downloading now.
              </p>
              <button
                onClick={resetAll}
                className="px-5 py-2 text-sm font-medium rounded-xl transition-colors text-white"
                style={{ background: "#2563EB" }}
              >
                Generate Another Paper
              </button>
            </motion.div>
          </div>
        </main>
      </div>
    );
  }

  // ─── Main render ───────────────────────────────────────────────────────────

  const canProceedStep1 = mode === "chapter" ? selected.size > 0 : hasAnyAutoCount;
  const canProceedStep2 = schoolName.trim() && subject.trim() && className.trim();

  return (
    <div className="flex min-h-screen relative" style={{ background: "var(--bg)" }}>
      <StarBackground />
      <SessionTracker userId={dbUserId} />

      <main className="flex-1 flex flex-col min-h-screen relative z-10">
        <PaperGenHeader theme={theme} toggleTheme={toggleTheme} onlineCount={onlineCount} />

        <div className="flex-1 p-4 md:p-6 pb-10">
          <div className="max-w-3xl mx-auto">

            {/* Hero */}
            <div className="mb-6 flex items-start gap-4">
              <div className="p-3 rounded-2xl flex-shrink-0"
                style={{ background: "rgba(59,130,246,0.10)", border: "1px solid rgba(59,130,246,0.20)" }}>
                <FileText size={22} className="text-blue-400" />
              </div>
              <div>
                <h1 className="text-xl font-semibold" style={{ color: "var(--foreground)" }}>
                  Paper Generator
                </h1>
                <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                  Select questions → fill details → download CBSE-format paper &amp; answer key · ₹{pricePerMark}/mark
                </p>
              </div>

              {/* Free badge */}
              {isFirstFree && (
                <div className="ml-auto flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
                  style={{ background: "rgba(34,197,94,0.10)", border: "1px solid rgba(34,197,94,0.25)", color: "#4ade80" }}>
                  <Sparkles size={12} />
                  First paper FREE
                </div>
              )}
            </div>

            <Steps step={step} />

            {/* ── Step 1: Select questions ──────────────────────────────── */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl overflow-hidden"
                style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
              >
                {/* Toolbar */}
                <div className="px-4 py-3 flex flex-wrap items-center gap-2"
                  style={{ borderBottom: "1px solid var(--card-border)", background: "var(--card-hover)" }}>

                  {/* Mode toggle */}
                  <div className="flex gap-1 p-1 rounded-lg" style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}>
                    {([["chapter", "Chapter-wise"], ["auto", "Full Exam"]] as const).map(([m, label]) => (
                      <button key={m} onClick={() => { setMode(m); setError(null); }}
                        className="flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium transition-colors"
                        style={{ background: mode === m ? "#2563EB" : "transparent", color: mode === m ? "#fff" : "var(--muted)" }}>
                        {m === "auto" && <Shuffle size={11} />}
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Syllabus */}
                  <select value={syllabusId} onChange={(e) => setSyllabusId(e.target.value)}
                    className="rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500/50"
                    style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", color: "var(--foreground)" }}>
                    <option value="">— Syllabus —</option>
                    {syllabi.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                  </select>

                  {/* Chapter-wise extra filters */}
                  {mode === "chapter" && (
                    <>
                      <select value={unitId} onChange={(e) => setUnitId(e.target.value)} disabled={!syllabusId}
                        className="rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500/50 disabled:opacity-40"
                        style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", color: "var(--foreground)" }}>
                        <option value="">— Unit —</option>
                        {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                      </select>
                      <select value={chapterId} onChange={(e) => setChapterId(e.target.value)} disabled={!unitId}
                        className="rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500/50 disabled:opacity-40"
                        style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", color: "var(--foreground)" }}>
                        <option value="">— Chapter —</option>
                        {chapters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                      <button onClick={loadQuestions} disabled={!syllabusId || loadingQ}
                        className="px-4 py-1.5 text-xs font-medium rounded-lg transition-colors text-white disabled:opacity-40"
                        style={{ background: "#2563EB" }}>
                        {loadingQ ? "Loading…" : "Load Questions"}
                      </button>
                    </>
                  )}
                </div>

                {/* Chapter-wise question list */}
                {mode === "chapter" && (
                  <>
                    {questions.length > 0 && (
                      <div className="px-4 py-2 flex items-center justify-between"
                        style={{ borderBottom: "1px solid var(--card-border)", background: "var(--card-hover)" }}>
                        <button onClick={toggleAll} className="flex items-center gap-2 text-xs transition-colors"
                          style={{ color: "var(--muted)" }}>
                          {selected.size === questions.length
                            ? <CheckSquare size={13} className="text-blue-400" />
                            : <Square size={13} />}
                          {selected.size === questions.length ? "Deselect all" : `Select all (${questions.length})`}
                        </button>
                        <span className="text-xs" style={{ color: "var(--muted)" }}>
                          {selected.size} selected · {totalMarksChapter}M
                          {isFirstFree
                            ? <span className="text-green-400 font-semibold ml-1">· FREE</span>
                            : <span className="text-blue-400 font-semibold ml-1">· ₹{(totalMarksChapter * pricePerMark).toFixed(2)}</span>}
                        </span>
                      </div>
                    )}
                    <div style={{ maxHeight: "380px", overflowY: "auto" }}>
                      {!syllabusId ? (
                        <p className="text-xs p-5" style={{ color: "var(--muted)" }}>Select a syllabus and load questions.</p>
                      ) : loadingQ ? (
                        <div className="flex items-center gap-2 p-5 text-xs" style={{ color: "var(--muted)" }}>
                          <Loader2 size={13} className="animate-spin" /> Loading questions…
                        </div>
                      ) : questions.length === 0 ? (
                        <p className="text-xs p-5" style={{ color: "var(--muted)" }}>No PAPER-mode questions found. Try different filters.</p>
                      ) : questions.map((q) => {
                        const checked = selected.has(q.id);
                        return (
                          <div key={q.id} onClick={() => toggleQuestion(q.id)}
                            className="flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors"
                            style={{ borderBottom: "1px solid var(--card-border)", background: checked ? "rgba(59,130,246,0.06)" : undefined }}>
                            <div className="mt-0.5 flex-shrink-0">
                              {checked ? <CheckSquare size={14} className="text-blue-400" /> : <Square size={14} style={{ color: "var(--muted)" }} />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs leading-relaxed line-clamp-2" style={{ color: "var(--foreground)" }}>
                                {q.question_text.replace(/\*\*/g, "").replace(/\*/g, "")}
                              </p>
                              <div className="flex gap-3 mt-1 text-[10px]" style={{ color: "var(--muted)" }}>
                                {q.chapter       && <span>{q.chapter.name}</span>}
                                {q.question_type && <span>{q.question_type.name}</span>}
                                {usedIds.has(q.id) && (
                                  <span className="px-1.5 py-0.5 rounded text-[9px] font-medium"
                                    style={{ background: "var(--card-hover)", border: "1px solid var(--card-border)", color: "var(--muted)" }}>
                                    Used
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="text-[10px] flex-shrink-0 mt-0.5" style={{ color: "var(--muted)" }}>
                              [{q.mark?.value ?? 1}M]
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* Full-exam mark count table */}
                {mode === "auto" && (
                  <div>
                    {!syllabusId ? (
                      <p className="text-xs p-5" style={{ color: "var(--muted)" }}>Select a syllabus to see mark types.</p>
                    ) : loadingCounts ? (
                      <div className="flex items-center gap-2 p-5 text-xs" style={{ color: "var(--muted)" }}>
                        <Loader2 size={13} className="animate-spin" /> Loading…
                      </div>
                    ) : autoCounts.length === 0 ? (
                      <p className="text-xs p-5" style={{ color: "var(--muted)" }}>No PAPER-mode questions for this syllabus.</p>
                    ) : (
                      <>
                        <div className="px-5 py-2 grid grid-cols-4 text-[10px] uppercase tracking-wider font-semibold"
                          style={{ borderBottom: "1px solid var(--card-border)", background: "var(--card-hover)", color: "var(--muted)" }}>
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
                              <span className="text-sm font-semibold" style={{ color: "var(--foreground)" }}>
                                {c.mark_value} Mark{c.mark_value > 1 ? "s" : ""}
                              </span>
                              <span className="text-xs text-center" style={{ color: "var(--muted)" }}>{c.available} ques.</span>
                              <div className="flex justify-center">
                                <input type="text" inputMode="numeric" pattern="[0-9]*"
                                  value={cnt === 0 ? "" : cnt} placeholder="0"
                                  onChange={(e) => {
                                    const v = Math.max(0, Math.min(c.available, parseInt(e.target.value.replace(/\D/g, "")) || 0));
                                    setMarkCounts((prev) => ({ ...prev, [c.mark_value]: v }));
                                  }}
                                  className="w-20 rounded-lg px-2 py-1 text-sm text-center focus:outline-none focus:ring-1 focus:ring-blue-500/50"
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
                          <label className="flex items-center gap-2 text-xs cursor-pointer select-none" style={{ color: "var(--muted)" }}>
                            <input type="checkbox" checked={includeUsed} onChange={(e) => setIncludeUsed(e.target.checked)}
                              className="rounded accent-blue-500" />
                            Include previously used questions
                          </label>
                          <div className="flex gap-4 text-xs" style={{ color: "var(--muted)" }}>
                            <span>Total · <span className="text-blue-400 font-semibold">{totalMarksAuto}M</span></span>
                            {isFirstFree
                              ? <span>Est. · <span className="text-green-400 font-semibold">FREE</span></span>
                              : <span>Est. · <span className="text-blue-400 font-semibold">₹{(totalMarksAuto * pricePerMark).toFixed(2)}</span></span>}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                <div className="px-4 py-4 flex justify-end" style={{ borderTop: "1px solid var(--card-border)" }}>
                  <button onClick={() => { if (!isSignedIn) { setShowAuthGate(true); return; } setStep(2); }}
                    disabled={!canProceedStep1}
                    className="px-5 py-2 text-sm font-medium rounded-xl transition-colors text-white disabled:opacity-40"
                    style={{ background: "#2563EB" }}>
                    Next: Paper Details →
                  </button>
                </div>
              </motion.div>
            )}

            {/* ── Step 2: Paper details ────────────────────────────────── */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl p-6"
                style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
              >
                <button onClick={() => setStep(1)}
                  className="flex items-center gap-1 text-xs mb-5 transition-colors"
                  style={{ color: "var(--muted)" }}>
                  <ChevronLeft size={13} /> Back
                </button>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  {([
                    { label: "School / Institution Name", value: schoolName,  set: setSchoolName,  placeholder: "e.g. Delhi Public School",  full: true  },
                    { label: "Exam Title",                value: examTitle,   set: setExamTitle,   placeholder: "e.g. Annual Examination",   full: false },
                    { label: "Subject",                   value: subject,     set: setSubject,     placeholder: "e.g. Mathematics",          full: false },
                    { label: "Class",                     value: className,   set: setClassName,   placeholder: "e.g. Class 10",             full: false },
                    { label: "Time Allowed",              value: timeAllowed, set: setTimeAllowed, placeholder: "e.g. 3 Hours",              full: false },
                  ] as { label: string; value: string; set: (v: string) => void; placeholder: string; full: boolean }[]).map(({ label, value, set, placeholder, full }) => (
                    <div key={label} className={full ? "md:col-span-2" : ""}>
                      <label className="block text-[10px] mb-1 uppercase tracking-wide font-medium" style={{ color: "var(--muted)" }}>{label}</label>
                      <input value={value} onChange={(e) => set(e.target.value)} placeholder={placeholder}
                        className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/50"
                        style={{ background: "var(--card-hover)", border: "1px solid var(--card-border)", color: "var(--foreground)" }} />
                    </div>
                  ))}
                </div>

                <div className="flex justify-end">
                  <button onClick={() => { setError(null); setStep(3); }} disabled={!canProceedStep2}
                    className="px-5 py-2 text-sm font-medium rounded-xl transition-colors text-white disabled:opacity-40"
                    style={{ background: "#2563EB" }}>
                    Next: Review & Download →
                  </button>
                </div>
              </motion.div>
            )}

            {/* ── Step 3: Review & pay/free ────────────────────────────── */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl p-6"
                style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}
              >
                <button onClick={() => setStep(2)}
                  className="flex items-center gap-1 text-xs mb-5 transition-colors"
                  style={{ color: "var(--muted)" }}>
                  <ChevronLeft size={13} /> Back
                </button>

                <h3 className="text-sm font-semibold mb-4" style={{ color: "var(--foreground)" }}>Order Summary</h3>

                <div className="rounded-xl p-4 mb-4 space-y-2" style={{ background: "var(--card-hover)", border: "1px solid var(--card-border)" }}>
                  {([
                    ["School",        schoolName],
                    ["Exam",          examTitle],
                    ["Subject",       subject],
                    ["Class",         className],
                    ["Time Allowed",  timeAllowed],
                    ["Mode",          mode === "chapter" ? `${selected.size} questions selected` : "Full Exam (random)"],
                    ["Total Marks",   `${activeTotalMarks} marks`],
                  ] as [string, string][]).map(([label, val]) => (
                    <div key={label} className="flex justify-between text-xs">
                      <span style={{ color: "var(--muted)" }}>{label}</span>
                      <span className="font-medium" style={{ color: "var(--foreground)" }}>{val}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-sm font-semibold pt-2" style={{ borderTop: "1px solid var(--card-border)" }}>
                    <span style={{ color: "var(--foreground)" }}>Total Amount</span>
                    {isFirstFree
                      ? <span className="text-green-400">FREE</span>
                      : <span className="text-blue-400">₹{totalPrice.toFixed(2)}</span>}
                  </div>
                </div>

                {isFirstFree ? (
                  <p className="text-[11px] mb-4" style={{ color: "var(--muted)" }}>
                    Your first paper is completely free. Both the question paper and answer key will download immediately.
                  </p>
                ) : (
                  <p className="text-[11px] mb-4" style={{ color: "var(--muted)" }}>
                    ₹{pricePerMark}/mark × {activeTotalMarks} marks = ₹{totalPrice.toFixed(2)}. PDFs download automatically after payment.
                  </p>
                )}

                {error && (
                  <div className="flex items-center gap-2 px-4 py-3 rounded-xl mb-4"
                    style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)" }}>
                    <X size={13} className="text-red-400 flex-shrink-0" />
                    <p className="text-xs text-red-400">{error}</p>
                  </div>
                )}

                <button onClick={handleGenerate} disabled={paying || !dbUserId}
                  className="w-full flex items-center justify-center gap-2 py-3 text-sm font-semibold rounded-xl disabled:opacity-40 transition-colors text-white"
                  style={{ background: isFirstFree ? "linear-gradient(135deg,#16a34a,#15803d)" : "#2563EB" }}>
                  {paying
                    ? <><Loader2 size={15} className="animate-spin" /> Processing…</>
                    : isFirstFree
                      ? <><Sparkles size={15} /> Generate Free Paper</>
                      : <><Download size={15} /> Pay ₹{totalPrice.toFixed(2)} &amp; Download Papers</>}
                </button>
              </motion.div>
            )}

          </div>
        </div>
      </main>

      <AuthGateModal open={showAuthGate} onClose={() => setShowAuthGate(false)} />
    </div>
  );
}

// ─── Shared header ─────────────────────────────────────────────────────────────

function PaperGenHeader({
  theme, toggleTheme, onlineCount,
}: {
  theme: "dark" | "light";
  toggleTheme: () => void;
  onlineCount: number;
}) {
  return (
    <header
      className="sticky top-0 z-30 border-b border-[var(--card-border)] px-5 py-3 flex items-center justify-between"
      style={{
        background:     "var(--sidebar-bg)",
        backdropFilter: "blur(20px)",
        paddingTop:     "max(0.75rem, env(safe-area-inset-top, 0.75rem))",
      }}
    >
      <div className="flex items-center gap-3">
        {/* Online count */}
        <div
          className="flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium"
          style={
            theme === "dark"
              ? { background: "#0a1f0d", border: "1px solid #1a3a1e", color: "#4ade80" }
              : { background: "rgba(22,163,74,0.08)", border: "1px solid rgba(22,163,74,0.25)", color: "#15803d" }
          }
        >
          <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          {onlineCount} online
        </div>

        {/* Page label */}
        <div
          className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px]"
          style={{ background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.2)", color: "var(--muted)" }}
        >
          <span className="text-blue-400">📄</span>
          <span>Paper Generator</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <UserMenu />

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="relative flex items-center w-14 h-7 rounded-full cursor-pointer shrink-0"
          style={{
            background:  theme === "dark" ? "rgba(29,78,216,0.12)"  : "rgba(245,158,11,0.10)",
            border:      theme === "dark" ? "1px solid rgba(59,130,246,0.2)" : "1px solid rgba(245,158,11,0.2)",
            boxShadow:   "inset 0 1px 3px rgba(0,0,0,0.25)",
          }}
          aria-label="Toggle theme"
        >
          <Moon size={10} className="absolute left-1.5 text-blue-300 opacity-50" />
          <Sun  size={10} className="absolute right-1.5 text-amber-300 opacity-50" />
          <motion.div
            animate={{ x: theme === "dark" ? 2 : 30 }}
            transition={{ type: "spring", stiffness: 500, damping: 35 }}
            className="absolute w-[22px] h-[22px] rounded-full flex items-center justify-center"
            style={{
              background: theme === "dark" ? "#3B82F6" : "#F59E0B",
              border:     "1px solid rgba(255,255,255,0.18)",
              boxShadow:  theme === "dark"
                ? "inset 0 1px 0 rgba(255,255,255,0.18), 0 1px 4px rgba(59,130,246,0.25)"
                : "inset 0 1px 0 rgba(255,255,255,0.2), 0 1px 4px rgba(245,158,11,0.25)",
            }}
          >
            {theme === "dark" ? <Moon size={11} className="text-white" /> : <Sun size={11} className="text-white" />}
          </motion.div>
        </button>
      </div>
    </header>
  );
}
