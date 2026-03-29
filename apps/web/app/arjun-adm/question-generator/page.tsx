"use client";

import { useState, useEffect } from "react";

const API      = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const inputCls = "bg-gray-800 border border-gray-700 rounded-md px-2.5 py-1.5 text-xs text-gray-100 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500";
const selectCls = `${inputCls} cursor-pointer [color-scheme:dark]`;

// ─── Types ────────────────────────────────────────────────────────────────────

interface Syllabus        { id: number; title: string; container_slug: string; has_exam_tracks: boolean; has_cb_questions: boolean; }
interface Unit            { id: number; name: string; }
interface Chapter         { id: number; name: string; unit_id: number; }
interface Subtopic        { id: number; name: string; chapter_id: number; }
interface QuestionType    { id: number; name: string; }
interface AllowedMark     { id: number; mark_id: number; mark: { value: number }; is_active: boolean; }
interface DifficultyLevel { id: number; level: string; }
interface QuestionMode    { id: number; name: string; }

interface GeneratedQuestion {
  id:                   number;
  question_text:        string;
  answer_text:          string;
  quiz_question:        string;
  quiz_expected_answer: string;
  evaluation_type:      string;
  chapter:              { name: string };
  subtopic:             { name: string };
  mark:                 { value: number };
  difficulty_level:     { level: string };
  mode:                 { name: string };
  question_type:        { name: string } | null;
}

// ─── QuestionCard ─────────────────────────────────────────────────────────────

