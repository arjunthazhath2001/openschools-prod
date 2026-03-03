import { prisma } from "@repo/database";

export const competitiveExamsRepository = {
  // ── Exams ──────────────────────────────────────────────────────────────────
  getExams: () => prisma.competitiveExam.findMany(),

  getActiveExams: () =>
    prisma.competitiveExam.findMany({ where: { is_active: true }, select: { id: true, name: true } }),

  createExam: (name: string) => prisma.competitiveExam.create({ data: { name } }),

  updateExam: (id: number, data: any) => prisma.competitiveExam.update({ where: { id }, data }),

  findOrCreateExam: async (name: string) => {
    const existing = await prisma.competitiveExam.findFirst({ where: { name } });
    if (existing) return { record: existing, created: false };
    const record = await prisma.competitiveExam.create({ data: { name } });
    return { record, created: true };
  },

  // ── Levels ─────────────────────────────────────────────────────────────────
  getLevels: () =>
    prisma.examLevel.findMany({
      include: { competitive_exam: { select: { id: true, name: true } } },
      orderBy: [{ competitive_exam_id: "asc" }, { id: "asc" }],
    }),

  getActiveLevelsByExam: (competitive_exam_id: number) =>
    prisma.examLevel.findMany({
      where: { competitive_exam_id, is_active: true },
      select: { id: true, name: true },
      orderBy: { id: "asc" },
    }),

  createLevel: (competitive_exam_id: number, name: string) =>
    prisma.examLevel.create({ data: { competitive_exam_id, name } }),

  updateLevel: (id: number, data: any) =>
    prisma.examLevel.update({ where: { id }, data }),

  findOrCreateLevel: async (competitive_exam_id: number, name: string) => {
    const existing = await prisma.examLevel.findFirst({ where: { competitive_exam_id, name } });
    if (existing) return { record: existing, created: false };
    const record = await prisma.examLevel.create({ data: { competitive_exam_id, name } });
    return { record, created: true };
  },

  // ── Papers ─────────────────────────────────────────────────────────────────
  getPapers: () =>
    prisma.examPaper.findMany({
      include: {
        competitive_exam: { select: { id: true, name: true } },
        exam_level:       { select: { id: true, name: true } },
      },
      orderBy: [{ competitive_exam_id: "asc" }, { exam_level_id: "asc" }, { id: "asc" }],
    }),

  getActivePapersByExam: (competitive_exam_id: number, exam_level_id?: number) =>
    prisma.examPaper.findMany({
      where: {
        competitive_exam_id,
        is_active: true,
        ...(exam_level_id !== undefined ? { exam_level_id } : {}),
      },
      select: { id: true, name: true },
      orderBy: { id: "asc" },
    }),

  createPaper: (competitive_exam_id: number, name: string, exam_level_id?: number) =>
    prisma.examPaper.create({
      data: {
        competitive_exam_id,
        name,
        ...(exam_level_id !== undefined ? { exam_level_id } : {}),
      },
    }),

  updatePaper: (id: number, data: any) =>
    prisma.examPaper.update({ where: { id }, data }),

  findOrCreatePaper: async (competitive_exam_id: number, name: string, exam_level_id?: number) => {
    const existing = await prisma.examPaper.findFirst({
      where: {
        competitive_exam_id,
        name,
        ...(exam_level_id !== undefined ? { exam_level_id } : { exam_level_id: null }),
      },
    });
    if (existing) return { record: existing, created: false };
    const record = await prisma.examPaper.create({
      data: {
        competitive_exam_id,
        name,
        ...(exam_level_id !== undefined ? { exam_level_id } : {}),
      },
    });
    return { record, created: true };
  },
};
