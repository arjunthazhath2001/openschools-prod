import { prisma } from "@repo/database";

export const questionsRepository = {
  // ─── Question Modes ───────────────────────────────────────────────────────
  getModes:       () => prisma.questionModeRef.findMany({ orderBy: { id: "asc" } }),
  createMode:     (name: "PRACTICE" | "CONTEST" | "PAPER") => prisma.questionModeRef.create({ data: { name } }),
  updateMode:     (id: number, data: any) => prisma.questionModeRef.update({ where: { id }, data }),
  findModeByName: (name: string) => prisma.questionModeRef.findFirst({ where: { name: name as any } }),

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
        _count:           { select: { questions: true } },
      },
    }),

  updateBatch: (id: number, data: any) => prisma.generationBatch.update({ where: { id }, data }),

  // ─── Questions ────────────────────────────────────────────────────────────
  getQuestions: (where: Record<string, unknown>) =>
    prisma.question.findMany({
      where,
      orderBy: { id: "desc" },
      include: {
        chapter:          { select: { name: true } },
        subtopic:         { select: { name: true } },
        generation_batch: { select: { id: true, generated_at: true } },
        mark:             { select: { value: true } },
        difficulty_level: { select: { level: true } },
        mode:             { select: { name: true } },
      },
    }),

  updateQuestion: (id: number, data: any) => prisma.question.update({ where: { id }, data }),
};