function QuestionCard({
  q, onApprove, onReject, status,
}: {
  q: GeneratedQuestion;
  onApprove: () => void;
  onReject:  () => void;
  status:    "pending" | "approved" | "rejected";
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`border rounded-lg overflow-hidden transition-colors ${
      status === "approved" ? "border-green-800 bg-green-950/20"
      : status === "rejected" ? "border-gray-800 bg-gray-900/50 opacity-50"
      : "border-gray-700 bg-gray-900"
    }`}>
      {/* Header */}
      <div className="flex items-start gap-3 px-4 py-3">
        <span className={`flex-shrink-0 text-xs font-mono px-1.5 py-0.5 rounded mt-0.5 ${
          q.evaluation_type === "NUMERIC"
            ? "bg-purple-900 text-purple-300"
            : "bg-blue-900 text-blue-300"
        }`}>{q.evaluation_type}</span>
        <p className="text-sm text-gray-200 flex-1 leading-relaxed">{q.question_text}</p>
        <button onClick={() => setExpanded((p) => !p)}
          className="flex-shrink-0 text-xs text-gray-500 hover:text-gray-300 ml-2 mt-0.5">
          {expanded ? "▲" : "▼"}
        </button>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className="border-t border-gray-800 px-4 py-3 space-y-3">
          <div>
            <p className="text-xs text-gray-500 mb-1 uppercase tracking-wide">Answer</p>
            <p className="text-xs text-gray-300 leading-relaxed whitespace-pre-wrap">{q.answer_text}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-gray-500 mb-1 uppercase tracking-wide">Quiz Question</p>
              <p className="text-xs text-gray-400 leading-relaxed">{q.quiz_question}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1 uppercase tracking-wide">Expected Answer</p>
              <p className="text-xs text-gray-400">{q.quiz_expected_answer}</p>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      {status === "pending" && (
        <div className="flex items-center gap-2 px-4 py-2.5 border-t border-gray-800 bg-gray-900/50">
          <button onClick={onApprove}
            className="text-xs px-3 py-1.5 bg-green-700 hover:bg-green-600 text-white rounded-md transition-colors">
            Approve
          </button>
          <button onClick={onReject}
            className="text-xs px-3 py-1.5 border border-red-800 text-red-400 hover:bg-red-950 rounded-md transition-colors">
            Reject
          </button>
        </div>
      )}
      {status === "approved" && (
        <div className="px-4 py-2.5 border-t border-green-800">
          <span className="text-xs text-green-400">Approved — live in question bank</span>
        </div>
      )}
      {status === "rejected" && (
        <div className="px-4 py-2.5 border-t border-gray-800">
          <span className="text-xs text-gray-600">Rejected</span>
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function QuestionGeneratorPage() {
  // Lookup data
  const [syllabi,     setSyllabi]     = useState<Syllabus[]>([]);
  const [difficulties, setDifficulties] = useState<DifficultyLevel[]>([]);
  const [modes,       setModes]       = useState<QuestionMode[]>([]);

  // Syllabus searchable combobox
  const [sylSearch, setSylSearch] = useState("");
  const [sylOpen,   setSylOpen]   = useState(false);

  // Cascading selectors
  const [selSyllabusId,  setSelSyllabusId]  = useState("");
  const [units,          setUnits]          = useState<Unit[]>([]);
  const [selUnitId,      setSelUnitId]      = useState("");
  const [chapters,       setChapters]       = useState<Chapter[]>([]);
  const [selChapterId,   setSelChapterId]   = useState("");
  const [subtopics,      setSubtopics]      = useState<Subtopic[]>([]);
  const [selSubtopicIds, setSelSubtopicIds] = useState<number[]>([]);
  const [qTypes,         setQTypes]         = useState<QuestionType[]>([]);
  const [allowedMarks,   setAllowedMarks]   = useState<AllowedMark[]>([]);

  // Form fields
  const [selQTypeIds,          setSelQTypeIds]          = useState<number[]>([]);
  const [selMarkIds,           setSelMarkIds]           = useState<number[]>([]);
  const [selDiffIds,           setSelDiffIds]           = useState<number[]>([]);
  const [selModeId,            setSelModeId]            = useState("");
  const [count,                setCount]                = useState("10");
  const [syllabusHasExamTracks,  setSyllabusHasExamTracks]  = useState(false);
  const [selExamTrack,           setSelExamTrack]           = useState<"" | "BASIC" | "STANDARD">("");
  const [syllabusHasCbQuestions, setSyllabusHasCbQuestions] = useState(false);
  const [selIsCompetencyBased,   setSelIsCompetencyBased]   = useState(false);

  // Results
  const [generating, setGenerating] = useState(false);
  const [error,      setError]      = useState<string | null>(null);
  const [batchId,    setBatchId]    = useState<number | null>(null);
  const [questions,  setQuestions]  = useState<GeneratedQuestion[]>([]);
  const [qStatus,    setQStatus]    = useState<Record<number, "pending" | "approved" | "rejected">>({});

  // Load static lookup data on mount
  useEffect(() => {
    Promise.all([
      fetch(`${API}/academic/syllabi?is_active=true`).then((r) => r.json()),
      fetch(`${API}/academic/difficulty-levels`).then((r) => r.json()),
      fetch(`${API}/questions/modes`).then((r) => r.json()),
    ]).then(([syls, diffs, ms]) => {
      setSyllabi(syls); setDifficulties(diffs); setModes(ms);
      setSelDiffIds((diffs as DifficultyLevel[]).map((d) => d.id));
      const practice = (ms as QuestionMode[]).find((m) => m.name.toLowerCase() === "practice");
      if (practice) setSelModeId(String(practice.id));
    });
  }, []);

  // Load units + question types + allowed marks when syllabus changes
  useEffect(() => {
    if (!selSyllabusId) { setUnits([]); setQTypes([]); setAllowedMarks([]); setSelMarkIds([]); setSyllabusHasExamTracks(false); setSelExamTrack(""); setSyllabusHasCbQuestions(false); setSelIsCompetencyBased(false); return; }
    const found = syllabi.find((s) => s.id === Number(selSyllabusId));
    setSyllabusHasExamTracks(found?.has_exam_tracks ?? false);
    if (!found?.has_exam_tracks) setSelExamTrack("");
    setSyllabusHasCbQuestions(found?.has_cb_questions ?? false);
    if (!found?.has_cb_questions) setSelIsCompetencyBased(false);
    Promise.all([
      fetch(`${API}/academic/units?syllabus_id=${selSyllabusId}`).then((r) => r.json()),
      fetch(`${API}/questions/types?syllabus_id=${selSyllabusId}`).then((r) => r.json()),
      fetch(`${API}/academic/syllabus-allowed-marks?syllabus_id=${selSyllabusId}`).then((r) => r.json()),
    ]).then(([us, qt, am]) => {
      const active: AllowedMark[] = am.filter((m: AllowedMark) => m.is_active);
      setUnits(us); setQTypes(qt); setAllowedMarks(active);
      setSelMarkIds(active.map((m) => m.mark_id));      // pre-select all marks
      setSelQTypeIds((qt as QuestionType[]).map((t) => t.id)); // pre-select all question types
    });
    setSelUnitId(""); setChapters([]); setSelChapterId(""); setSubtopics([]); setSelSubtopicIds([]);
  }, [selSyllabusId]);

  // Load chapters when unit changes
  useEffect(() => {
    if (!selUnitId) { setChapters([]); setSelChapterId(""); return; }
    fetch(`${API}/academic/chapters?unit_id=${selUnitId}`)
      .then((r) => r.json()).then(setChapters);
    setSelChapterId(""); setSubtopics([]); setSelSubtopicIds([]);
  }, [selUnitId]);

  // Load subtopics when chapter changes
  useEffect(() => {
    if (!selChapterId) { setSubtopics([]); setSelSubtopicIds([]); return; }
    fetch(`${API}/academic/subtopics?chapter_id=${selChapterId}`)
      .then((r) => r.json())
      .then((data: Subtopic[]) => { setSubtopics(data); setSelSubtopicIds(data.map((s) => s.id)); });
  }, [selChapterId]);

  const filteredSyllabi = syllabi.filter((s) =>
    (s.title || s.container_slug).toLowerCase().includes(sylSearch.toLowerCase())
  );

  const canGenerate = selSyllabusId && selChapterId && selSubtopicIds.length > 0 && selMarkIds.length > 0 && selDiffIds.length > 0 && selModeId && Number(count) >= 1;

  async function generate() {
    if (!canGenerate) return;
    setGenerating(true); setError(null); setBatchId(null); setQuestions([]); setQStatus({});
    try {
      const body: Record<string, unknown> = {
        syllabus_id:         Number(selSyllabusId),
        chapter_id:          Number(selChapterId),
        subtopic_ids:        selSubtopicIds,
        mark_ids:            selMarkIds,
        difficulty_level_ids: selDiffIds,
        mode_id:             Number(selModeId),
        count:               Number(count),
      };
      if (selQTypeIds.length > 0) body.question_type_ids = selQTypeIds;
      if (syllabusHasExamTracks) body.exam_track = selExamTrack || null;
      if (syllabusHasCbQuestions) body.is_competency_based = selIsCompetencyBased;

      const res = await fetch(`${API}/question-generator/generate`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? "Generation failed");

      setBatchId(data.batch_id);
      setQuestions(data.questions);
      const initStatus: Record<number, "pending" | "approved" | "rejected"> = {};
      for (const q of data.questions) initStatus[q.id] = "pending";
      setQStatus(initStatus);
    } catch (e: any) {
      setError(e.message ?? "Generation failed");
    } finally {
      setGenerating(false);
    }
  }

  async function approve(id: number) {
    const res = await fetch(`${API}/question-generator/approve/${id}`, { method: "PATCH" });
    if (res.ok) setQStatus((p) => ({ ...p, [id]: "approved" }));
  }

  async function reject(id: number) {
    const res = await fetch(`${API}/question-generator/reject/${id}`, { method: "PATCH" });
    if (res.ok) setQStatus((p) => ({ ...p, [id]: "rejected" }));
  }

  function approveAll() {
    questions.forEach((q) => { if (qStatus[q.id] === "pending") approve(q.id); });
  }

  const pendingCount  = questions.filter((q) => qStatus[q.id] === "pending").length;
  const approvedCount = questions.filter((q) => qStatus[q.id] === "approved").length;

  return (
    <div className="flex flex-col h-full gap-4">

      {/* Header */}
      <div className="flex-shrink-0 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Question Generator</h1>
          <p className="text-sm text-gray-500 mt-1">Generate AI questions via Supermemory RAG + Claude</p>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between px-4 py-3 bg-red-950 border border-red-800 text-red-400 text-sm rounded-lg flex-shrink-0">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-400 ml-4">✕</button>
        </div>
      )}

      <div className="flex gap-4 flex-1 min-h-0">

        {/* Left: Configuration */}
        <div className="flex flex-col bg-gray-900 border border-gray-800 rounded-lg p-4 w-72 flex-shrink-0 gap-3 overflow-y-auto">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">Configuration</p>

          <div className="relative">
            <label className="block text-xs text-gray-500 mb-1">Syllabus *</label>
            <input
              type="text"
              value={sylSearch}
              onChange={(e) => {
                setSylSearch(e.target.value);
                setSylOpen(true);
                if (!e.target.value) setSelSyllabusId("");
              }}
              onFocus={() => setSylOpen(true)}
              onBlur={() => {
                setSylOpen(false);
                if (selSyllabusId) {
                  const found = syllabi.find((s) => s.id === Number(selSyllabusId));
                  if (found) setSylSearch(found.title || found.container_slug);
                } else {
                  setSylSearch("");
                }
              }}
              placeholder="Search syllabus..."
              autoComplete="off"
              className={`${inputCls} w-full`}
            />
            {sylOpen && filteredSyllabi.length > 0 && (
              <div className="absolute z-50 w-full mt-1 bg-gray-800 border border-gray-700 rounded-md shadow-lg max-h-48 overflow-y-auto">
                {filteredSyllabi.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setSelSyllabusId(String(s.id));
                      setSylSearch(s.title || s.container_slug);
                      setSylOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs hover:bg-gray-700 transition-colors ${
                      selSyllabusId === String(s.id) ? "text-blue-400 bg-gray-700/50" : "text-gray-200"
                    }`}
                  >
                    {s.title || s.container_slug}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="sel-unit" className="block text-xs text-gray-500 mb-1">Unit</label>
            <select id="sel-unit" value={selUnitId} onChange={(e) => setSelUnitId(e.target.value)} className={`${selectCls} w-full`} disabled={!selSyllabusId}>
              <option value="">Select unit</option>
              {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="sel-chapter" className="block text-xs text-gray-500 mb-1">Chapter *</label>
            <select id="sel-chapter" value={selChapterId} onChange={(e) => setSelChapterId(e.target.value)} className={`${selectCls} w-full`} disabled={!selUnitId}>
              <option value="">Select chapter</option>
              {chapters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-gray-500">Subtopics * ({selSubtopicIds.length}/{subtopics.length})</label>
              {subtopics.length > 0 && (
                <div className="flex gap-2">
                  <button type="button" onClick={() => setSelSubtopicIds(subtopics.map((s) => s.id))}
                    className="text-[10px] text-blue-400 hover:text-blue-300">All</button>
                  <button type="button" onClick={() => setSelSubtopicIds([])}
                    className="text-[10px] text-gray-500 hover:text-gray-400">None</button>
                </div>
              )}
            </div>
            {!selChapterId ? (
              <p className="text-xs text-gray-600 italic">Select a chapter first</p>
            ) : (
              <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                {subtopics.map((s) => (
                  <label key={s.id} className="flex items-start gap-2 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={selSubtopicIds.includes(s.id)}
                      onChange={(e) =>
                        setSelSubtopicIds((prev) =>
                          e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id)
                        )
                      }
                      className="mt-0.5 accent-blue-500 shrink-0"
                    />
                    <span className="text-xs text-gray-300 group-hover:text-gray-100 leading-tight">{s.name}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-gray-500">Question Types ({selQTypeIds.length}/{qTypes.length})</label>
              {qTypes.length > 0 && (
                <div className="flex gap-2">
                  <button type="button" onClick={() => setSelQTypeIds(qTypes.map((t) => t.id))}
                    className="text-[10px] text-blue-400 hover:text-blue-300">All</button>
                  <button type="button" onClick={() => setSelQTypeIds([])}
                    className="text-[10px] text-gray-500 hover:text-gray-400">None</button>
                </div>
              )}
            </div>
            {!selSyllabusId ? (
              <p className="text-xs text-gray-600 italic">Select a syllabus first</p>
            ) : (
              <div className="space-y-1">
                {qTypes.map((t) => (
                  <label key={t.id} className="flex items-center gap-2 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={selQTypeIds.includes(t.id)}
                      onChange={(e) =>
                        setSelQTypeIds((prev) =>
                          e.target.checked ? [...prev, t.id] : prev.filter((id) => id !== t.id)
                        )
                      }
                      className="accent-blue-500"
                    />
                    <span className="text-xs text-gray-300 group-hover:text-gray-100">{t.name}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-gray-500">Mark Values * ({selMarkIds.length}/{allowedMarks.length})</label>
              {allowedMarks.length > 0 && (
                <div className="flex gap-2">
                  <button type="button" onClick={() => setSelMarkIds(allowedMarks.map((m) => m.mark_id))}
                    className="text-[10px] text-blue-400 hover:text-blue-300">All</button>
                  <button type="button" onClick={() => setSelMarkIds([])}
                    className="text-[10px] text-gray-500 hover:text-gray-400">None</button>
                </div>
              )}
            </div>
            {!selSyllabusId ? (
              <p className="text-xs text-gray-600 italic">Select a syllabus first</p>
            ) : (
              <div className="space-y-1">
                {allowedMarks.map((m) => (
                  <label key={m.id} className="flex items-center gap-2 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={selMarkIds.includes(m.mark_id)}
                      onChange={(e) =>
                        setSelMarkIds((prev) =>
                          e.target.checked ? [...prev, m.mark_id] : prev.filter((id) => id !== m.mark_id)
                        )
                      }
                      className="accent-blue-500"
                    />
                    <span className="text-xs text-gray-300 group-hover:text-gray-100">{m.mark.value} marks</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-gray-500">Difficulty * ({selDiffIds.length}/{difficulties.length})</label>
              {difficulties.length > 0 && (
                <div className="flex gap-2">
                  <button type="button" onClick={() => setSelDiffIds(difficulties.map((d) => d.id))}
                    className="text-[10px] text-blue-400 hover:text-blue-300">All</button>
                  <button type="button" onClick={() => setSelDiffIds([])}
                    className="text-[10px] text-gray-500 hover:text-gray-400">None</button>
                </div>
              )}
            </div>
            <div className="space-y-1">
              {difficulties.map((d) => (
                <label key={d.id} className="flex items-center gap-2 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={selDiffIds.includes(d.id)}
                    onChange={(e) =>
                      setSelDiffIds((prev) =>
                        e.target.checked ? [...prev, d.id] : prev.filter((id) => id !== d.id)
                      )
                    }
                    className="accent-blue-500"
                  />
                  <span className="text-xs text-gray-300 group-hover:text-gray-100">{d.level}</span>
                </label>
              ))}
            </div>
            {selDiffIds.length > 1 && (
              <p className="text-[10px] text-gray-600 mt-1 leading-tight">
                Mixed: {(() => {
                  const n = selDiffIds.length;
                  const base = Math.floor(Number(count) / n);
                  const rem = Number(count) % n;
                  return difficulties
                    .filter((d) => selDiffIds.includes(d.id))
                    .map((d, i) => `${base + (i < rem ? 1 : 0)} ${d.level}`)
                    .join(", ");
                })()}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="sel-mode" className="block text-xs text-gray-500 mb-1">Mode *</label>
            <select id="sel-mode" value={selModeId} onChange={(e) => setSelModeId(e.target.value)} className={`${selectCls} w-full`}>
              <option value="">Select mode</option>
              {modes.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>

          {syllabusHasExamTracks && (
            <div>
              <label htmlFor="sel-exam-track" className="block text-xs text-gray-500 mb-1">Exam Track</label>
              <select id="sel-exam-track" value={selExamTrack} onChange={(e) => setSelExamTrack(e.target.value as "" | "BASIC" | "STANDARD")} className={`${selectCls} w-full`}>
                <option value="">Both (Basic &amp; Standard)</option>
                <option value="BASIC">Basic</option>
                <option value="STANDARD">Standard</option>
              </select>
            </div>
          )}

          {syllabusHasCbQuestions && (
            <div>
              <label htmlFor="sel-cb" className="block text-xs text-gray-500 mb-1">Competency-Based</label>
              <select id="sel-cb" value={selIsCompetencyBased ? "yes" : "no"} onChange={(e) => setSelIsCompetencyBased(e.target.value === "yes")} className={`${selectCls} w-full`}>
                <option value="no">No — regular questions</option>
                <option value="yes">Yes — competency-based</option>
              </select>
            </div>
          )}

          <div>
            <label htmlFor="inp-count" className="block text-xs text-gray-500 mb-1">Count (1–50) *</label>
            <input id="inp-count" type="number" min={1} max={50} value={count}
              onChange={(e) => setCount(e.target.value)}
              className={`${inputCls} w-full`} />
          </div>

          <button onClick={generate} disabled={generating || !canGenerate}
            className="mt-2 text-sm px-4 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-lg transition-colors font-medium">
            {generating ? "Generating..." : "Generate"}
          </button>
        </div>

        {/* Right: Results */}
        <div className="flex flex-col flex-1 min-w-0 bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
          {questions.length === 0 ? (
            <div className="flex flex-col items-center justify-center flex-1 text-gray-600">
              {generating ? (
                <div className="text-center">
                  <div className="text-2xl mb-2">⏳</div>
                  <p className="text-sm">Generating questions...</p>
                  <p className="text-xs text-gray-700 mt-1">Searching Supermemory + calling Claude</p>
                </div>
              ) : (
                <p className="text-sm">Configure the form and click Generate</p>
              )}
            </div>
          ) : (
            <>
              {/* Results header */}
              <div className="px-4 py-3 border-b border-gray-800 flex-shrink-0 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-200">
                    {questions.length} question{questions.length !== 1 ? "s" : ""} generated
                    {batchId && <span className="text-xs text-gray-600 font-mono ml-2">Batch #{batchId}</span>}
                  </p>
                  <p className="text-xs text-gray-600 mt-0.5">
                    {approvedCount} approved · {pendingCount} pending
                  </p>
                </div>
                {pendingCount > 0 && (
                  <button onClick={approveAll}
                    className="text-xs px-3 py-1.5 bg-green-700 hover:bg-green-600 text-white rounded-md transition-colors">
                    Approve All
                  </button>
                )}
              </div>

              {/* Questions list */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {questions.map((q, i) => (
                  <div key={q.id} className="flex gap-3">
                    <span className="flex-shrink-0 text-xs text-gray-600 font-mono w-4 pt-3 text-right">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <QuestionCard
                        q={q}
                        status={qStatus[q.id] ?? "pending"}
                        onApprove={() => approve(q.id)}
                        onReject={() => reject(q.id)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
