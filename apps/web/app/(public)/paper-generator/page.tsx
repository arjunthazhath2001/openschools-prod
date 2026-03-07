"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { CheckSquare, Square, Download, Loader2, X, ChevronLeft, Shuffle } from "lucide-react";
import { useUser } from "@clerk/nextjs";
import AuthGateModal from "../practice/components/AuthGateModal";
import SessionTracker from "@/app/components/SessionTracker";
import Dropdown from "../practice/components/Dropdown";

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

interface Syllabus {
  id:                      number;
  title:                   string;
  institution_id:          number;
  board_id:                number | null;
  state_id:                number | null;
  grade_id:                number | null;
  affiliated_university_id:number | null;
  program_id:              number | null;
  specialization_id:       number | null;
  semester_id:             number | null;
  competitive_exam_id:     number | null;
  exam_level_id:           number | null;
  exam_paper_id:           number | null;
  subject_id:              number;
  subject:                 { name: string };
  board:                   { name: string } | null;
  state:                   { name: string } | null;
  grade:                   { name: string } | null;
}

interface Unit      { id: number; name: string }
interface Chapter   { id: number; name: string }
interface AutoCount { mark_id: number; mark_value: number; available: number }

type InstType = "school" | "college" | "competitive" | "";

function unique<T>(arr: T[], key: (t: T) => string | number) {
  const seen = new Set<string | number>();
  return arr.filter((item) => { const k = key(item); if (seen.has(k)) return false; seen.add(k); return true; });
}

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
  const { user: clerkUser, isSignedIn } = useUser();

  const [dbUserId,     setDbUserId]     = useState<number | null>(null);
  const [showAuthGate, setShowAuthGate] = useState(false);

  // Free paper state
  const [isFirstFree,  setIsFirstFree]  = useState<boolean | null>(null);

  // Mode
  const [mode,         setMode]         = useState<"chapter" | "auto">("chapter");

  // ── Cascading filter data ──────────────────────────────────────────────────
  const [allSyllabi,           setAllSyllabi]           = useState<Syllabus[]>([]);
  const [allBoards,            setAllBoards]            = useState<{ id: number; name: string }[]>([]);
  const [allStates,            setAllStates]            = useState<{ id: number; name: string }[]>([]);
  const [allGrades,            setAllGrades]            = useState<{ id: number; name: string }[]>([]);
  const [allCompExams,         setAllCompExams]         = useState<{ id: number; name: string }[]>([]);
  const [allUniversities,      setAllUniversities]      = useState<{ id: number; name: string }[]>([]);
  const [allInstitutions,      setAllInstitutions]      = useState<{ id: number; name: string }[]>([]);
  const [allPrograms,          setAllPrograms]          = useState<{ id: number; name: string }[]>([]);
  const [allCollegeSemesters,  setAllCollegeSemesters]  = useState<{ id: number; number: number }[]>([]);
  const [collegeSpecs,         setCollegeSpecs]         = useState<{ id: number; name: string }[]>([]);

  // ── Cascading selection state ──────────────────────────────────────────────
  const [instType,             setInstType]             = useState<InstType>("");
  const [boardId,              setBoardId]              = useState<number | null>(null);
  const [stateId,              setStateId]              = useState<number | null>(null);
  const [gradeId,              setGradeId]              = useState<number | null>(null);
  const [collegeInstTypeId,    setCollegeInstTypeId]    = useState<number | null>(null);
  const [collegeProgramId,     setCollegeProgramId]     = useState<number | null>(null);
  const [collegeSpecId,        setCollegeSpecId]        = useState<number | null>(null);
  const [collegeSemesterId,    setCollegeSemesterId]    = useState<number | null>(null);
  const [compLevels,           setCompLevels]           = useState<{ id: number; name: string }[]>([]);
  const [compPapers,           setCompPapers]           = useState<{ id: number; name: string }[]>([]);
  const [compLevelId,          setCompLevelId]          = useState<number | null>(null);
  const [compPaperId,          setCompPaperId]          = useState<number | null>(null);
  const [selectedSubjectId,    setSelectedSubjectId]    = useState("");
  const [syllabusId,           setSyllabusId]           = useState<number | null>(null);

  // ── Chapter-wise sub-filters ───────────────────────────────────────────────
  const [units,        setUnits]        = useState<Unit[]>([]);
  const [chapters,     setChapters]     = useState<Chapter[]>([]);
  const [unitId,       setUnitId]       = useState<number | null>(null);
  const [chapterId,    setChapterId]    = useState<number | null>(null);

  // Chapter-wise questions
  const [questions,    setQuestions]    = useState<Question[]>([]);
  const [selected,     setSelected]     = useState<Set<number>>(new Set());
  const [loadingQ,     setLoadingQ]     = useState(false);
  const [usedIds,      setUsedIds]      = useState<Set<number>>(new Set());

  // Auto (full exam)
  const [autoCounts,   setAutoCounts]   = useState<AutoCount[]>([]);
  const [markCounts,   setMarkCounts]   = useState<Record<number, number>>({});
  const [loadingCounts,setLoadingCounts]= useState(false);
  const [includeUsed,  setIncludeUsed]  = useState(false);

  // Paper details
  const [step,         setStep]         = useState<1 | 2 | 3>(1);
  const [schoolName,   setSchoolName]   = useState("");
  const [examTitle,    setExamTitle]    = useState("Annual Examination");
  const [subject,      setSubject]      = useState("");
  const [className,    setClassName]    = useState("");
  const [timeAllowed,  setTimeAllowed]  = useState("3 Hours");

  // Payment / generation
  const [pricePerMark, setPricePerMark] = useState(0.5);
  const [paying,       setPaying]       = useState(false);
  const [error,        setError]        = useState<string | null>(null);
  const [done,         setDone]         = useState(false);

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

  // ── Lookup data ────────────────────────────────────────────────────────────
  useEffect(() => {
    fetch(`${API}/filter-init`)
      .then((r) => r.json())
      .then(({ syllabi: s, boards: b, states: st, grades: g, competitiveExams: ce, universities: uni, institutions: inst, programs: prog, semesters: sem }) => {
        setAllSyllabi(s);
        setAllBoards(b);
        setAllStates(st);
        setAllGrades((g as { id: number; name: string }[]).filter((gr) => { const n = parseInt(gr.name.match(/\d+/)?.[0] ?? "0", 10); return n >= 6 && n <= 12; }));
        setAllCompExams(ce);
        setAllUniversities(uni);
        setAllInstitutions(inst);
        setAllPrograms(prog);
        setAllCollegeSemesters(sem);
      }).catch(() => {});
    fetch(`${API}/papers/pricing`)
      .then((r) => r.json()).then((d) => setPricePerMark(d.price_per_mark ?? 0.5)).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── College specializations ────────────────────────────────────────────────
  useEffect(() => {
    if (instType !== "college" || !collegeProgramId) { setCollegeSpecs([]); return; }
    fetch(`${API}/higher-education/public/specializations?program_id=${collegeProgramId}`)
      .then((r) => r.json()).then(setCollegeSpecs).catch(() => {});
  }, [collegeProgramId, instType]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Competitive exam levels ────────────────────────────────────────────────
  useEffect(() => {
    if (instType !== "competitive" || !boardId) { setCompLevels([]); setCompPapers([]); return; }
    fetch(`${API}/competitive-exams/public/levels?exam_id=${boardId}`)
      .then((r) => r.json()).then(setCompLevels).catch(() => setCompLevels([]));
  }, [boardId, instType]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Competitive exam papers ────────────────────────────────────────────────
  useEffect(() => {
    if (instType !== "competitive" || !boardId) { setCompPapers([]); return; }
    const url = compLevelId
      ? `${API}/competitive-exams/public/papers?exam_id=${boardId}&level_id=${compLevelId}`
      : `${API}/competitive-exams/public/papers?exam_id=${boardId}`;
    fetch(url).then((r) => r.json()).then(setCompPapers).catch(() => setCompPapers([]));
  }, [boardId, compLevelId, instType]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Units when syllabus selected ───────────────────────────────────────────
  useEffect(() => {
    setUnits([]); setUnitId(null); setChapters([]); setChapterId(null);
    if (!syllabusId) return;
    fetch(`${API}/academic/units?syllabus_id=${syllabusId}`)
      .then((r) => r.json()).then(setUnits).catch(() => {});
  }, [syllabusId]);

  // ── Chapters when unit selected ────────────────────────────────────────────
  useEffect(() => {
    setChapters([]); setChapterId(null);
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
    const params = new URLSearchParams({ syllabus_id: String(syllabusId), teacher_id: String(dbUserId) });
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
    const params = new URLSearchParams({ syllabus_id: String(syllabusId) });
    if (unitId)    params.set("unit_id",    String(unitId));
    if (chapterId) params.set("chapter_id", String(chapterId));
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
              syllabus_id:  syllabusId,
              question_ids: [...selected],
              school_name:  schoolName.trim(),
              exam_title:   examTitle.trim() || "Examination",
              subject:      subject.trim(),
              class_name:   className.trim(),
              time_allowed: timeAllowed.trim() || "3 Hours",
            }
          : {
              user_id:      dbUserId,
              syllabus_id:  syllabusId,
              mark_counts:  markCountsArr,
              include_used: includeUsed,
              school_name:  schoolName.trim(),
              exam_title:   examTitle.trim() || "Examination",
              subject:      subject.trim(),
              class_name:   className.trim(),
              time_allowed: timeAllowed.trim() || "3 Hours",
            };

        const res = await fetch(`${API}${freeEndpoint}`, {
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
          ? { user_id: dbUserId, syllabus_id: syllabusId, question_ids: [...selected] }
          : { user_id: dbUserId, syllabus_id: syllabusId, mark_counts: markCountsArr };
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
                      user_id: dbUserId, purchase_id: orderData.purchase_id, syllabus_id: syllabusId,
                      question_ids: [...selected],
                      razorpay_order_id: response.razorpay_order_id, razorpay_payment_id: response.razorpay_payment_id, razorpay_signature: response.razorpay_signature,
                      school_name: schoolName.trim(), exam_title: examTitle.trim() || "Examination",
                      subject: subject.trim(), class_name: className.trim(), time_allowed: timeAllowed.trim() || "3 Hours",
                    }
                  : {
                      user_id: dbUserId, purchase_id: orderData.purchase_id, syllabus_id: syllabusId,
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

  // ── Derived filter lists ───────────────────────────────────────────────────
  const schoolSyllabi      = allSyllabi.filter((s) => s.board_id !== null);
  const collegeSyllabi     = allSyllabi.filter((s) => s.affiliated_university_id !== null);
  const competitiveSyllabi = allSyllabi.filter((s) => s.competitive_exam_id !== null);

  const boardHasNationalSyllabi = boardId ? schoolSyllabi.some((s) => s.board_id === boardId && s.state_id === null) : false;
  const statesForBoard = boardId && instType === "school"
    ? boardHasNationalSyllabi
      ? unique(schoolSyllabi.filter((s) => s.board_id === boardId && s.state !== null), (s) => s.state_id!).map((s) => ({ value: s.state_id!.toString(), label: s.state!.name }))
      : allStates.map((s) => ({ value: s.id.toString(), label: s.name }))
    : [];
  const isStateRequired  = statesForBoard.length > 0;
  const gradesForBoard   = (boardId && instType === "school" && (!isStateRequired || stateId !== null))
    ? allGrades.map((g) => ({ value: g.id.toString(), label: g.name }))
    : [];

  const boardLabel   = instType === "competitive" ? "Exam" : instType === "college" ? "Affiliated University" : "Board";
  const boardOptions = instType === "competitive" ? allCompExams.map((e) => ({ value: e.id.toString(), label: e.name }))
                     : instType === "college"     ? allUniversities.map((u) => ({ value: u.id.toString(), label: u.name }))
                     : allBoards.map((b) => ({ value: b.id.toString(), label: b.name }));

  const subjectsForSelection = (() => {
    if (instType === "school") {
      if (!boardId || !gradeId) return [];
      return unique(schoolSyllabi.filter((s) => s.board_id === boardId && s.grade_id === gradeId && (stateId ? s.state_id === stateId : s.state_id === null)), (s) => s.subject_id)
        .map((s) => ({ value: s.subject_id.toString(), label: s.subject.name }));
    }
    if (instType === "college") {
      if (!boardId || !collegeInstTypeId || !collegeProgramId || !collegeSpecId || !collegeSemesterId) return [];
      return unique(collegeSyllabi.filter((s) => s.affiliated_university_id === boardId && s.institution_id === collegeInstTypeId && s.program_id === collegeProgramId && s.specialization_id === collegeSpecId && s.semester_id === collegeSemesterId), (s) => s.subject_id)
        .map((s) => ({ value: s.subject_id.toString(), label: s.subject.name }));
    }
    if (instType === "competitive") {
      if (!boardId) return [];
      let filtered = competitiveSyllabi.filter((s) => s.competitive_exam_id === boardId);
      if (compLevelId) filtered = filtered.filter((s) => s.exam_level_id === compLevelId);
      if (compPaperId) filtered = filtered.filter((s) => s.exam_paper_id === compPaperId);
      return unique(filtered, (s) => s.subject_id).map((s) => ({ value: s.subject_id.toString(), label: s.subject.name }));
    }
    return [];
  })();

  function onSubjectSelect(subjectIdStr: string) {
    setSelectedSubjectId(subjectIdStr);
    if (!subjectIdStr) { setSyllabusId(null); return; }
    const subjectId = Number(subjectIdStr);
    let candidates = allSyllabi.filter((s) => s.subject_id === subjectId);
    if (instType === "school")      candidates = candidates.filter((s) => s.board_id === boardId && (!isStateRequired || !stateId || s.state_id === stateId) && (!gradeId || s.grade_id === gradeId));
    if (instType === "college")     candidates = candidates.filter((s) => s.affiliated_university_id === boardId && s.institution_id === collegeInstTypeId && s.program_id === collegeProgramId && s.specialization_id === collegeSpecId && s.semester_id === collegeSemesterId);
    if (instType === "competitive") candidates = candidates.filter((s) => s.competitive_exam_id === boardId && (!compLevelId || s.exam_level_id === compLevelId) && (!compPaperId || s.exam_paper_id === compPaperId));
    setSyllabusId(candidates[0]?.id ?? null);
  }

  function resetFilters() {
    setInstType(""); setBoardId(null); setStateId(null); setGradeId(null);
    setCollegeInstTypeId(null); setCollegeProgramId(null); setCollegeSpecId(null); setCollegeSemesterId(null);
    setCompLevels([]); setCompPapers([]); setCompLevelId(null); setCompPaperId(null);
    setSyllabusId(null); setSelectedSubjectId("");
  }

  function resetAll() {
    setDone(false); setStep(1); setSelected(new Set()); setError(null);
    setSchoolName(""); setExamTitle("Annual Examination"); setSubject(""); setClassName(""); setTimeAllowed("3 Hours");
    if (dbUserId) {
      fetch(`${API}/papers/teacher/history?user_id=${dbUserId}`)
        .then((r) => r.json()).then((h: unknown[]) => setIsFirstFree(h.length === 0)).catch(() => {});
    }
  }

  // ─── Success screen ────────────────────────────────────────────────────────

  if (done) {
    return (
      <div className="flex min-h-screen" style={{ background: "#000" }}>
        <SessionTracker userId={dbUserId} />
        <div className="hidden lg:flex lg:w-1/2 fixed top-0 left-0 h-full flex-col justify-end">
          <img src="https://res.cloudinary.com/dnque9ctb/image/upload/v1772901613/Peace_Of_Mind_Art_Aesthetic_mpas9w.jpg" alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.18) 55%, transparent 100%)" }} />
          <div className="relative z-10 px-10 pb-14">
            <h1 className="text-4xl font-bold text-white leading-tight mb-6" style={{ textShadow: "0 2px 16px rgba(0,0,0,0.6)" }}>Paper Generator</h1>
            <ul className="space-y-3">{["Generate custom question papers for any subject instantly","CBSE-format with both question paper & answer key","First paper is completely free"].map((p) => (<li key={p} className="flex items-start gap-2.5 text-sm text-white/85"><span className="mt-0.5 text-blue-300 text-base leading-none">★</span><span>{p}</span></li>))}</ul>
          </div>
        </div>
        <main className="w-full lg:w-1/2 lg:ml-auto flex flex-col min-h-screen">
          <div className="flex-1 flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-sm w-full text-center rounded-2xl p-8"
              style={{ background: "#0d1117", border: "1px solid #1e2937" }}
            >
              <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4"
                style={{ background: "rgba(37,99,235,0.15)", border: "1px solid rgba(255,255,255,0.12)" }}>
                <Download size={24} className="text-blue-400" />
              </div>
              <h2 className="text-lg font-semibold mb-2 text-white">Papers Downloaded!</h2>
              <p className="text-xs mb-6 text-gray-500">
                Your question paper and answer key are downloading now.
              </p>
              <button
                onClick={resetAll}
                className="px-5 py-2 text-sm font-semibold rounded-xl transition-colors text-white"
                style={{ background: "#2563EB", border: "1px solid rgba(255,255,255,0.15)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.1)" }}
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
    <div className="min-h-screen flex" style={{ background: "#000" }}>
      <SessionTracker userId={dbUserId} />

      {/* Left: decorative image with overlay text — hidden on small screens */}
      <div className="hidden lg:flex lg:w-1/2 fixed top-0 left-0 h-full flex-col justify-end">
        <img
          src="https://res.cloudinary.com/dnque9ctb/image/upload/v1772901613/Peace_Of_Mind_Art_Aesthetic_mpas9w.jpg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
        {/* Dark gradient at the bottom for text legibility */}
        <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.18) 55%, transparent 100%)" }} />
        {/* Overlay content */}
        <div className="relative z-10 px-10 pb-14">
          <h1 className="text-4xl font-bold text-white leading-tight mb-6" style={{ textShadow: "0 2px 16px rgba(0,0,0,0.6)" }}>
            Paper Generator
          </h1>
          <ul className="space-y-3">
            {[
              "Generate custom question papers for any subject instantly",
              "Covers schools (CBSE, ICSE, IB, IGCSE, State Boards), colleges, and competitive exams (JEE, NEET, CAT & more) — question paper + answer key included",
              "First paper is completely free",
            ].map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-sm text-white/85">
                <span className="mt-0.5 text-blue-300 text-base leading-none">★</span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Right: paper generator content */}
      <div className="w-full lg:w-1/2 lg:ml-auto px-4 md:px-8 pb-10" style={{ paddingTop: "96px" }}>
          <div className="max-w-xl mx-auto">

            <Steps step={step} />

            {/* ── Step 1: Select questions ──────────────────────────────── */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl overflow-hidden"
                style={{ background: "#0d1117", border: "1px solid #1e2937" }}
              >
                {/* Toolbar */}
                <div className="px-4 py-3" style={{ borderBottom: "1px solid #1e2937", background: "#111827" }}>

                  {/* Mode toggle */}
                  <div className="flex gap-1 p-1 rounded-lg mb-3 w-fit" style={{ background: "#0d1117", border: "1px solid #1e2937" }}>
                    {([["chapter", "Chapter-wise"], ["auto", "Full Exam"]] as const).map(([m, label]) => (
                      <button key={m} onClick={() => { setMode(m); setError(null); }}
                        className="flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium transition-colors"
                        style={{ background: mode === m ? "#2563EB" : "transparent", color: mode === m ? "#fff" : "#6b7280" }}>
                        {m === "auto" && <Shuffle size={11} />}
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Cascading filter chain */}
                  <div
                    className="space-y-2"
                    style={{
                      "--card-border":  "#1e2937",
                      "--dropdown-bg":  "#0d1117",
                      "--foreground":   "#e5e7eb",
                      "--muted":        "#6b7280",
                      "--card-hover":   "rgba(37,99,235,0.08)",
                    } as React.CSSProperties}
                  >
                    {/* 1. Institution type */}
                    <Dropdown
                      label="Institution"
                      placeholder="Select type…"
                      value={instType}
                      options={[
                        { value: "school",      label: "School" },
                        { value: "college",     label: "College" },
                        { value: "competitive", label: "Competitive Exam" },
                      ]}
                      onChange={(v) => {
                        setInstType(v as InstType);
                        setBoardId(null); setStateId(null); setGradeId(null);
                        setCollegeInstTypeId(null); setCollegeProgramId(null); setCollegeSpecId(null); setCollegeSemesterId(null);
                        setCompLevels([]); setCompPapers([]); setCompLevelId(null); setCompPaperId(null);
                        setSyllabusId(null); setSelectedSubjectId("");
                      }}
                    />

                    {/* 2. Board / University / Exam */}
                    {instType !== "" && (
                      <Dropdown
                        label={boardLabel}
                        value={boardId?.toString() ?? ""}
                        options={boardOptions}
                        disabled={instType === ""}
                        onChange={(v) => {
                          setBoardId(v ? Number(v) : null);
                          setStateId(null); setGradeId(null);
                          setCollegeInstTypeId(null); setCollegeProgramId(null); setCollegeSpecId(null); setCollegeSemesterId(null);
                          setCompLevelId(null); setCompPaperId(null);
                          setSyllabusId(null); setSelectedSubjectId("");
                        }}
                      />
                    )}

                    {/* Competitive: Level + Paper */}
                    {instType === "competitive" && compLevels.length > 0 && (
                      <Dropdown label="Level" value={compLevelId?.toString() ?? ""} options={compLevels.map((l) => ({ value: l.id.toString(), label: l.name }))} disabled={!boardId}
                        onChange={(v) => { setCompLevelId(v ? Number(v) : null); setCompPaperId(null); setSyllabusId(null); setSelectedSubjectId(""); }} />
                    )}
                    {instType === "competitive" && compPapers.length > 0 && (
                      <Dropdown label="Paper" value={compPaperId?.toString() ?? ""} options={compPapers.map((p) => ({ value: p.id.toString(), label: p.name }))} disabled={!boardId}
                        onChange={(v) => { setCompPaperId(v ? Number(v) : null); setSyllabusId(null); setSelectedSubjectId(""); }} />
                    )}

                    {/* College cascade */}
                    {instType === "college" && (<>
                      <Dropdown label="Programme Type" value={collegeInstTypeId?.toString() ?? ""} options={allInstitutions.map((i) => ({ value: i.id.toString(), label: i.name }))} disabled={!boardId}
                        onChange={(v) => { setCollegeInstTypeId(v ? Number(v) : null); setCollegeProgramId(null); setCollegeSpecId(null); setCollegeSemesterId(null); setSyllabusId(null); setSelectedSubjectId(""); }} />
                      <Dropdown label="Programme" value={collegeProgramId?.toString() ?? ""} options={allPrograms.map((p) => ({ value: p.id.toString(), label: p.name }))} disabled={!collegeInstTypeId}
                        onChange={(v) => { setCollegeProgramId(v ? Number(v) : null); setCollegeSpecId(null); setCollegeSemesterId(null); setSyllabusId(null); setSelectedSubjectId(""); }} />
                      <Dropdown label="Specialization" value={collegeSpecId?.toString() ?? ""} options={collegeSpecs.map((s) => ({ value: s.id.toString(), label: s.name }))} disabled={!collegeProgramId}
                        onChange={(v) => { setCollegeSpecId(v ? Number(v) : null); setCollegeSemesterId(null); setSyllabusId(null); setSelectedSubjectId(""); }} />
                      <Dropdown label="Semester" value={collegeSemesterId?.toString() ?? ""} options={allCollegeSemesters.map((s) => ({ value: s.id.toString(), label: `Semester ${s.number}` }))} disabled={!collegeSpecId}
                        onChange={(v) => { setCollegeSemesterId(v ? Number(v) : null); setSyllabusId(null); setSelectedSubjectId(""); }} />
                    </>)}

                    {/* State (for state boards) */}
                    {isStateRequired && (
                      <Dropdown label="State" value={stateId?.toString() ?? ""} options={statesForBoard} disabled={!boardId}
                        onChange={(v) => { setStateId(v ? Number(v) : null); setGradeId(null); setSyllabusId(null); setSelectedSubjectId(""); }} />
                    )}

                    {/* Class (school only) */}
                    {instType === "school" && (
                      <Dropdown label="Class" value={gradeId?.toString() ?? ""} options={gradesForBoard} disabled={!boardId || (isStateRequired && !stateId)}
                        onChange={(v) => { setGradeId(v ? Number(v) : null); setSyllabusId(null); setSelectedSubjectId(""); }} />
                    )}

                    {/* Subject */}
                    <Dropdown
                      label="Subject"
                      value={selectedSubjectId}
                      options={subjectsForSelection}
                      disabled={
                        instType === "school"      ? (!boardId || !gradeId) :
                        instType === "college"     ? (!boardId || !collegeInstTypeId || !collegeProgramId || !collegeSpecId || !collegeSemesterId) :
                        instType === "competitive" ? (!boardId) :
                        true
                      }
                      onChange={onSubjectSelect}
                    />

                    {/* Chapter-wise: Unit + Chapter + Load button */}
                    {mode === "chapter" && (<>
                      <Dropdown label="Unit" value={unitId?.toString() ?? ""} options={units.map((u) => ({ value: u.id.toString(), label: u.name }))} disabled={!syllabusId}
                        onChange={(v) => setUnitId(v ? Number(v) : null)} />
                      <Dropdown label="Chapter" value={chapterId?.toString() ?? ""} options={chapters.map((c) => ({ value: c.id.toString(), label: c.name }))} disabled={!unitId}
                        onChange={(v) => setChapterId(v ? Number(v) : null)} />
                      <button onClick={loadQuestions} disabled={!syllabusId || loadingQ}
                        className="w-full py-2 text-xs font-semibold rounded-lg transition-colors text-white disabled:opacity-40"
                        style={{ background: "#2563EB", border: "1px solid rgba(255,255,255,0.15)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.1)" }}>
                        {loadingQ ? "Loading…" : "Load Questions"}
                      </button>
                    </>)}
                  </div>
                </div>

                {/* Chapter-wise question list */}
                {mode === "chapter" && (
                  <>
                    {questions.length > 0 && (
                      <div className="px-4 py-2 flex items-center justify-between"
                        style={{ borderBottom: "1px solid #1e2937", background: "#111827" }}>
                        <button onClick={toggleAll} className="flex items-center gap-2 text-xs text-gray-500 hover:text-gray-300 transition-colors">
                          {selected.size === questions.length
                            ? <CheckSquare size={13} className="text-blue-400" />
                            : <Square size={13} />}
                          {selected.size === questions.length ? "Deselect all" : `Select all (${questions.length})`}
                        </button>
                        <span className="text-xs text-gray-500">
                          {selected.size} selected · {totalMarksChapter}M
                          {isFirstFree
                            ? <span className="text-blue-400 font-semibold ml-1">· FREE</span>
                            : <span className="text-blue-400 font-semibold ml-1">· ₹{(totalMarksChapter * pricePerMark).toFixed(2)}</span>}
                        </span>
                      </div>
                    )}
                    <div style={{ maxHeight: "380px", overflowY: "auto" }}>
                      {!syllabusId ? (
                        <p className="text-xs p-5 text-gray-600">Select filters above and load questions.</p>
                      ) : loadingQ ? (
                        <div className="flex items-center gap-2 p-5 text-xs text-gray-600">
                          <Loader2 size={13} className="animate-spin" /> Loading questions…
                        </div>
                      ) : questions.length === 0 ? (
                        <p className="text-xs p-5 text-gray-600">No PAPER-mode questions found. Try different filters.</p>
                      ) : questions.map((q) => {
                        const checked = selected.has(q.id);
                        return (
                          <div key={q.id} onClick={() => toggleQuestion(q.id)}
                            className="flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors"
                            style={{ borderBottom: "1px solid #1e2937", background: checked ? "rgba(37,99,235,0.08)" : undefined }}>
                            <div className="mt-0.5 flex-shrink-0">
                              {checked ? <CheckSquare size={14} className="text-blue-400" /> : <Square size={14} className="text-gray-600" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs leading-relaxed line-clamp-2 text-gray-200">
                                {q.question_text.replace(/\*\*/g, "").replace(/\*/g, "")}
                              </p>
                              <div className="flex gap-3 mt-1 text-[10px] text-gray-600">
                                {q.chapter       && <span>{q.chapter.name}</span>}
                                {q.question_type && <span>{q.question_type.name}</span>}
                                {usedIds.has(q.id) && (
                                  <span className="px-1.5 py-0.5 rounded text-[9px] font-medium"
                                    style={{ background: "#111827", border: "1px solid #1e2937", color: "#6b7280" }}>
                                    Used
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="text-[10px] text-gray-600 flex-shrink-0 mt-0.5">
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
                      <p className="text-xs p-5 text-gray-600">Select a subject above to see mark types.</p>
                    ) : loadingCounts ? (
                      <div className="flex items-center gap-2 p-5 text-xs text-gray-600">
                        <Loader2 size={13} className="animate-spin" /> Loading…
                      </div>
                    ) : autoCounts.length === 0 ? (
                      <p className="text-xs p-5 text-gray-600">No PAPER-mode questions for this syllabus.</p>
                    ) : (
                      <>
                        <div className="px-5 py-2 grid grid-cols-4 text-[10px] uppercase tracking-wider font-semibold text-gray-600"
                          style={{ borderBottom: "1px solid #1e2937", background: "#111827" }}>
                          <span>Mark Type</span>
                          <span className="text-center">Available</span>
                          <span className="text-center">Count</span>
                          <span className="text-right">Subtotal</span>
                        </div>
                        {autoCounts.map((c) => {
                          const cnt = markCounts[c.mark_value] ?? 0;
                          return (
                            <div key={c.mark_value} className="grid grid-cols-4 items-center px-5 py-3 gap-2"
                              style={{ borderBottom: "1px solid #1e2937" }}>
                              <span className="text-sm font-semibold text-gray-200">
                                {c.mark_value} Mark{c.mark_value > 1 ? "s" : ""}
                              </span>
                              <span className="text-xs text-center text-gray-600">{c.available} ques.</span>
                              <div className="flex justify-center">
                                <input type="text" inputMode="numeric" pattern="[0-9]*"
                                  value={cnt === 0 ? "" : cnt} placeholder="0"
                                  onChange={(e) => {
                                    const v = Math.max(0, Math.min(c.available, parseInt(e.target.value.replace(/\D/g, "")) || 0));
                                    setMarkCounts((prev) => ({ ...prev, [c.mark_value]: v }));
                                  }}
                                  className="w-20 rounded-lg px-2 py-1 text-sm text-center focus:outline-none focus:ring-1 focus:ring-blue-500/50 text-gray-200"
                                  style={{ background: "#111827", border: "1px solid #1e2937" }} />
                              </div>
                              <span className="text-sm font-semibold text-right text-blue-400">
                                {cnt > 0 ? `${cnt * c.mark_value}M` : "—"}
                              </span>
                            </div>
                          );
                        })}
                        <div className="px-5 py-3 flex flex-wrap items-center justify-between gap-3"
                          style={{ borderTop: "1px solid #1e2937", background: "#111827" }}>
                          <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer select-none">
                            <input type="checkbox" checked={includeUsed} onChange={(e) => setIncludeUsed(e.target.checked)}
                              className="rounded accent-blue-500" />
                            Include previously used questions
                          </label>
                          <div className="flex gap-4 text-xs text-gray-600">
                            <span>Total · <span className="text-blue-400 font-semibold">{totalMarksAuto}M</span></span>
                            <span>Est. · <span className="text-blue-400 font-semibold">{isFirstFree ? "FREE" : `₹${(totalMarksAuto * pricePerMark).toFixed(2)}`}</span></span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                <div className="px-4 py-4 flex justify-end" style={{ borderTop: "1px solid #1e2937" }}>
                  <button onClick={() => { if (!isSignedIn) { setShowAuthGate(true); return; } setStep(2); }}
                    disabled={!canProceedStep1}
                    className="px-5 py-2 text-sm font-semibold rounded-xl transition-colors text-white disabled:opacity-40"
                    style={{ background: "#2563EB", border: "1px solid rgba(255,255,255,0.15)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.1)" }}>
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
                style={{ background: "#0d1117", border: "1px solid #1e2937" }}
              >
                <button onClick={() => setStep(1)}
                  className="flex items-center gap-1 text-xs mb-5 text-gray-600 hover:text-gray-300 transition-colors">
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
                      <label className="block text-[10px] mb-1 uppercase tracking-wide font-medium text-gray-600">{label}</label>
                      <input value={value} onChange={(e) => set(e.target.value)} placeholder={placeholder}
                        className="w-full rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/50 text-gray-200 placeholder:text-gray-700"
                        style={{ background: "#111827", border: "1px solid #1e2937" }} />
                    </div>
                  ))}
                </div>

                <div className="flex justify-end">
                  <button onClick={() => { setError(null); setStep(3); }} disabled={!canProceedStep2}
                    className="px-5 py-2 text-sm font-semibold rounded-xl transition-colors text-white disabled:opacity-40"
                    style={{ background: "#2563EB", border: "1px solid rgba(255,255,255,0.15)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.1)" }}>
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
                style={{ background: "#0d1117", border: "1px solid #1e2937" }}
              >
                <button onClick={() => setStep(2)}
                  className="flex items-center gap-1 text-xs mb-5 text-gray-600 hover:text-gray-300 transition-colors">
                  <ChevronLeft size={13} /> Back
                </button>

                <h3 className="text-sm font-semibold mb-4 text-white">Order Summary</h3>

                <div className="rounded-xl p-4 mb-4 space-y-2" style={{ background: "#111827", border: "1px solid #1e2937" }}>
                  {([
                    ["School",       schoolName],
                    ["Exam",         examTitle],
                    ["Subject",      subject],
                    ["Class",        className],
                    ["Time Allowed", timeAllowed],
                    ["Mode",         mode === "chapter" ? `${selected.size} questions selected` : "Full Exam (random)"],
                    ["Total Marks",  `${activeTotalMarks} marks`],
                  ] as [string, string][]).map(([label, val]) => (
                    <div key={label} className="flex justify-between text-xs">
                      <span className="text-gray-600">{label}</span>
                      <span className="font-medium text-gray-200">{val}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-sm font-semibold pt-2" style={{ borderTop: "1px solid #1e2937" }}>
                    <span className="text-gray-200">Total Amount</span>
                    <span className="text-blue-400">{isFirstFree ? "FREE" : `₹${totalPrice.toFixed(2)}`}</span>
                  </div>
                </div>

                {isFirstFree ? (
                  <p className="text-[11px] mb-4 text-gray-600">
                    Your first paper is completely free. Both the question paper and answer key will download immediately.
                  </p>
                ) : (
                  <p className="text-[11px] mb-4 text-gray-600">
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
                  style={{ background: "#2563EB", border: "1px solid rgba(255,255,255,0.15)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.1), 0 2px 8px rgba(37,99,235,0.35)" }}>
                  {paying
                    ? <><Loader2 size={15} className="animate-spin" /> Processing…</>
                    : <><Download size={15} /> {isFirstFree ? "Generate Free Paper" : `Pay ₹${totalPrice.toFixed(2)} & Download Papers`}</>}
                </button>
              </motion.div>
            )}

          </div>
        </div>

      <AuthGateModal open={showAuthGate} onClose={() => setShowAuthGate(false)} />
      </div>
  );
}
