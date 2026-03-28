import { academicRepository } from "./academic.repository.js";

// ─── Academic year utilities ──────────────────────────────────────────────────

/** Returns the current Indian academic year string, e.g. "2026-27".
 *  The academic year starts in April, so Jan-Mar still belong to the previous year. */
function academicYear(): string {
  const now = new Date();
  const y   = now.getFullYear();
  const m   = now.getMonth() + 1; // 1-indexed
  return m >= 4
    ? `${y}-${String(y + 1).slice(2)}`
    : `${y - 1}-${String(y).slice(2)}`;
}

/** Recursively replace {year} in all string fields of an object/array. */
function deepSubYear<T>(obj: T): T {
  if (typeof obj === "string") return obj.replace(/\{year\}/g, academicYear()) as unknown as T;
  if (Array.isArray(obj))     return (obj as unknown[]).map(deepSubYear) as unknown as T;
  if (obj !== null && typeof obj === "object") {
    return Object.fromEntries(
      Object.entries(obj as Record<string, unknown>).map(([k, v]) => [k, deepSubYear(v)]),
    ) as T;
  }
  return obj;
}

// ─── Slug utilities ───────────────────────────────────────────────────────────

/** Lowercase, strip dots, strip all non-alphanumeric */
function toSlug(s: string): string {
  return s.toLowerCase().replace(/\./g, "").replace(/[^a-z0-9]/g, "");
}

/** "Financial Accounting" → "financialAccounting" */
function toCamelCase(s: string): string {
  const words = s.trim().replace(/[^a-zA-Z0-9\s]/g, "").split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  return words[0]!.toLowerCase() + words.slice(1).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join("");
}

/** "Accounting & Finance" → "af"  (first letter of each meaningful word) */
function toAbbrev(s: string): string {
  const skip = new Set(["and", "of", "the", "in", "at", "to", "for", "&"]);
  return s
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z]/g, ""))
    .filter((w) => w && !skip.has(w.toLowerCase()))
    .map((w) => w[0]!.toLowerCase())
    .join("");
}

// ─── Syllabus defaults generator ─────────────────────────────────────────────

/** Generates container_slug, title, meta_title, and meta_description from the
 *  syllabus identifiers.  All four values are derived from the same DB lookups
 *  so we compute them together to avoid duplicate queries. */
