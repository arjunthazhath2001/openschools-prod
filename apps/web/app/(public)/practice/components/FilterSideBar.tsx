"use client";

import { useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

type Option   = { id: number; name?: string; level?: string; value?: number };
type Syllabus = { id: number; title: string; board_id: number | null; affiliated_university_id: number | null; competitive_exam_id: number | null };

export type Filters = {
  syllabusId:   number | null;
  unitId:       number | null;
  chapterId:    number | null;
  markId:       number | null;
  typeId:       number | null;
  difficultyId: number | null;
};

type InstitutionType = "school" | "college" | "competitive" | "";

type Props = { filters: Filters; onChange: (f: Filters) => void };

export default function FilterSidebar({ filters, onChange }: Props) {
  const [instType, setInstType]         = useState<InstitutionType>("");
  const [allSyllabi, setAllSyllabi]     = useState<Syllabus[]>([]);
  const [units, setUnits]               = useState<Option[]>([]);
  const [chapters, setChapters]         = useState<Option[]>([]);
  const [marks, setMarks]               = useState<Option[]>([]);
  const [types, setTypes]               = useState<Option[]>([]);
  const [difficulties, setDifficulties] = useState<Option[]>([]);

  useEffect(() => {
    Promise.all([
      fetch(`${API}/academic/syllabi`).then((r) => r.json()),
      fetch(`${API}/academic/master-marks/public`).then((r) => r.json()),
      fetch(`${API}/academic/difficulty-levels`).then((r) => r.json()),
    ]).then(([s, m, d]) => { setAllSyllabi(s); setMarks(m); setDifficulties(d); });
  }, []);

  useEffect(() => {
    if (!filters.syllabusId) { setUnits([]); setTypes([]); return; }
    Promise.all([
      fetch(`${API}/academic/units?syllabus_id=${filters.syllabusId}`).then((r) => r.json()),
      fetch(`${API}/questions/types?syllabus_id=${filters.syllabusId}`).then((r) => r.json()),
    ]).then(([u, t]) => { setUnits(u); setTypes(t); });
  }, [filters.syllabusId]);

  useEffect(() => {
    if (!filters.unitId) { setChapters([]); return; }
    fetch(`${API}/academic/chapters?unit_id=${filters.unitId}`)
      .then((r) => r.json()).then(setChapters);
  }, [filters.unitId]);

  const syllabi = allSyllabi.filter((s) => {
    if (instType === "school")      return s.board_id !== null;
    if (instType === "college")     return s.affiliated_university_id !== null;
    if (instType === "competitive") return s.competitive_exam_id !== null;
    return true;
  });

  function set(key: keyof Filters, value: number | null) {
    const next = { ...filters, [key]: value };
    if (key === "syllabusId") { next.unitId = null; next.chapterId = null; next.typeId = null; }
    if (key === "unitId")     { next.chapterId = null; }
    onChange(next);
  }

  const sectionLabel = "text-xs font-semibold text-base-content/40 uppercase tracking-widest px-4 pt-5 pb-2";
  const fieldLabel   = "text-xs font-medium text-base-content/60 uppercase tracking-wider mb-1 block";
  const sel          = "select select-bordered select-xs w-full bg-base-100 border-base-300 focus:outline-none";

  return (
    <div className="flex flex-col pb-6">

      {/* ── CURRICULUM ── */}
      <p className={sectionLabel}>Curriculum</p>
      <div className="flex flex-col gap-3 px-4">
        <div>
          <span className={fieldLabel}>Board / Type</span>
          <select className={sel} value={instType} onChange={(e) => { setInstType(e.target.value as InstitutionType); set("syllabusId", null); }}>
            <option value="">All</option>
            <option value="school">School Board</option>
            <option value="college">College</option>
            <option value="competitive">Competitive Exam</option>
          </select>
        </div>
        <div>
          <span className={fieldLabel}>Syllabus</span>
          <select className={sel} value={filters.syllabusId ?? ""} onChange={(e) => set("syllabusId", e.target.value ? Number(e.target.value) : null)}>
            <option value="">All</option>
            {syllabi.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        </div>
      </div>

      {/* ── TOPIC ── */}
      <p className={sectionLabel}>Topic</p>
      <div className="flex flex-col gap-3 px-4">
        <div>
          <span className={fieldLabel}>Unit</span>
          <select className={sel} value={filters.unitId ?? ""} disabled={!filters.syllabusId} onChange={(e) => set("unitId", e.target.value ? Number(e.target.value) : null)}>
            <option value="">All</option>
            {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
        <div>
          <span className={fieldLabel}>Chapter</span>
          <select className={sel} value={filters.chapterId ?? ""} disabled={!filters.unitId} onChange={(e) => set("chapterId", e.target.value ? Number(e.target.value) : null)}>
            <option value="">All</option>
            {chapters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      {/* ── QUESTION ── */}
      <p className={sectionLabel}>Question</p>
      <div className="px-4 grid grid-cols-2 gap-x-3 gap-y-3">
        <div>
          <span className={fieldLabel}>Marks</span>
          <select className={sel} value={filters.markId ?? ""} onChange={(e) => set("markId", e.target.value ? Number(e.target.value) : null)}>
            <option value="">All</option>
            {marks.map((m) => <option key={m.id} value={m.id}>{m.value}M</option>)}
          </select>
        </div>
        <div>
          <span className={fieldLabel}>Type</span>
          <select className={sel} value={filters.typeId ?? ""} disabled={!filters.syllabusId} onChange={(e) => set("typeId", e.target.value ? Number(e.target.value) : null)}>
            <option value="">All</option>
            {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div className="col-span-2">
          <span className={fieldLabel}>Difficulty</span>
          <select className={sel} value={filters.difficultyId ?? ""} onChange={(e) => set("difficultyId", e.target.value ? Number(e.target.value) : null)}>
            <option value="">All</option>
            {difficulties.map((d) => <option key={d.id} value={d.id} className="capitalize">{d.level}</option>)}
          </select>
        </div>
      </div>

    </div>
  );
}
