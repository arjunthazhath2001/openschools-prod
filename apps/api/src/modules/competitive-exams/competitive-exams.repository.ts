import { prisma } from "@repo/database";

export const competitiveExamsRepository = {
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
};
