import { prisma } from "@repo/database";

export const higherEducationRepository = {
  // ─── AFFILIATED UNIVERSITY ────────────────────────────────────────────────

  getUniversities: () => prisma.affiliatedUniversity.findMany(),

  getActiveUniversities: () =>
    prisma.affiliatedUniversity.findMany({ where: { is_active: true }, select: { id: true, name: true } }),

  createUniversity: (name: string) => prisma.affiliatedUniversity.create({ data: { name } }),

  updateUniversity: (id: number, data: any) => prisma.affiliatedUniversity.update({ where: { id }, data }),

  // ─── PROGRAM ─────────────────────────────────────────────────────────────

  getPrograms: () => prisma.program.findMany(),

  getActivePrograms: () =>
    prisma.program.findMany({ where: { is_active: true }, select: { id: true, name: true } }),

  createProgram: (name: string) => prisma.program.create({ data: { name } }),

  updateProgram: (id: number, data: any) => prisma.program.update({ where: { id }, data }),

  // ─── SPECIALIZATION ───────────────────────────────────────────────────────

  getSpecializations: (program_id?: number) =>
    program_id
      ? prisma.specialization.findMany({
          where: { program_id },
          include: { program: { select: { name: true } } },
        })
      : prisma.specialization.findMany({
          include: { program: { select: { name: true } } },
        }),

  getActiveSpecializations: (program_id?: number) =>
    program_id
      ? prisma.specialization.findMany({
          where: { is_active: true, program_id },
          select: { id: true, name: true, program_id: true },
        })
      : prisma.specialization.findMany({
          where: { is_active: true },
          select: { id: true, name: true, program_id: true },
        }),

  createSpecialization: (name: string, program_id: number) =>
    prisma.specialization.create({
      data: { name, program_id },
      include: { program: { select: { name: true } } },
    }),

  updateSpecialization: (id: number, data: any) => prisma.specialization.update({ where: { id }, data }),

  // ─── SEMESTER ────────────────────────────────────────────────────────────

  getSemesters: () => prisma.semester.findMany({ orderBy: { number: "asc" } }),

  getActiveSemesters: () =>
    prisma.semester.findMany({ where: { is_active: true }, select: { id: true, number: true }, orderBy: { number: "asc" } }),

  createSemester: (number: number) => prisma.semester.create({ data: { number } }),

  updateSemester: (id: number, data: any) => prisma.semester.update({ where: { id }, data }),

  // ─── BULK UPLOAD helpers ──────────────────────────────────────────────────

  findOrCreateUniversity: async (name: string) => {
    const existing = await prisma.affiliatedUniversity.findFirst({ where: { name } });
    if (existing) return { record: existing, created: false };
    const record = await prisma.affiliatedUniversity.create({ data: { name } });
    return { record, created: true };
  },

  findOrCreateProgram: async (name: string) => {
    const existing = await prisma.program.findFirst({ where: { name } });
    if (existing) return { record: existing, created: false };
    const record = await prisma.program.create({ data: { name } });
    return { record, created: true };
  },

  findOrCreateSpecialization: async (name: string, program_id: number) => {
    const existing = await prisma.specialization.findFirst({ where: { name, program_id } });
    if (existing) return { record: existing, created: false };
    const record = await prisma.specialization.create({ data: { name, program_id } });
    return { record, created: true };
  },
};
