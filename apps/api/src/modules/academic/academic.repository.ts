import { prisma } from "@repo/database";

export const academicRepository = {
  // ─── Subjects ────────────────────────────────────────────────────────────
  getSubjects:       () => prisma.subject.findMany({ orderBy: { name: "asc" } }),
  getActiveSubjects: () => prisma.subject.findMany({ where: { is_active: true }, orderBy: { name: "asc" } }),
  createSubject:     (name: string) => prisma.subject.create({ data: { name } }),
  updateSubject:     (id: number, data: any) => prisma.subject.update({ where: { id }, data }),
  findSubjectByName: (name: string) => prisma.subject.findFirst({ where: { name } }),

  // ─── Difficulty Levels ───────────────────────────────────────────────────
  getDifficultyLevels: () => prisma.difficultyLevel.findMany({ orderBy: { id: "asc" } }),
  createDifficulty:    (level: string) => prisma.difficultyLevel.create({ data: { level } }),
  updateDifficulty:    (id: number, data: any) => prisma.difficultyLevel.update({ where: { id }, data }),

  // ─── Master Marks ────────────────────────────────────────────────────────
  getMasterMarks:    () => prisma.masterMark.findMany({ orderBy: { value: "asc" } }),
  getActiveMarks:    () => prisma.masterMark.findMany({ where: { is_active: true }, orderBy: { value: "asc" } }),
  createMark:        (value: number) => prisma.masterMark.create({ data: { value } }),
  updateMark:        (id: number, data: any) => prisma.masterMark.update({ where: { id }, data }),

  // ─── Grades (public) ─────────────────────────────────────────────────────
  getActiveGrades: () =>
    prisma.grade.findMany({
      where: { is_active: true },
      select: { id: true, name: true },
      orderBy: { id: "asc" },
    }),

  // ─── Slug lookup helpers ─────────────────────────────────────────────────
  getInstitutionById:          (id: number) => prisma.institution.findUnique({ where: { id } }),
  getBoardById:                (id: number) => prisma.board.findUnique({ where: { id } }),
  getCountryById:              (id: number) => prisma.country.findUnique({ where: { id } }),
  getStateById:                (id: number) => prisma.state.findUnique({ where: { id } }),
  getGradeById:                (id: number) => prisma.grade.findUnique({ where: { id } }),
  getAffiliatedUniversityById: (id: number) => prisma.affiliatedUniversity.findUnique({ where: { id } }),
  getProgramById:              (id: number) => prisma.program.findUnique({ where: { id } }),
  getSpecializationById:       (id: number) => prisma.specialization.findUnique({ where: { id } }),
  getSemesterById:             (id: number) => prisma.semester.findUnique({ where: { id } }),
  getCompetitiveExamById:      (id: number) => prisma.competitiveExam.findUnique({ where: { id } }),
  getSubjectById:              (id: number) => prisma.subject.findUnique({ where: { id } }),

  // ─── Syllabi ─────────────────────────────────────────────────────────────
  getSyllabi: (where: Record<string, unknown>) =>
    prisma.syllabus.findMany({
      where,
      orderBy: { id: "asc" },
      include: {
        institution:           { select: { name: true } },
        country:               { select: { name: true } },
        subject:               { select: { name: true } },
        board:                 { select: { name: true } },
        grade:                 { select: { name: true } },
        affiliated_university: { select: { name: true } },
        program:               { select: { name: true } },
        semester:              { select: { number: true } },
        competitive_exam:      { select: { name: true } },
      },
    }),

  getSyllabusById: (id: number) =>
    prisma.syllabus.findUnique({
      where: { id },
      include: {
        institution:           { select: { name: true } },
        country:               { select: { name: true } },
        state:                 { select: { name: true } },
        board:                 { select: { name: true } },
        affiliated_university: { select: { name: true } },
        program:               { select: { name: true } },
        specialization:        { select: { name: true } },
        semester:              { select: { number: true } },
        grade:                 { select: { name: true } },
        competitive_exam:      { select: { name: true } },
        subject:               { select: { name: true } },
      },
    }),

  createSyllabus:     (data: any) => prisma.syllabus.create({ data }),
  updateSyllabus:     (id: number, data: any) => prisma.syllabus.update({ where: { id }, data }),
  findSyllabusBySlug: (slug: string) => prisma.syllabus.findUnique({ where: { container_slug: slug } }),

  // ─── Syllabus Allowed Marks ──────────────────────────────────────────────
  getAllowedMarks: (syllabus_id?: number) =>
    prisma.syllabusAllowedMark.findMany({
      where: syllabus_id !== undefined ? { syllabus_id } : undefined,
      include: { mark: { select: { value: true } } },
      orderBy: { id: "asc" },
    }),

  createAllowedMark: (syllabus_id: number, mark_id: number) =>
    prisma.syllabusAllowedMark.create({
      data: { syllabus_id, mark_id },
      include: { mark: { select: { value: true } } },
    }),

  updateAllowedMark: (id: number, data: any) =>
    prisma.syllabusAllowedMark.update({ where: { id }, data }),

  findAllowedMark: (syllabus_id: number, mark_id: number) =>
    prisma.syllabusAllowedMark.findFirst({ where: { syllabus_id, mark_id } }),

  // ─── Units ───────────────────────────────────────────────────────────────
  getUnits: (syllabus_id?: number) =>
    prisma.unit.findMany({
      where: syllabus_id !== undefined ? { syllabus_id } : undefined,
      orderBy: { id: "asc" },
    }),
  createUnit:      (syllabus_id: number, name: string) => prisma.unit.create({ data: { syllabus_id, name } }),
  updateUnit:      (id: number, data: any) => prisma.unit.update({ where: { id }, data }),
  findUnitByName:  (syllabus_id: number, name: string) => prisma.unit.findFirst({ where: { syllabus_id, name } }),

  // ─── Chapters ────────────────────────────────────────────────────────────
  getChapters: (unit_id?: number) =>
    prisma.chapter.findMany({
      where: unit_id !== undefined ? { unit_id } : undefined,
      orderBy: { id: "asc" },
    }),
  createChapter:     (unit_id: number, name: string) => prisma.chapter.create({ data: { unit_id, name } }),
  updateChapter:     (id: number, data: any) => prisma.chapter.update({ where: { id }, data }),
  findChapterByName: (unit_id: number, name: string) => prisma.chapter.findFirst({ where: { unit_id, name } }),

  // ─── Subtopics ───────────────────────────────────────────────────────────
  getSubtopics: (chapter_id?: number) =>
    prisma.subtopic.findMany({
      where: chapter_id !== undefined ? { chapter_id } : undefined,
      orderBy: { id: "asc" },
    }),
  createSubtopic:     (chapter_id: number, name: string) => prisma.subtopic.create({ data: { chapter_id, name } }),
  updateSubtopic:     (id: number, data: any) => prisma.subtopic.update({ where: { id }, data }),
  findSubtopicByName: (chapter_id: number, name: string) => prisma.subtopic.findFirst({ where: { chapter_id, name } }),

  // ─── Cascade activation ──────────────────────────────────────────────────
  cascadeSyllabusActive: async (syllabus_id: number, is_active: boolean) => {
    const units = await prisma.unit.findMany({ where: { syllabus_id }, select: { id: true } });
    const unitIds = units.map((u) => u.id);
    await prisma.unit.updateMany({ where: { syllabus_id }, data: { is_active } });
    if (unitIds.length === 0) return;
    const chapters = await prisma.chapter.findMany({ where: { unit_id: { in: unitIds } }, select: { id: true } });
    const chapterIds = chapters.map((c) => c.id);
    await prisma.chapter.updateMany({ where: { unit_id: { in: unitIds } }, data: { is_active } });
    if (chapterIds.length === 0) return;
    await prisma.subtopic.updateMany({ where: { chapter_id: { in: chapterIds } }, data: { is_active } });
  },

  cascadeUnitActive: async (unit_id: number, is_active: boolean) => {
    const chapters = await prisma.chapter.findMany({ where: { unit_id }, select: { id: true } });
    const chapterIds = chapters.map((c) => c.id);
    await prisma.chapter.updateMany({ where: { unit_id }, data: { is_active } });
    if (chapterIds.length === 0) return;
    await prisma.subtopic.updateMany({ where: { chapter_id: { in: chapterIds } }, data: { is_active } });
  },

  cascadeChapterActive: async (chapter_id: number, is_active: boolean) => {
    await prisma.subtopic.updateMany({ where: { chapter_id }, data: { is_active } });
  },

  // ─── Syllabus Prompts ────────────────────────────────────────────────────
  getSyllabusPrompts: (syllabus_id?: number) =>
    prisma.syllabusPrompt.findMany({
      where: syllabus_id !== undefined ? { syllabus_id } : undefined,
      orderBy: { id: "asc" },
    }),
  createSyllabusPrompt: (syllabus_id: number, prompt_rules: string) =>
    prisma.syllabusPrompt.create({ data: { syllabus_id, prompt_rules } }),
  updateSyllabusPrompt: (id: number, data: any) =>
    prisma.syllabusPrompt.update({ where: { id }, data }),

  // ─── Syllabus Config ─────────────────────────────────────────────────────
  getSyllabusConfig: (syllabus_id?: number) =>
    prisma.syllabusConfig.findMany({
      where: syllabus_id !== undefined ? { syllabus_id } : undefined,
      orderBy: { id: "asc" },
    }),
  createSyllabusConfig: (syllabus_id: number, key: string, value: string) =>
    prisma.syllabusConfig.create({ data: { syllabus_id, key, value } }),
  updateSyllabusConfig: (id: number, data: any) =>
    prisma.syllabusConfig.update({ where: { id }, data }),
  deleteSyllabusConfig: (id: number) =>
    prisma.syllabusConfig.delete({ where: { id } }),
};