async function generateSyllabusDefaults(data: {
  institution_id:            number;
  country_id:                number;
  state_id?:                 number;
  board_id?:                 number;
  affiliated_university_id?: number;
  program_id?:               number;
  specialization_id?:        number;
  semester_id?:              number;
  grade_id?:                 number;
  competitive_exam_id?:      number;
  subject_id:                number;
  medium_id?:                number;
}): Promise<{ container_slug: string; title: string; meta_title: string; meta_description: string }> {
  const institution = await academicRepository.getInstitutionById(data.institution_id);
  if (!institution) throw new Error(`Institution ${data.institution_id} not found`);

  const subject = await academicRepository.getSubjectById(data.subject_id);
  if (!subject) throw new Error(`Subject ${data.subject_id} not found`);

  const medium       = data.medium_id ? await academicRepository.getLanguageById(data.medium_id) : null;
  const mediumSuffix = medium ? `-${toSlug(medium.code)}` : "";

  const subjectSlug = toCamelCase(subject.name);
  const instName    = institution.name.toLowerCase();

  if (instName === "school") {
    const board   = data.board_id ? await academicRepository.getBoardById(data.board_id)  : null;
    const country = await academicRepository.getCountryById(data.country_id);
    const grade   = data.grade_id ? await academicRepository.getGradeById(data.grade_id)  : null;
    if (!board)   throw new Error("board_id required for School syllabus");
    if (!country) throw new Error(`Country ${data.country_id} not found`);
    if (!grade)   throw new Error("grade_id required for School syllabus");

    const boardSlug   = toSlug(board.name);
    const countrySlug = toSlug(country.name);
    const gradeSlug   = toSlug(grade.name);
    const parts       = ["school", boardSlug, countrySlug];

    if (boardSlug === "state" && data.state_id) {
      const state = await academicRepository.getStateById(data.state_id);
      if (state) parts.push(toSlug(state.name));
    }
    parts.push(gradeSlug, subjectSlug);
    const container_slug = parts.join("-") + mediumSuffix;

    const title            = `${board.name} ${grade.name} ${subject.name} Questions & Study Material`;
    const meta_title       = `${board.name} ${grade.name} ${subject.name} Questions | Practice & Study Material | OpenSchools`;
    const meta_description = `Practice ${board.name} ${grade.name} ${subject.name} important questions by chapter and mark type. Access study material and prepare for board exams with OpenSchools.`;
    return { container_slug, title, meta_title, meta_description };

  } else if (instName === "ug" || instName === "pg") {
    const university     = data.affiliated_university_id
      ? await academicRepository.getAffiliatedUniversityById(data.affiliated_university_id) : null;
    const program        = data.program_id        ? await academicRepository.getProgramById(data.program_id)               : null;
    const specialization = data.specialization_id ? await academicRepository.getSpecializationById(data.specialization_id) : null;
    const semester       = data.semester_id       ? await academicRepository.getSemesterById(data.semester_id)             : null;

    if (!university) throw new Error("affiliated_university_id required for UG/PG syllabus");
    if (!program)    throw new Error("program_id required for UG/PG syllabus");
    if (!semester)   throw new Error("semester_id required for UG/PG syllabus");

    const parts = [instName, toSlug(university.name), toSlug(program.name)];
    if (specialization) parts.push(toAbbrev(specialization.name));
    parts.push(`sem${semester.number}`, subjectSlug);
    const container_slug = parts.join("-") + mediumSuffix;

    const specPart         = specialization ? ` (${specialization.name})` : "";
    const title            = `${university.name} ${program.name}${specPart} Semester ${semester.number} ${subject.name}`;
    const meta_title       = `${university.name} ${program.name} Sem ${semester.number} ${subject.name} Questions | Practice & Study Material | OpenSchools`;
    const meta_description = `Practice ${university.name} ${program.name} Semester ${semester.number} ${subject.name} important questions by chapter and mark type. OpenSchools.`;
    return { container_slug, title, meta_title, meta_description };

  } else {
    const exam = data.competitive_exam_id
      ? await academicRepository.getCompetitiveExamById(data.competitive_exam_id) : null;
    if (!exam) throw new Error("competitive_exam_id required for Competitive Exam syllabus");
    const container_slug   = ["compexam", toSlug(exam.name), subjectSlug].join("-") + mediumSuffix;
    const title            = `${exam.name} ${subject.name}`;
    const meta_title       = `${exam.name} ${subject.name} Questions | Practice & Study Material | OpenSchools`;
    const meta_description = `Practice ${exam.name} ${subject.name} important questions by topic and difficulty. Prepare for your exam with OpenSchools.`;
    return { container_slug, title, meta_title, meta_description };
  }
}

// ─── Service ─────────────────────────────────────────────────────────────────

