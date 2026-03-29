import { prisma } from "@repo/database";

export const questionsRepository = {
  // ─── Question Modes ───────────────────────────────────────────────────────
  getModes:       () => prisma.questionModeRef.findMany({ orderBy: { id: "asc" } }),
  createMode:     (name: "PRACTICE" | "CONTEST" | "PAPER") => prisma.questionModeRef.create({ data: { name } }),
  updateMode:     (id: number, data: any) => prisma.questionModeRef.update({ where: { id }, data }),
  findModeByName: (name: string) => prisma.questionModeRef.findFirst({ where: { name: name as any } }),

  // ─── Question Types ───────────────────────────────────────────────────────
  getTypes: (syllabus_id?: number) =>
    prisma.questionType.findMany({
      where:   syllabus_id !== undefined ? { syllabus_id } : undefined,
      orderBy: { id: "asc" },
      include: { syllabus: { select: { title: true, container_slug: true } } },
    }),

  // Returns only types that have approved+active questions for the given scope.
  getAvailableTypes: async (syllabus_id: number, unit_id?: number, chapter_id?: number) => {
    const where: any = { syllabus_id, is_approved: true, is_active: true, question_type_id: { not: null } };
    if (chapter_id) where.chapter_id = chapter_id;
    else if (unit_id) {
      const chapters = await prisma.chapter.findMany({ where: { unit_id }, select: { id: true } });
      where.chapter_id = { in: chapters.map((c) => c.id) };
    }
    const typeIds = await prisma.question.findMany({ where, select: { question_type_id: true }, distinct: ["question_type_id"] });
    const ids = typeIds.map((r) => r.question_type_id!);
    return prisma.questionType.findMany({ where: { id: { in: ids } }, orderBy: { id: "asc" } });
  },

  // Returns only mark values that have approved+active questions for the given scope.
  getAvailableMarks: async (syllabus_id: number, unit_id?: number, chapter_id?: number) => {
    const where: any = { syllabus_id, is_approved: true, is_active: true };
    if (chapter_id) where.chapter_id = chapter_id;
    else if (unit_id) {
      const chapters = await prisma.chapter.findMany({ where: { unit_id }, select: { id: true } });
      where.chapter_id = { in: chapters.map((c) => c.id) };
    }
    const markIds = await prisma.question.findMany({ where, select: { mark_id: true }, distinct: ["mark_id"] });
    const ids = markIds.map((r) => r.mark_id);
    return prisma.masterMark.findMany({ where: { id: { in: ids } }, orderBy: { value: "asc" } });
  },
  createType:     (syllabus_id: number, name: string) => prisma.questionType.create({ data: { syllabus_id, name }, include: { syllabus: { select: { title: true, container_slug: true } } } }),
  updateType:     (id: number, data: any) => prisma.questionType.update({ where: { id }, data }),
  findTypeByName: (syllabus_id: number, name: string) => prisma.questionType.findFirst({ where: { syllabus_id, name } }),
  getTypesBySyllabusIds: (syllabusIds: number[]) =>
    prisma.questionType.findMany({ where: { syllabus_id: { in: syllabusIds } } }),
  deactivateTypes:  (ids: number[]) =>
    prisma.questionType.updateMany({ where: { id: { in: ids } }, data: { is_active: false } }),
  activateType:     (id: number) =>
    prisma.questionType.update({ where: { id }, data: { is_active: true } }),
  deactivateQuestionsByType: (typeId: number) =>
    prisma.question.updateMany({ where: { question_type_id: typeId }, data: { is_active: false } }),
  nullifyTypeOnQuestions: (typeId: number) =>
    prisma.question.updateMany({ where: { question_type_id: typeId }, data: { question_type_id: null } }),
  nullifyTypeOnBatches:   (typeId: number) =>
    prisma.generationBatch.updateMany({ where: { question_type_id: typeId }, data: { question_type_id: null } }),
  deleteType: (id: number) => prisma.questionType.delete({ where: { id } }),

  // ─── Generation Batches ───────────────────────────────────────────────────
  getBatches: (where: Record<string, unknown>) =>
    prisma.generationBatch.findMany({
      where,
      orderBy: { id: "desc" },
      include: {
        syllabus:         { select: { title: true, container_slug: true } },
        unit:             { select: { name: true } },
        chapter:          { select: { name: true } },
        subtopic:         { select: { name: true } },
        mark:             { select: { value: true } },
        difficulty_level: { select: { level: true } },
        mode:             { select: { name: true } },
        question_type:    { select: { name: true } },
        _count:           { select: { questions: true } },
      },
    }),

  updateBatch: (id: number, data: any) => prisma.generationBatch.update({ where: { id }, data }),

  // ─── Delete a single question (clears FK references first) ───────────────
  deleteQuestion: async (id: number) => {
    await prisma.marketingPaperQuestion.deleteMany({ where: { question_id: id } });
    await prisma.questionReport.deleteMany(        { where: { question_id: id } });
    await prisma.questionComment.deleteMany(       { where: { question_id: id } });
    await prisma.questionLike.deleteMany(          { where: { question_id: id } });
    await prisma.questionView.deleteMany(          { where: { question_id: id } });
    await prisma.teacherQuestionUsage.deleteMany(  { where: { question_id: id } });
    await prisma.contestSubmission.deleteMany(     { where: { question_id: id } });
    await prisma.contestQuestion.deleteMany(       { where: { question_id: id } });
    return prisma.question.delete({ where: { id } });
  },

  deactivateBatchWithQuestions: (id: number) =>
    prisma.$transaction([
      prisma.question.updateMany({ where: { generation_batch_id: id }, data: { is_active: false } }),
      prisma.generationBatch.update({ where: { id }, data: { is_active: false } }),
    ]),

  deleteBatch: async (id: number) => {
    // Clear all FK references on questions that belong to this batch, then delete them, then delete the batch.
    await prisma.marketingPaperQuestion.deleteMany({ where: { question: { generation_batch_id: id } } });
    await prisma.questionReport.deleteMany(        { where: { question: { generation_batch_id: id } } });
    await prisma.questionComment.deleteMany(       { where: { question: { generation_batch_id: id } } });
    await prisma.questionLike.deleteMany(          { where: { question: { generation_batch_id: id } } });
    await prisma.questionView.deleteMany(          { where: { question: { generation_batch_id: id } } });
    await prisma.teacherQuestionUsage.deleteMany(  { where: { question: { generation_batch_id: id } } });
    await prisma.contestSubmission.deleteMany(     { where: { question: { generation_batch_id: id } } });
    await prisma.contestQuestion.deleteMany(       { where: { question: { generation_batch_id: id } } });
    await prisma.question.deleteMany(              { where: { generation_batch_id: id } });
    return prisma.generationBatch.delete({ where: { id } });
  },

  // ─── Questions ────────────────────────────────────────────────────────────
  getQuestion: (id: number) =>
    prisma.question.findFirst({
      where: { id, is_approved: true, is_active: true },
      include: {
        chapter:          { select: { name: true } },
        subtopic:         { select: { name: true } },
        mark:             { select: { value: true } },
        difficulty_level: { select: { level: true } },
        mode:             { select: { name: true } },
        question_type:    { select: { name: true } },
      },
    }),

  getQuestions: (where: Record<string, unknown>) =>
    prisma.question.findMany({
      where,
      orderBy: { id: "desc" },
      select: {
        id:                    true,
        chapter_id:            true,
        question_text:         true,
        answer_text:           true,
        question_image_url:    true,
        answer_image_url:      true,
        exam_probability:      true,
        is_competency_based:   true,
        chapter:          { select: { name: true } },
        subtopic:         { select: { name: true } },
        generation_batch: { select: { id: true, generated_at: true } },
        mark:             { select: { value: true } },
        difficulty_level: { select: { level: true } },
        mode:             { select: { name: true } },
        question_type:    { select: { name: true } },
      },
    }),

  updateQuestion: (id: number, data: any) => prisma.question.update({ where: { id }, data }),

  // ─── Syllabus-level stats ─────────────────────────────────────────────────
  getSyllabusStats: async () => {
    const [grouped, syllabi, modes] = await Promise.all([
      prisma.question.groupBy({
        by: ["syllabus_id", "mode_id", "is_approved"],
        _count: { _all: true },
        where: { is_active: true },
      }),
      prisma.syllabus.findMany({
        select: { id: true, title: true, container_slug: true },
        orderBy: { id: "asc" },
      }),
      prisma.questionModeRef.findMany({ select: { id: true, name: true } }),
    ]);

    const modeMap = new Map(modes.map((m) => [m.id, m.name as string]));

    const statsMap = new Map<number, {
      syllabus_id: number; total: number; approved: number; by_mode: Record<string, number>;
    }>();

    for (const row of grouped) {
      const sid = row.syllabus_id;
      if (!statsMap.has(sid)) statsMap.set(sid, { syllabus_id: sid, total: 0, approved: 0, by_mode: {} });
      const entry = statsMap.get(sid)!;
      const count = row._count._all;
      entry.total += count;
      if (row.is_approved) entry.approved += count;
      if (row.mode_id !== null) {
        const modeName = modeMap.get(row.mode_id) ?? `mode_${row.mode_id}`;
        entry.by_mode[modeName] = (entry.by_mode[modeName] ?? 0) + count;
      }
    }

    return syllabi
      .map((s) => ({
        ...s,
        ...(statsMap.get(s.id) ?? { syllabus_id: s.id, total: 0, approved: 0, by_mode: {} }),
      }))
      .sort((a, b) => b.total - a.total);
  },
};
