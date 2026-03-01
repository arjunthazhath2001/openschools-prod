import { prisma } from "@repo/database";

const toSlug = (name: string) =>
  name.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");

export const institutionsRepository = {
  // ─── INSTITUTION ──────────────────────────────────────────────────────────────

  getInstitutions: () => prisma.institution.findMany(),

  getActiveInstitutions: () =>
    prisma.institution.findMany({ where: { is_active: true }, select: { id: true, name: true } }),

  createInstitution: (name: string) => prisma.institution.create({ data: { name } }),

  updateInstitution: (id: number, data: any) => prisma.institution.update({ where: { id }, data }),

  // ─── BOARD ───────────────────────────────────────────────────────────────────

  getBoards: () => prisma.board.findMany(),

  getActiveBoards: () =>
    prisma.board.findMany({ where: { is_active: true }, select: { id: true, name: true } }),

  createBoard: (name: string) => prisma.board.create({ data: { name, slug: toSlug(name) } }),

  updateBoard: (id: number, data: any) => prisma.board.update({ where: { id }, data }),

  // ─── GRADE ───────────────────────────────────────────────────────────────────

  getGrades: () => prisma.grade.findMany(),

  getActiveGrades: () =>
    prisma.grade.findMany({ where: { is_active: true }, select: { id: true, name: true } }),

  createGrade: (name: string) => prisma.grade.create({ data: { name, slug: toSlug(name) } }),

  updateGrade: (id: number, data: any) => prisma.grade.update({ where: { id }, data }),

  // ─── SCHOOL ──────────────────────────────────────────────────────────────────

  getSchools: (board_id?: number, district_id?: number, state_id?: number, country_id?: number, search?: string) => {
    const where: any = {};
    if (board_id)    where.board_id    = board_id;
    if (district_id) where.district_id = district_id;
    if (state_id && !district_id)   where.district = { state_id };
    if (country_id && !district_id) where.district = { ...(where.district ?? {}), state: { country_id } };
    if (search) where.name = { contains: search, mode: "insensitive" };
    return prisma.school.findMany({
      where,
      include: { board: { select: { name: true } }, district: { select: { name: true } } },
      orderBy: { name: "asc" },
      take: search ? 100 : undefined,
    });
  },

  getActiveSchools: (board_id?: number, district_id?: number, state_id?: number, country_id?: number) => {
    const where: any = { is_active: true };
    if (board_id)    where.board_id    = board_id;
    if (district_id) where.district_id = district_id;
    if (state_id && !district_id)   where.district = { state_id };
    if (country_id && !district_id) where.district = { ...(where.district ?? {}), state: { country_id } };
    return prisma.school.findMany({
      where,
      select: { id: true, name: true, board_id: true, district_id: true },
    });
  },

  createSchool: (name: string, board_id: number, district_id: number) =>
    prisma.school.create({
      data: { name, board_id, district_id },
      include: { board: { select: { name: true } }, district: { select: { name: true } } },
    }),

  updateSchool: (id: number, data: any) => prisma.school.update({ where: { id }, data }),

  // ─── SUGGEST / PENDING / APPROVE ─────────────────────────────────────────

  suggestSchool: (name: string, board_id: number, district_id: number) =>
    prisma.school.create({
      data: { name, board_id, district_id, is_verified: false },
      select: {
        id:       true,
        name:     true,
        board:    { select: { id: true, name: true } },
        district: { select: { id: true, name: true } },
      },
    }),

  getPendingSchools: () =>
    prisma.school.findMany({
      where:   { is_verified: false },
      include: { board: { select: { name: true } }, district: { select: { name: true } } },
      orderBy: { id: "desc" },
    }),

  approveSchool: (id: number) =>
    prisma.school.update({ where: { id }, data: { is_verified: true } }),

  // ─── BULK UPLOAD helpers ──────────────────────────────────────────────────

  findBoardById:   (id: number)   => prisma.board.findUnique({ where: { id } }),
  findBoardByName: (name: string) => prisma.board.findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
  }),

  findDistrictById:   (id: number)   => prisma.district.findUnique({ where: { id } }),
  findDistrictByName: (name: string) => prisma.district.findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
  }),

  findOrCreateSchool: async (name: string, board_id: number, district_id: number) => {
    const existing = await prisma.school.findFirst({ where: { name, board_id, district_id } });
    if (existing) return { record: existing, created: false };
    const record = await prisma.school.create({ data: { name, board_id, district_id } });
    return { record, created: true };
  },
};