export const academicService = {
  // ─── Subjects ──────────────────────────────────────────────────────────
  getAdminSubjects:  () => academicRepository.getSubjects(),
  getPublicSubjects: () => academicRepository.getActiveSubjects(),

  createSubject: async (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) throw new Error("Name required");
    return academicRepository.createSubject(trimmed);
  },

  updateSubject: (id: number, data: any) => academicRepository.updateSubject(id, data),

  bulkUploadSubjects: async (rows: Array<{ subject: string }>) => {
    const stats = { inserted: 0, skipped: 0, skippedRows: 0 };
    for (const row of rows) {
      const name = row.subject?.trim();
      if (!name) { stats.skippedRows++; continue; }
      const existing = await academicRepository.findSubjectByName(name);
      if (existing) { stats.skipped++; continue; }
      await academicRepository.createSubject(name);
      stats.inserted++;
    }
    return stats;
  },

  // ─── Difficulty Levels ─────────────────────────────────────────────────
  getDifficultyLevels: () => academicRepository.getDifficultyLevels(),

  createDifficulty: async (level: string) => {
    const trimmed = level.trim();
    if (!trimmed) throw new Error("Level required");
    return academicRepository.createDifficulty(trimmed);
  },

  updateDifficulty: (id: number, data: any) => academicRepository.updateDifficulty(id, data),

  // ─── Master Marks ──────────────────────────────────────────────────────
  getAdminMarks:  () => academicRepository.getMasterMarks(),
  getPublicMarks: () => academicRepository.getActiveMarks(),
  createMark:     (value: number) => academicRepository.createMark(value),
  updateMark:     (id: number, data: any) => academicRepository.updateMark(id, data),

  // ─── Syllabi ───────────────────────────────────────────────────────────
  getSyllabi: (filters: { institution_id?: number; country_id?: number; board_id?: number; grade_id?: number; is_active?: boolean }) => {
    const where: Record<string, unknown> = {};
    if (filters.institution_id !== undefined) where.institution_id = filters.institution_id;
    if (filters.country_id     !== undefined) where.country_id     = filters.country_id;
    if (filters.board_id       !== undefined) where.board_id       = filters.board_id;
    if (filters.grade_id       !== undefined) where.grade_id       = filters.grade_id;
    if (filters.is_active      !== undefined) where.is_active      = filters.is_active;
    return academicRepository.getSyllabi(where);
  },

  getSyllabusById: (id: number) => academicRepository.getSyllabusById(id),

  getPublicGrades: () => academicRepository.getActiveGrades(),

  // ─── Public school browsing ─────────────────────────────────────────────
  getPublicSchoolBoards: () => academicRepository.getPublicSchoolBoards(),

  getGradesForBoardSlug: (boardSlug: string) =>
    academicRepository.getGradesForBoardSlug(boardSlug),

  getSubjectsForBoardAndGradeSlug: (boardSlug: string, gradeSlug: string) =>
    academicRepository.getSubjectsForBoardAndGradeSlug(boardSlug, gradeSlug),

  getSyllabusForBoardGradeSubject: (boardSlug: string, gradeSlug: string, subjectSlug: string) =>
    academicRepository.getSyllabusForBoardGradeSubject(boardSlug, gradeSlug, subjectSlug),

  createSyllabus: async (data: any) => {
    const defaults = await generateSyllabusDefaults(data);
    return academicRepository.createSyllabus({
      ...data,
      container_slug:   defaults.container_slug,
      title:            data.title            || defaults.title,
      meta_title:       data.meta_title       || defaults.meta_title,
      meta_description: data.meta_description || defaults.meta_description,
    });
  },

  updateSyllabus: async (id: number, data: any) => {
    const result = await academicRepository.updateSyllabus(id, data);
    if (data.is_active !== undefined) await academicRepository.cascadeSyllabusActive(id, data.is_active);
    return result;
  },
  deleteSyllabus: (id: number) => academicRepository.deleteSyllabus(id),

  // ─── Syllabi bulk upload (names, not IDs) ──────────────────────────────────
  // Required columns:  institution, country, subject
  // Conditional:       board + grade (School) | university + program + semester (UG/PG) | competitive_exam (Competitive Exams)
  // Optional columns:  state, specialization, title, meta_title, meta_description, content
  bulkUploadSyllabi: async (rows: any[]) => {
    const stats = { inserted: 0, skipped: 0, skippedRows: 0, errors: [] as string[] };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!;
      const s   = (k: string) => String(row[k] ?? "").trim();
      const n   = (k: string) => { const v = s(k); return v ? Number(v) : null; };

      const institutionName = s("institution");
      const countryName     = s("country");
      const subjectName     = s("subject");

      if (!institutionName || !countryName || !subjectName) {
        stats.skippedRows++;
        stats.errors.push(`Row ${i + 2}: institution, country, and subject are required`);
        continue;
      }

      try {
        // ── Resolve required IDs ──
        const [institution, country, subject] = await Promise.all([
          academicRepository.findInstitutionByName(institutionName),
          academicRepository.findCountryByName(countryName),
          academicRepository.findSubjectByName(subjectName),
        ]);
        if (!institution) throw new Error(`Institution "${institutionName}" not found`);
        if (!country)     throw new Error(`Country "${countryName}" not found`);
        if (!subject)     throw new Error(`Subject "${subjectName}" not found`);

        const data: any = {
          institution_id: institution.id,
          country_id:     country.id,
          subject_id:     subject.id,
          title:          s("title")            || null,
          meta_title:     s("meta_title")       || null,
          meta_description: s("meta_description") || null,
          content:        s("content")          || null,
        };

        // ── Resolve optional IDs by name ──
        const boardName     = s("board");
        const gradeName     = s("grade");
        const stateName     = s("state");
        const univName      = s("affiliated_university");
        const programName   = s("program");
        const specName      = s("specialization");
        const semNumber     = n("semester");
        const examName      = s("competitive_exam");
        const mediumName    = s("medium");

        if (boardName) {
          const board = await academicRepository.findBoardByName(boardName);
          if (!board) throw new Error(`Board "${boardName}" not found`);
          data.board_id = board.id;
        }
        if (gradeName) {
          const grade = await academicRepository.findGradeByName(gradeName);
          if (!grade) throw new Error(`Grade "${gradeName}" not found`);
          data.grade_id = grade.id;
        }
        if (stateName) {
          const state = await academicRepository.findStateByName(stateName);
          if (!state) throw new Error(`State "${stateName}" not found`);
          data.state_id = state.id;
        }
        if (univName) {
          const univ = await academicRepository.findUniversityByName(univName);
          if (!univ) throw new Error(`University "${univName}" not found`);
          data.affiliated_university_id = univ.id;
        }
        if (programName) {
          const prog = await academicRepository.findProgramByName(programName);
          if (!prog) throw new Error(`Program "${programName}" not found`);
          data.program_id = prog.id;
        }
        if (specName) {
          const spec = await academicRepository.findSpecializationByName(specName);
          if (!spec) throw new Error(`Specialization "${specName}" not found`);
          data.specialization_id = spec.id;
        }
        if (semNumber !== null) {
          const sem = await academicRepository.findSemesterByNumber(semNumber);
          if (!sem) throw new Error(`Semester ${semNumber} not found`);
          data.semester_id = sem.id;
        }
        if (examName) {
          const exam = await academicRepository.findCompetitiveExamByName(examName);
          if (!exam) throw new Error(`Competitive exam "${examName}" not found`);
          data.competitive_exam_id = exam.id;
        }
        if (mediumName) {
          const lang = await academicRepository.findLanguageByName(mediumName);
          if (!lang) throw new Error(`Language/medium "${mediumName}" not found`);
          data.medium_id = lang.id;
        }

        const defaults = await generateSyllabusDefaults(data);
        const existing = await academicRepository.findSyllabusBySlug(defaults.container_slug);
        if (existing) { stats.skipped++; continue; }
        await academicRepository.createSyllabus({
          ...data,
          container_slug:   defaults.container_slug,
          title:            data.title            || defaults.title,
          meta_title:       data.meta_title       || defaults.meta_title,
          meta_description: data.meta_description || defaults.meta_description,
        });
        stats.inserted++;
      } catch (e: any) {
        stats.skippedRows++;
        stats.errors.push(`Row ${i + 2}: ${e?.message ?? "error"}`);
      }
    }
    return stats;
  },

  // ─── Allowed Marks ─────────────────────────────────────────────────────
  getAllowedMarks: (syllabus_id?: number) => academicRepository.getAllowedMarks(syllabus_id),

  createAllowedMark: async (syllabus_id: number, mark_id: number) => {
    const existing = await academicRepository.findAllowedMark(syllabus_id, mark_id);
    if (existing) throw new Error("This mark is already allowed for this syllabus");
    return academicRepository.createAllowedMark(syllabus_id, mark_id);
  },

  updateAllowedMark: (id: number, data: any) => academicRepository.updateAllowedMark(id, data),

  bulkUploadAllowedMarks: async (rows: Array<{ syllabus_id: number; mark_id: number }>) => {
    const stats = { inserted: 0, skipped: 0, skippedRows: 0 };
    for (const row of rows) {
      if (!row.syllabus_id || !row.mark_id) { stats.skippedRows++; continue; }
      const existing = await academicRepository.findAllowedMark(row.syllabus_id, row.mark_id);
      if (existing) { stats.skipped++; continue; }
      await academicRepository.createAllowedMark(row.syllabus_id, row.mark_id);
      stats.inserted++;
    }
    return stats;
  },

  // ─── Units ─────────────────────────────────────────────────────────────
  getUnits:   (syllabus_id?: number) => academicRepository.getUnits(syllabus_id),
  createUnit: (syllabus_id: number, name: string) => academicRepository.createUnit(syllabus_id, name.trim()),
  updateUnit: async (id: number, data: any) => {
    const result = await academicRepository.updateUnit(id, data);
    if (data.is_active !== undefined) await academicRepository.cascadeUnitActive(id, data.is_active);
    return result;
  },
  deleteUnit:     (id: number)          => academicRepository.deleteUnit(id),
  deleteAllUnits: (syllabus_id: number) => academicRepository.deleteAllUnits(syllabus_id),

  // ─── Chapters ──────────────────────────────────────────────────────────
  getChapters:   (unit_id?: number) => academicRepository.getChapters(unit_id),
  createChapter: (unit_id: number, name: string) => academicRepository.createChapter(unit_id, name.trim()),
  updateChapter: async (id: number, data: any) => {
    const result = await academicRepository.updateChapter(id, data);
    if (data.is_active !== undefined) await academicRepository.cascadeChapterActive(id, data.is_active);
    return result;
  },

  // ─── Subtopics ─────────────────────────────────────────────────────────
  getSubtopics:   (chapter_id?: number) => academicRepository.getSubtopics(chapter_id),
  createSubtopic: (chapter_id: number, name: string) => academicRepository.createSubtopic(chapter_id, name.trim()),
  updateSubtopic: (id: number, data: any) => academicRepository.updateSubtopic(id, data),

  // ─── Content Counts ────────────────────────────────────────────────────
  getContentCounts: (syllabus_id: number) => academicRepository.getContentCounts(syllabus_id),

  // ─── Syllabus Prompts ──────────────────────────────────────────────────
  getSyllabusPrompts:   (syllabus_id?: number) => academicRepository.getSyllabusPrompts(syllabus_id),
  createSyllabusPrompt: (syllabus_id: number, prompt_rules: string) =>
    academicRepository.createSyllabusPrompt(syllabus_id, prompt_rules),
  updateSyllabusPrompt: (id: number, data: any) => academicRepository.updateSyllabusPrompt(id, data),

  // ─── Syllabus Config ───────────────────────────────────────────────────
  getSyllabusConfig:   (syllabus_id?: number) => academicRepository.getSyllabusConfig(syllabus_id),
  createSyllabusConfig: (syllabus_id: number, key: string, value: string) =>
    academicRepository.createSyllabusConfig(syllabus_id, key.trim(), value.trim()),
  updateSyllabusConfig: (id: number, data: any) => academicRepository.updateSyllabusConfig(id, data),
  deleteSyllabusConfig: (id: number) => academicRepository.deleteSyllabusConfig(id),

  // ─── SEO landing pages ─────────────────────────────────────────────────
  getSeoSyllabusList:       () => academicRepository.getSeoSyllabusList(),
  getSyllabusLandingBySlug: (slug: string) => academicRepository.getSyllabusLandingBySlug(slug),

  // ─── Yearly papers ─────────────────────────────────────────────────────
  getYearlyPapers: (syllabus_id: number) => academicRepository.getYearlyPapers(syllabus_id),

  createYearlyPaper: (syllabus_id: number, data: any) =>
    academicRepository.createYearlyPaper({
      syllabus_id,
      year:               Number(data.year),
      label:              String(data.label ?? "").trim(),
      question_paper_url: data.question_paper_url ? String(data.question_paper_url).trim() : null,
      answer_key_url:     data.answer_key_url     ? String(data.answer_key_url).trim()     : null,
      sort_order:         Number(data.sort_order ?? 0),
    }),

  updateYearlyPaper: (id: number, data: any) => academicRepository.updateYearlyPaper(id, data),
  deleteYearlyPaper: (id: number)             => academicRepository.deleteYearlyPaper(id),

  // ─── FAQs ──────────────────────────────────────────────────────────────
  getFaqs: (syllabus_id: number) => academicRepository.getFaqs(syllabus_id),

  createFaq: (syllabus_id: number, data: any) =>
    academicRepository.createFaq({
      syllabus_id,
      question:   String(data.question ?? "").trim(),
      answer:     String(data.answer   ?? "").trim(),
      sort_order: Number(data.sort_order ?? 0),
    }),

  updateFaq: (id: number, data: any) => academicRepository.updateFaq(id, data),
  deleteFaq: (id: number)             => academicRepository.deleteFaq(id),

  // ─── Sub-pages ──────────────────────────────────────────────────────────
  getSubPages:    (syllabus_id: number) => academicRepository.getSubPages(syllabus_id),

  getSubPageBySlug: (syllabus_id: number, slug: string) =>
    academicRepository.getSubPageBySlug(syllabus_id, slug),

  getSubPagePublic: async (boardSlug: string, gradeSlug: string, subjectSlug: string, pageSlug: string) =>
    deepSubYear(await academicRepository.getSubPagePublic(boardSlug, gradeSlug, subjectSlug, pageSlug)),

  listSubPageSlugs: (boardSlug: string, gradeSlug: string, subjectSlug: string) =>
    academicRepository.listSubPageSlugs(boardSlug, gradeSlug, subjectSlug),

  getAllSubPageSlugsForSitemap: () => academicRepository.getAllSubPageSlugsForSitemap(),

  createSubPage: (syllabus_id: number, data: any) =>
    academicRepository.createSubPage({
      syllabus_id,
      slug:             String(data.slug             ?? "").trim().toLowerCase(),
      page_type:        String(data.page_type        ?? "generic").trim(),
      title:            String(data.title            ?? "").trim(),
      meta_title:       String(data.meta_title       ?? "").trim(),
      meta_description: String(data.meta_description ?? "").trim(),
      content:          String(data.content          ?? ""),
      sort_order:       Number(data.sort_order ?? 0),
      ...(data.parent_sub_page_id != null && data.parent_sub_page_id !== ""
        ? { parent_sub_page_id: Number(data.parent_sub_page_id) }
        : {}),
    }),

  updateSubPage: (id: number, data: any) => academicRepository.updateSubPage(id, data),
  deleteSubPage: (id: number)             => academicRepository.deleteSubPage(id),

  // ─── Sub-page FAQs ──────────────────────────────────────────────────────
  getSubPageFaqs: (sub_page_id: number) => academicRepository.getSubPageFaqs(sub_page_id),

  createSubPageFaq: (sub_page_id: number, data: any) =>
    academicRepository.createSubPageFaq({
      sub_page_id,
      question:   String(data.question ?? "").trim(),
      answer:     String(data.answer   ?? "").trim(),
      sort_order: Number(data.sort_order ?? 0),
    }),

  updateSubPageFaq: (id: number, data: any) => academicRepository.updateSubPageFaq(id, data),
  deleteSubPageFaq: (id: number)             => academicRepository.deleteSubPageFaq(id),

  // ─── Questions ──────────────────────────────────────────────────────────
  getQuestions: (sub_page_id: number) => academicRepository.getQuestions(sub_page_id),

  getQuestionPublic: async (
    boardSlug: string, gradeSlug: string, subjectSlug: string,
    pageSlug: string, questionSlug: string,
  ) => deepSubYear(await academicRepository.getQuestionPublic(boardSlug, gradeSlug, subjectSlug, pageSlug, questionSlug)),

  getAllQuestionSlugsForSitemap: () => academicRepository.getAllQuestionSlugsForSitemap(),

  createQuestion: (sub_page_id: number, data: any) => {
    const qNum = Number(data.question_number);
    return academicRepository.createQuestion({
      sub_page_id,
      question_number:  qNum,
      slug:             data.slug?.trim() || `q-${qNum}`,
      question_text:    String(data.question_text    ?? "").trim(),
      answer_text:      String(data.answer_text      ?? ""),
      meta_title:       String(data.meta_title       ?? "").trim(),
      meta_description: String(data.meta_description ?? "").trim(),
      sort_order:       Number(data.sort_order ?? qNum),
    });
  },

  updateQuestion: (id: number, data: any) => academicRepository.updateQuestion(id, data),
  deleteQuestion: (id: number)             => academicRepository.deleteQuestion(id),

  // ─── Books ──────────────────────────────────────────────────────────────
  getBooks:    (syllabus_id: number) => academicRepository.getBooks(syllabus_id),
  getBookBySlug: async (boardSlug: string, gradeSlug: string, subjectSlug: string, bookSlug: string) =>
    deepSubYear(await academicRepository.getBookBySlug(boardSlug, gradeSlug, subjectSlug, bookSlug)),
  getBooksForSyllabus: async (b: string, g: string, s: string) =>
    deepSubYear(await academicRepository.getBooksForSyllabus(b, g, s)),
  getAllBookSlugsForSitemap: () => academicRepository.getAllBookSlugsForSitemap(),
  createBook: (syllabus_id: number, data: any) =>
    academicRepository.createBook({
      syllabus_id,
      name:             String(data.name    ?? "").trim(),
      author:           String(data.author  ?? "").trim(),
      edition:          String(data.edition ?? "").trim(),
      slug:             String(data.slug    ?? "").trim().toLowerCase(),
      meta_title:       String(data.meta_title       ?? "").trim(),
      meta_description: String(data.meta_description ?? "").trim(),
      content:          String(data.content ?? ""),
      sort_order:       Number(data.sort_order ?? 0),
    }),
  updateBook: (id: number, data: any) => academicRepository.updateBook(id, data),
  deleteBook: (id: number)             => academicRepository.deleteBook(id),

  // ─── Book Chapters ──────────────────────────────────────────────────────
  getBookChapters: (book_id: number) => academicRepository.getBookChapters(book_id),
  getChapterBySlug: async (b: string, g: string, s: string, book: string, ch: string) =>
    deepSubYear(await academicRepository.getChapterBySlug(b, g, s, book, ch)),
  getAllChapterSlugsForSitemap: () => academicRepository.getAllChapterSlugsForSitemap(),
  createBookChapter: (book_id: number, data: any) => {
    const num = Number(data.chapter_number);
    return academicRepository.createBookChapter({
      book_id,
      chapter_number:   num,
      name:             String(data.name ?? "").trim(),
      slug:             data.slug?.trim().toLowerCase() || `ch-${num}`,
      meta_title:       String(data.meta_title       ?? "").trim(),
      meta_description: String(data.meta_description ?? "").trim(),
      content:          String(data.content ?? ""),
      sort_order:       Number(data.sort_order ?? num),
    });
  },
  updateBookChapter: (id: number, data: any) => academicRepository.updateBookChapter(id, data),
  deleteBookChapter: (id: number)             => academicRepository.deleteBookChapter(id),

  // ─── Book Questions ─────────────────────────────────────────────────────
  getBookQuestions: (chapter_id: number) => academicRepository.getBookQuestions(chapter_id),
  getBookQuestionBySlug: async (b: string, g: string, s: string, book: string, ch: string, q: string) =>
    deepSubYear(await academicRepository.getBookQuestionBySlug(b, g, s, book, ch, q)),
  getAllBookQuestionSlugsForSitemap: () => academicRepository.getAllBookQuestionSlugsForSitemap(),
  createBookQuestion: (chapter_id: number, data: any) => {
    const qNum = Number(data.question_number);
    return academicRepository.createBookQuestion({
      chapter_id,
      question_number:  qNum,
      slug:             data.slug?.trim() || `q-${qNum}`,
      question_text:    String(data.question_text    ?? "").trim(),
      answer_text:      String(data.answer_text      ?? ""),
      meta_title:       String(data.meta_title       ?? "").trim(),
      meta_description: String(data.meta_description ?? "").trim(),
      sort_order:       Number(data.sort_order ?? qNum),
    });
  },
  updateBookQuestion: (id: number, data: any) => academicRepository.updateBookQuestion(id, data),
  deleteBookQuestion: (id: number)             => academicRepository.deleteBookQuestion(id),

  // ─── Bulk: Units + Chapters + Subtopics ────────────────────────────────
  bulkUploadContent: async (
    rows: Array<{ syllabus_id: number; unit: string; chapter: string; subtopic: string }>
  ) => {
    const stats = {
      units:     { inserted: 0, skipped: 0 },
      chapters:  { inserted: 0, skipped: 0 },
      subtopics: { inserted: 0, skipped: 0 },
      skippedRows: 0,
    };

    for (const row of rows) {
      if (!row.syllabus_id || !row.unit?.trim()) { stats.skippedRows++; continue; }

      const unitName = row.unit.trim();
      let unit = await academicRepository.findUnitByName(row.syllabus_id, unitName);
      if (unit)  stats.units.skipped++;
      else { unit = await academicRepository.createUnit(row.syllabus_id, unitName); stats.units.inserted++; }

      const chapterName = row.chapter?.trim();
      if (!chapterName) continue;
      let chapter = await academicRepository.findChapterByName(unit.id, chapterName);
      if (chapter)  stats.chapters.skipped++;
      else { chapter = await academicRepository.createChapter(unit.id, chapterName); stats.chapters.inserted++; }

      const subtopicName = row.subtopic?.trim();
      if (!subtopicName) continue;
      const subtopic = await academicRepository.findSubtopicByName(chapter.id, subtopicName);
      if (subtopic)  stats.subtopics.skipped++;
      else { await academicRepository.createSubtopic(chapter.id, subtopicName); stats.subtopics.inserted++; }
    }

    return stats;
  },
};
