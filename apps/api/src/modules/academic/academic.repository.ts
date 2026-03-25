import { prisma } from "@repo/database";

const toSlug = (name: string) =>
  name.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");

export const academicRepository = {
  // ─── Subjects ────────────────────────────────────────────────────────────
  getSubjects:       () => prisma.subject.findMany({ orderBy: { name: "asc" } }),
  getActiveSubjects: () => prisma.subject.findMany({ where: { is_active: true }, orderBy: { name: "asc" } }),
  createSubject:     (name: string) => prisma.subject.create({ data: { name, slug: toSlug(name) } }),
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

  // ─── Public school browsing ───────────────────────────────────────────────
  getPublicSchoolBoards: () =>
    prisma.board.findMany({
      where: { is_active: true },
      select: { id: true, slug: true, name: true },
      orderBy: { name: "asc" },
    }),

  getGradesForBoardSlug: (boardSlug: string) =>
    prisma.grade.findMany({
      where: {
        is_active: true,
        syllabi: { some: { board: { slug: boardSlug }, is_active: true } },
      },
      select: { slug: true, name: true },
      orderBy: { id: "asc" },
    }),

  getSubjectsForBoardAndGradeSlug: (boardSlug: string, gradeSlug: string) =>
    prisma.subject.findMany({
      where: {
        is_active: true,
        syllabi: {
          some: {
            board: { slug: boardSlug },
            grade: { slug: gradeSlug },
            is_active: true,
          },
        },
      },
      select: { slug: true, name: true },
      orderBy: { name: "asc" },
    }),

  getSyllabusForBoardGradeSubject: (boardSlug: string, gradeSlug: string, subjectSlug: string) =>
    prisma.syllabus.findFirst({
      where: {
        board:   { slug: boardSlug },
        grade:   { slug: gradeSlug },
        subject: { slug: subjectSlug },
        is_active: true,
      },
      select: {
        id:               true,
        container_slug:   true,
        title:            true,
        meta_title:       true,
        meta_description: true,
        content:          true,
        ncert_books:      true,
        hero_image_url:   true,
        board:   { select: { name: true, slug: true } },
        grade:   { select: { name: true, slug: true } },
        subject: { select: { name: true, slug: true } },
        syllabus_allowed_marks: {
          where:   { is_active: true },
          orderBy: { mark: { value: "asc" } },
          select:  { mark: { select: { id: true, value: true } } },
        },
        syllabus_yearly_papers: {
          where:   { is_active: true },
          orderBy: { sort_order: "asc" },
          select: {
            id: true, year: true, label: true,
            question_paper_url: true, answer_key_url: true,
          },
        },
        syllabus_faqs: {
          where:   { is_active: true },
          orderBy: { sort_order: "asc" },
          select:  { id: true, question: true, answer: true },
        },
        units: {
          where: { is_active: true },
          orderBy: { id: "asc" },
          select: {
            id:   true,
            name: true,
            chapters: {
              where: { is_active: true },
              orderBy: { id: "asc" },
              select: {
                id:       true,
                name:     true,
                subtopics: {
                  where: { is_active: true },
                  orderBy: { id: "asc" },
                  select: { id: true, name: true },
                },
              },
            },
          },
        },
      },
    }),

  // ─── Slug lookup helpers (by ID) ─────────────────────────────────────────
  getLanguageById:             (id: number) => prisma.language.findUnique({ where: { id } }),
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

  // ─── Name-based lookups (for bulk upload) ────────────────────────────────
  findInstitutionByName:    (name: string) => prisma.institution.findFirst({ where: { name: { equals: name, mode: "insensitive" } } }),
  findBoardByName:          (name: string) => prisma.board.findFirst({ where: { name: { equals: name, mode: "insensitive" } } }),
  findCountryByName:        (name: string) => prisma.country.findFirst({ where: { name: { equals: name, mode: "insensitive" } } }),
  findStateByName:          (name: string) => prisma.state.findFirst({ where: { name: { equals: name, mode: "insensitive" } } }),
  findGradeByName:          (name: string) => prisma.grade.findFirst({ where: { name: { equals: name, mode: "insensitive" } } }),
  findSubjectBySlug:        (slug: string) => prisma.subject.findUnique({ where: { slug } }),
  findUniversityByName:     (name: string) => prisma.affiliatedUniversity.findFirst({ where: { name: { equals: name, mode: "insensitive" } } }),
  findProgramByName:        (name: string) => prisma.program.findFirst({ where: { name: { equals: name, mode: "insensitive" } } }),
  findSpecializationByName: (name: string) => prisma.specialization.findFirst({ where: { name: { equals: name, mode: "insensitive" } } }),
  findSemesterByNumber:     (number: number) => prisma.semester.findFirst({ where: { number } }),
  findCompetitiveExamByName:(name: string) => prisma.competitiveExam.findFirst({ where: { name: { equals: name, mode: "insensitive" } } }),
  findLanguageByName:       (name: string) => prisma.language.findFirst({ where: { name: { equals: name, mode: "insensitive" } } }),

  // ─── Syllabi ─────────────────────────────────────────────────────────────
  getSyllabi: (where: Record<string, unknown>) =>
    prisma.syllabus.findMany({
      where,
      orderBy: { id: "asc" },
      include: {
        institution:           { select: { name: true } },
        country:               { select: { name: true } },
        state:                 { select: { name: true } },
        subject:               { select: { name: true } },
        board:                 { select: { name: true } },
        grade:                 { select: { name: true } },
        affiliated_university: { select: { name: true } },
        program:               { select: { name: true } },
        specialization:        { select: { name: true } },
        semester:              { select: { number: true } },
        competitive_exam:      { select: { name: true } },
        exam_level:            { select: { name: true } },
        exam_paper:            { select: { name: true } },
        medium:                { select: { name: true, code: true } },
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
        exam_level:            { select: { name: true } },
        exam_paper:            { select: { name: true } },
        subject:               { select: { name: true } },
        medium:                { select: { name: true, code: true } },
      },
    }),

  createSyllabus: (data: any) => {
    const conn = (id: number | undefined | null) => id ? { connect: { id } } : undefined;
    return prisma.syllabus.create({
      data: {
        institution:           { connect: { id: data.institution_id } },
        country:               { connect: { id: data.country_id } },
        subject:               { connect: { id: data.subject_id } },
        state:                 conn(data.state_id),
        board:                 conn(data.board_id),
        affiliated_university: conn(data.affiliated_university_id),
        program:               conn(data.program_id),
        specialization:        conn(data.specialization_id),
        semester:              conn(data.semester_id),
        grade:                 conn(data.grade_id),
        competitive_exam:      conn(data.competitive_exam_id),
        medium:                conn(data.medium_id),
        container_slug:        data.container_slug,
        title:                 data.title            ?? "",
        meta_title:            data.meta_title       ?? "",
        meta_description:      data.meta_description ?? "",
        content:               data.content          ?? "",
      },
    });
  },
  updateSyllabus:     (id: number, data: any) => prisma.syllabus.update({ where: { id }, data }),
  findSyllabusBySlug: (slug: string) => prisma.syllabus.findUnique({ where: { container_slug: slug } }),

  // Cascade-delete a syllabus and ALL its related data in FK-safe order.
  // Blocked if any purchases exist (can't delete paid content).
  deleteSyllabus: async (id: number) => {
    const purchases = await prisma.purchase.count({ where: { syllabus_id: id } });
    if (purchases > 0) throw new Error(`Cannot delete: ${purchases} purchase(s) exist for this syllabus.`);

    // Collect IDs of questions belonging to this syllabus so we can delete
    // their child records before deleting the questions themselves.
    const questions = await prisma.question.findMany({ where: { syllabus_id: id }, select: { id: true } });
    const qIds = questions.map((q) => q.id);

    // Collect contest IDs for this syllabus.
    const contests = await prisma.contest.findMany({ where: { syllabus_id: id }, select: { id: true } });
    const cIds = contests.map((c) => c.id);

    // Run deletions sequentially (not in one giant transaction) to avoid
    // Neon's 5-second interactive transaction timeout on large cascades.

    // ── PracticeProgress first — FK to questions (last_question_id) ──
    await prisma.practiceProgress.deleteMany({ where: { syllabus_id: id } });

    // ── Question child records ──
    if (qIds.length > 0) {
      await prisma.marketingPaperQuestion.deleteMany({ where: { question_id: { in: qIds } } });
      await prisma.questionReport.deleteMany(        { where: { question_id: { in: qIds } } });
      await prisma.questionComment.deleteMany(       { where: { question_id: { in: qIds } } });
      await prisma.questionLike.deleteMany(          { where: { question_id: { in: qIds } } });
      await prisma.questionView.deleteMany(          { where: { question_id: { in: qIds } } });
      await prisma.teacherQuestionUsage.deleteMany(  { where: { question_id: { in: qIds } } });
      await prisma.contestSubmission.deleteMany(     { where: { question_id: { in: qIds } } });
      await prisma.contestQuestion.deleteMany(       { where: { question_id: { in: qIds } } });
    }

    // ── Contests ──
    if (cIds.length > 0) {
      await prisma.contestVote.deleteMany({ where: { contest_id: { in: cIds } } });
      await prisma.contest.deleteMany(    { where: { syllabus_id: id } });
    }

    // ── Questions ──
    await prisma.question.deleteMany({ where: { syllabus_id: id } });

    // ── Syllabus-level records ──
    await prisma.studentSyllabus.deleteMany(          { where: { syllabus_id: id } });
    await prisma.teacherSyllabusAssignment.deleteMany({ where: { syllabus_id: id } });
    await prisma.subscription.deleteMany(             { where: { syllabus_id: id } });
    await prisma.generatedPaper.deleteMany(           { where: { syllabus_id: id } });
    await prisma.syllabusConfig.deleteMany(           { where: { syllabus_id: id } });
    await prisma.syllabusPrompt.deleteMany(           { where: { syllabus_id: id } });
    await prisma.syllabusYearlyPaper.deleteMany(      { where: { syllabus_id: id } });
    await prisma.syllabusFaq.deleteMany(              { where: { syllabus_id: id } });
    await prisma.syllabusAllowedMark.deleteMany(      { where: { syllabus_id: id } });
    await prisma.questionType.deleteMany(             { where: { syllabus_id: id } });
    await prisma.generationBatch.deleteMany(          { where: { syllabus_id: id } });

    // ── Structural: subtopics → chapters → units ──
    const units    = await prisma.unit.findMany(    { where: { syllabus_id: id }, select: { id: true } });
    const unitIds  = units.map((u) => u.id);
    const chapters = await prisma.chapter.findMany( { where: { unit_id: { in: unitIds } }, select: { id: true } });
    const chapIds  = chapters.map((c) => c.id);

    if (chapIds.length > 0) await prisma.subtopic.deleteMany({ where: { chapter_id: { in: chapIds } } });
    if (unitIds.length > 0) await prisma.chapter.deleteMany( { where: { unit_id:    { in: unitIds } } });
    await prisma.unit.deleteMany(   { where: { syllabus_id: id } });
    await prisma.syllabus.delete(   { where: { id } });
  },

  // ─── Syllabus Allowed Marks ──────────────────────────────────────────────
  getAllowedMarks: (syllabus_id?: number) =>
    prisma.syllabusAllowedMark.findMany({
      where: syllabus_id !== undefined ? { syllabus_id } : undefined,
      include: { mark: { select: { id: true, value: true } } },
      orderBy: { id: "asc" },
    }),

  createAllowedMark: (syllabus_id: number, mark_id: number) =>
    prisma.syllabusAllowedMark.create({
      data: { syllabus_id, mark_id },
      include: { mark: { select: { id: true, value: true } } },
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
  deleteUnit: async (id: number) => {
    const chapters    = await prisma.chapter.findMany({ where: { unit_id: id }, select: { id: true } });
    const chapterIds  = chapters.map((c) => c.id);
    if (chapterIds.length > 0) {
      const blockingBatches = await prisma.generationBatch.count({ where: { chapter_id: { in: chapterIds } } });
      if (blockingBatches > 0)
        throw new Error(
          `Cannot delete: ${blockingBatches} generation batch${blockingBatches !== 1 ? "es" : ""} reference this unit's chapters. ` +
          `Go to Question System → Generation Batches, filter by this syllabus, and delete them first.`
        );
    }
    return prisma.$transaction([
      prisma.subtopic.deleteMany({ where: { chapter_id: { in: chapterIds } } }),
      prisma.chapter.deleteMany({ where: { unit_id: id } }),
      prisma.unit.delete({ where: { id } }),
    ]);
  },
  deleteAllUnits: async (syllabus_id: number) => {
    const units      = await prisma.unit.findMany({ where: { syllabus_id }, select: { id: true } });
    const unitIds    = units.map((u) => u.id);
    const chapters   = await prisma.chapter.findMany({ where: { unit_id: { in: unitIds } }, select: { id: true } });
    const chapterIds = chapters.map((c) => c.id);
    if (chapterIds.length > 0) {
      const blockingBatches = await prisma.generationBatch.count({ where: { chapter_id: { in: chapterIds } } });
      if (blockingBatches > 0)
        throw new Error(
          `Cannot delete: ${blockingBatches} generation batch${blockingBatches !== 1 ? "es" : ""} reference chapters in this syllabus. ` +
          `Go to Question System → Generation Batches, filter by this syllabus, and delete them first.`
        );
    }
    return prisma.$transaction([
      prisma.subtopic.deleteMany({ where: { chapter_id: { in: chapterIds } } }),
      prisma.chapter.deleteMany({ where: { unit_id: { in: unitIds } } }),
      prisma.unit.deleteMany({ where: { syllabus_id } }),
    ]);
  },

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

  // ─── Content Counts ──────────────────────────────────────────────────────
  getContentCounts: async (syllabus_id: number) => {
    const units = await prisma.unit.count({ where: { syllabus_id } });
    const unitIds = await prisma.unit.findMany({ where: { syllabus_id }, select: { id: true } }).then((u) => u.map((x) => x.id));
    const chapters = await prisma.chapter.count({ where: { unit_id: { in: unitIds } } });
    const chapterIds = await prisma.chapter.findMany({ where: { unit_id: { in: unitIds } }, select: { id: true } }).then((c) => c.map((x) => x.id));
    const subtopics = await prisma.subtopic.count({ where: { chapter_id: { in: chapterIds } } });
    return { units, chapters, subtopics };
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

  // ─── SEO landing pages ───────────────────────────────────────────────────
  getSeoSyllabusList: () =>
    prisma.syllabus.findMany({
      where: { is_active: true },
      orderBy: { id: "asc" },
      select: {
        id:               true,
        container_slug:   true,
        title:            true,
        meta_title:       true,
        meta_description: true,
        ncert_books:      true,
        hero_image_url:   true,
        content:          true,
        board:            { select: { name: true, slug: true } },
        grade:            { select: { name: true, slug: true } },
        subject:          { select: { name: true, slug: true } },
        institution:      { select: { name: true } },
        syllabus_yearly_papers: { where: { is_active: true }, select: { id: true } },
      },
    }),

  getSyllabusLandingBySlug: (slug: string) =>
    prisma.syllabus.findUnique({
      where: { container_slug: slug },
      select: {
        id:               true,
        container_slug:   true,
        title:            true,
        meta_title:       true,
        meta_description: true,
        content:          true,
        ncert_books:      true,
        hero_image_url:   true,
        board:            { select: { name: true, slug: true } },
        grade:            { select: { name: true, slug: true } },
        subject:          { select: { name: true, slug: true } },
        institution:      { select: { name: true } },
        syllabus_allowed_marks: {
          where:   { is_active: true },
          orderBy: { mark: { value: "asc" } },
          select:  { mark: { select: { id: true, value: true } } },
        },
        syllabus_yearly_papers: {
          where:   { is_active: true },
          orderBy: { sort_order: "asc" },
        },
        units: {
          where:   { is_active: true },
          orderBy: { id: "asc" },
          select: {
            id:   true,
            name: true,
            chapters: {
              where:   { is_active: true },
              orderBy: { id: "asc" },
              select:  { id: true, name: true },
            },
          },
        },
        syllabus_faqs: {
          where:   { is_active: true },
          orderBy: { sort_order: "asc" },
          select:  { id: true, question: true, answer: true, sort_order: true },
        },
      },
    }),

  // ─── Yearly papers ───────────────────────────────────────────────────────
  getYearlyPapers: (syllabus_id: number) =>
    prisma.syllabusYearlyPaper.findMany({
      where: { syllabus_id },
      orderBy: { sort_order: "asc" },
    }),

  createYearlyPaper: (data: {
    syllabus_id:        number;
    year:               number;
    label:              string;
    question_paper_url: string | null;
    answer_key_url:     string | null;
    sort_order:         number;
  }) => prisma.syllabusYearlyPaper.create({ data }),

  updateYearlyPaper: (id: number, data: any) =>
    prisma.syllabusYearlyPaper.update({ where: { id }, data }),

  deleteYearlyPaper: (id: number) =>
    prisma.syllabusYearlyPaper.delete({ where: { id } }),

  // ─── FAQs ─────────────────────────────────────────────────────────────────
  getFaqs: (syllabus_id: number) =>
    prisma.syllabusFaq.findMany({
      where:   { syllabus_id },
      orderBy: { sort_order: "asc" },
    }),

  createFaq: (data: { syllabus_id: number; question: string; answer: string; sort_order: number }) =>
    prisma.syllabusFaq.create({ data }),

  updateFaq: (id: number, data: any) =>
    prisma.syllabusFaq.update({ where: { id }, data }),

  deleteFaq: (id: number) =>
    prisma.syllabusFaq.delete({ where: { id } }),

  // ─── Sub-pages (admin) ────────────────────────────────────────────────────
  getSubPages: (syllabus_id: number) =>
    prisma.syllabusSubPage.findMany({
      where:   { syllabus_id },
      orderBy: { sort_order: "asc" },
      include: { faqs: { where: { is_active: true }, orderBy: { sort_order: "asc" } } },
    }),

  getSubPageBySlug: (syllabus_id: number, slug: string) =>
    prisma.syllabusSubPage.findUnique({
      where:   { syllabus_id_slug: { syllabus_id, slug } },
      include: { faqs: { where: { is_active: true }, orderBy: { sort_order: "asc" } } },
    }),

  // Public: find sub-page by board/grade/subject slugs + page slug
  getSubPagePublic: (boardSlug: string, gradeSlug: string, subjectSlug: string, pageSlug: string) =>
    prisma.syllabusSubPage.findFirst({
      where: {
        slug:      pageSlug,
        is_active: true,
        syllabus: {
          board:   { slug: boardSlug },
          grade:   { slug: gradeSlug },
          subject: { slug: subjectSlug },
          is_active: true,
        },
      },
      include: {
        faqs:    { where: { is_active: true }, orderBy: { sort_order: "asc" } },
        syllabus: {
          select: {
            id: true, title: true, container_slug: true,
            board:   { select: { name: true, slug: true } },
            grade:   { select: { name: true, slug: true } },
            subject: { select: { name: true, slug: true } },
            syllabus_sub_pages: {
              where:   { is_active: true },
              orderBy: { sort_order: "asc" },
              select:  { slug: true, page_type: true, title: true },
            },
          },
        },
      },
    }),

  // List all active sub-pages for a syllabus (for nav / sitemap)
  listSubPageSlugs: (boardSlug: string, gradeSlug: string, subjectSlug: string) =>
    prisma.syllabusSubPage.findMany({
      where: {
        is_active: true,
        syllabus: {
          board:   { slug: boardSlug },
          grade:   { slug: gradeSlug },
          subject: { slug: subjectSlug },
          is_active: true,
        },
      },
      orderBy: { sort_order: "asc" },
      select:  { slug: true, page_type: true, title: true },
    }),

  createSubPage: (data: {
    syllabus_id: number; slug: string; page_type: string; title: string;
    meta_title: string; meta_description: string; content: string; sort_order: number;
  }) => prisma.syllabusSubPage.create({ data }),

  updateSubPage: (id: number, data: any) =>
    prisma.syllabusSubPage.update({ where: { id }, data }),

  deleteSubPage: (id: number) =>
    prisma.syllabusSubPage.delete({ where: { id } }),

  // ─── Sub-page FAQs ────────────────────────────────────────────────────────
  getSubPageFaqs: (sub_page_id: number) =>
    prisma.syllabusSubPageFaq.findMany({
      where:   { sub_page_id },
      orderBy: { sort_order: "asc" },
    }),

  createSubPageFaq: (data: { sub_page_id: number; question: string; answer: string; sort_order: number }) =>
    prisma.syllabusSubPageFaq.create({ data }),

  updateSubPageFaq: (id: number, data: any) =>
    prisma.syllabusSubPageFaq.update({ where: { id }, data }),

  deleteSubPageFaq: (id: number) =>
    prisma.syllabusSubPageFaq.delete({ where: { id } }),

  // ─── Questions ────────────────────────────────────────────────────────────
  getQuestions: (sub_page_id: number) =>
    prisma.subPageQuestion.findMany({
      where:   { sub_page_id },
      orderBy: { sort_order: "asc" },
    }),

  getQuestionBySlug: (sub_page_id: number, slug: string) =>
    prisma.subPageQuestion.findUnique({
      where: { sub_page_id_slug: { sub_page_id, slug } },
    }),

  // Public: get one question with its chapter context (sibling questions + syllabus nav)
  getQuestionPublic: (
    boardSlug: string, gradeSlug: string, subjectSlug: string,
    pageSlug: string, questionSlug: string,
  ) =>
    prisma.subPageQuestion.findFirst({
      where: {
        slug:      questionSlug,
        is_active: true,
        sub_page: {
          slug:      pageSlug,
          is_active: true,
          syllabus: {
            is_active: true,
            board:   { slug: boardSlug },
            grade:   { slug: gradeSlug },
            subject: { slug: subjectSlug },
          },
        },
      },
      include: {
        sub_page: {
          select: {
            id: true, slug: true, title: true, page_type: true,
            questions: {
              where:   { is_active: true },
              orderBy: { sort_order: "asc" },
              select:  { slug: true, question_number: true, meta_title: true },
            },
            syllabus: {
              select: {
                board:   { select: { name: true, slug: true } },
                grade:   { select: { name: true, slug: true } },
                subject: { select: { name: true, slug: true } },
                syllabus_sub_pages: {
                  where:   { is_active: true },
                  orderBy: { sort_order: "asc" },
                  select:  { slug: true, title: true, page_type: true },
                },
              },
            },
          },
        },
      },
    }),

  createQuestion: (data: {
    sub_page_id: number; question_number: number; slug: string;
    question_text: string; answer_text: string;
    meta_title: string; meta_description: string; sort_order: number;
  }) => prisma.subPageQuestion.create({ data }),

  updateQuestion: (id: number, data: any) =>
    prisma.subPageQuestion.update({ where: { id }, data }),

  deleteQuestion: (id: number) =>
    prisma.subPageQuestion.delete({ where: { id } }),

  // Sitemap: all active question slugs across all syllabi
  getAllQuestionSlugsForSitemap: () =>
    prisma.subPageQuestion.findMany({
      where: {
        is_active: true,
        sub_page: {
          is_active: true,
          syllabus: {
            is_active: true,
            board:   { isNot: null },
            grade:   { isNot: null },
            subject: { isNot: null },
          },
        },
      },
      select: {
        slug:       true,
        updated_at: true,
        sub_page: {
          select: {
            slug: true,
            syllabus: {
              select: {
                board:   { select: { slug: true } },
                grade:   { select: { slug: true } },
                subject: { select: { slug: true } },
              },
            },
          },
        },
      },
    }),

  // ─── Books ────────────────────────────────────────────────────────────────
  getBooks: (syllabus_id: number) =>
    prisma.syllabusBook.findMany({
      where:   { syllabus_id },
      orderBy: { sort_order: "asc" },
      include: { chapters: { orderBy: { sort_order: "asc" }, select: { id: true, slug: true, name: true, chapter_number: true, is_active: true } } },
    }),

  getBookBySlug: (boardSlug: string, gradeSlug: string, subjectSlug: string, bookSlug: string) =>
    prisma.syllabusBook.findFirst({
      where: {
        slug:      bookSlug,
        is_active: true,
        syllabus:  { is_active: true, board: { slug: boardSlug }, grade: { slug: gradeSlug }, subject: { slug: subjectSlug } },
      },
      include: {
        chapters: {
          where:   { is_active: true },
          orderBy: { sort_order: "asc" },
          select:  { id: true, slug: true, name: true, chapter_number: true, meta_title: true, meta_description: true },
        },
        syllabus: { select: { board: { select: { name: true, slug: true } }, grade: { select: { name: true, slug: true } }, subject: { select: { name: true, slug: true } } } },
      },
    }),

  createBook: (data: { syllabus_id: number; name: string; author: string; edition: string; slug: string; meta_title: string; meta_description: string; content: string; sort_order: number }) =>
    prisma.syllabusBook.create({ data }),

  updateBook: (id: number, data: any) => prisma.syllabusBook.update({ where: { id }, data }),
  deleteBook: (id: number)             => prisma.syllabusBook.delete({ where: { id } }),

  getAllBookSlugsForSitemap: () =>
    prisma.syllabusBook.findMany({
      where: { is_active: true, syllabus: { is_active: true, board: { isNot: null }, grade: { isNot: null }, subject: { isNot: null } } },
      select: { slug: true, updated_at: true, syllabus: { select: { board: { select: { slug: true } }, grade: { select: { slug: true } }, subject: { select: { slug: true } } } } },
    }),

  // ─── Book Chapters ────────────────────────────────────────────────────────
  getBookChapters: (book_id: number) =>
    prisma.bookChapter.findMany({
      where:   { book_id },
      orderBy: { sort_order: "asc" },
      include: { questions: { where: { is_active: true }, orderBy: { sort_order: "asc" }, select: { id: true, slug: true, question_number: true, meta_title: true } } },
    }),

  getChapterBySlug: (boardSlug: string, gradeSlug: string, subjectSlug: string, bookSlug: string, chapterSlug: string) =>
    prisma.bookChapter.findFirst({
      where: {
        slug:     chapterSlug,
        is_active: true,
        book: {
          slug:     bookSlug,
          is_active: true,
          syllabus: { is_active: true, board: { slug: boardSlug }, grade: { slug: gradeSlug }, subject: { slug: subjectSlug } },
        },
      },
      include: {
        questions: { where: { is_active: true }, orderBy: { sort_order: "asc" }, select: { slug: true, question_number: true, meta_title: true } },
        book: {
          select: {
            id: true, slug: true, name: true, author: true, edition: true,
            chapters: { where: { is_active: true }, orderBy: { sort_order: "asc" }, select: { slug: true, chapter_number: true, name: true } },
            syllabus: { select: { board: { select: { name: true, slug: true } }, grade: { select: { name: true, slug: true } }, subject: { select: { name: true, slug: true } } } },
          },
        },
      },
    }),

  createBookChapter: (data: { book_id: number; chapter_number: number; name: string; slug: string; meta_title: string; meta_description: string; content: string; sort_order: number }) =>
    prisma.bookChapter.create({ data }),

  updateBookChapter: (id: number, data: any) => prisma.bookChapter.update({ where: { id }, data }),
  deleteBookChapter: (id: number)             => prisma.bookChapter.delete({ where: { id } }),

  getAllChapterSlugsForSitemap: () =>
    prisma.bookChapter.findMany({
      where: { is_active: true, book: { is_active: true, syllabus: { is_active: true, board: { isNot: null }, grade: { isNot: null }, subject: { isNot: null } } } },
      select: { slug: true, updated_at: true, book: { select: { slug: true, syllabus: { select: { board: { select: { slug: true } }, grade: { select: { slug: true } }, subject: { select: { slug: true } } } } } } },
    }),

  // ─── Book Questions ───────────────────────────────────────────────────────
  getBookQuestions: (chapter_id: number) =>
    prisma.bookQuestion.findMany({
      where:   { chapter_id },
      orderBy: { sort_order: "asc" },
    }),

  getBookQuestionBySlug: (
    boardSlug: string, gradeSlug: string, subjectSlug: string,
    bookSlug: string, chapterSlug: string, questionSlug: string,
  ) =>
    prisma.bookQuestion.findFirst({
      where: {
        slug:      questionSlug,
        is_active: true,
        chapter: {
          slug:      chapterSlug,
          is_active: true,
          book: {
            slug:      bookSlug,
            is_active: true,
            syllabus:  { is_active: true, board: { slug: boardSlug }, grade: { slug: gradeSlug }, subject: { slug: subjectSlug } },
          },
        },
      },
      include: {
        chapter: {
          select: {
            id: true, slug: true, name: true, chapter_number: true,
            questions: { where: { is_active: true }, orderBy: { sort_order: "asc" }, select: { slug: true, question_number: true, meta_title: true } },
            book: {
              select: {
                id: true, slug: true, name: true, author: true, edition: true,
                chapters: { where: { is_active: true }, orderBy: { sort_order: "asc" }, select: { slug: true, chapter_number: true, name: true } },
                syllabus: { select: { board: { select: { name: true, slug: true } }, grade: { select: { name: true, slug: true } }, subject: { select: { name: true, slug: true } } } },
              },
            },
          },
        },
      },
    }),

  createBookQuestion: (data: { chapter_id: number; question_number: number; slug: string; question_text: string; answer_text: string; meta_title: string; meta_description: string; sort_order: number }) =>
    prisma.bookQuestion.create({ data }),

  updateBookQuestion: (id: number, data: any) => prisma.bookQuestion.update({ where: { id }, data }),
  deleteBookQuestion: (id: number)             => prisma.bookQuestion.delete({ where: { id } }),

  getAllBookQuestionSlugsForSitemap: () =>
    prisma.bookQuestion.findMany({
      where: { is_active: true, chapter: { is_active: true, book: { is_active: true, syllabus: { is_active: true, board: { isNot: null }, grade: { isNot: null }, subject: { isNot: null } } } } },
      select: {
        slug: true, updated_at: true,
        chapter: { select: { slug: true, book: { select: { slug: true, syllabus: { select: { board: { select: { slug: true } }, grade: { select: { slug: true } }, subject: { select: { slug: true } } } } } } } },
      },
    }),

  // Sidebar: all books for a syllabus (for subject hub page nav)
  getBooksForSyllabus: (boardSlug: string, gradeSlug: string, subjectSlug: string) =>
    prisma.syllabusBook.findMany({
      where: { is_active: true, syllabus: { is_active: true, board: { slug: boardSlug }, grade: { slug: gradeSlug }, subject: { slug: subjectSlug } } },
      orderBy: { sort_order: "asc" },
      select:  { slug: true, name: true, author: true, edition: true },
    }),

  // Sitemap: all active sub-page slugs across all syllabi
  getAllSubPageSlugsForSitemap: () =>
    prisma.syllabusSubPage.findMany({
      where: {
        is_active: true,
        syllabus: {
          is_active: true,
          board:   { isNot: null },
          grade:   { isNot: null },
          subject: { isNot: null },
        },
      },
      select: {
        slug:    true,
        updated_at: true,
        syllabus: {
          select: {
            board:   { select: { slug: true } },
            grade:   { select: { slug: true } },
            subject: { select: { slug: true } },
          },
        },
      },
    }),
};
