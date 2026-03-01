import { prisma } from "@repo/database";

export const geographyRepository = {
  getCountries: () => prisma.country.findMany(),

  getActiveCountries: () =>
    prisma.country.findMany({
      where: { is_active: true },
      select: { id: true, name: true }
    }),

  createCountry: (name: string) =>
    prisma.country.create({
      data: { name }
    }),

  updateCountry: (id: number, data: any) =>
    prisma.country.update({
      where: { id },
      data
    }),

  // ─── STATE ───────────────────────────────────────────────────────────────

  getStates: (country_id?: number) =>
    country_id
      ? prisma.state.findMany({ where: { country_id } })
      : prisma.state.findMany(),

  getActiveStates: (country_id?: number) =>
    country_id
      ? prisma.state.findMany({ where: { is_active: true, country_id }, select: { id: true, name: true, country_id: true } })
      : prisma.state.findMany({ where: { is_active: true }, select: { id: true, name: true, country_id: true } }),

  createState: (country_id: number, name: string) =>
    prisma.state.create({
      data: { country_id, name },
    }),

  updateState: (id: number, data: any) =>
    prisma.state.update({
      where: { id },
      data,
    }),

  // ─── DISTRICT ────────────────────────────────────────────────────────────

  getDistricts: (state_id?: number, search?: string, limit?: number) =>
    prisma.district.findMany({
      where: {
        ...(state_id !== undefined ? { state_id } : {}),
        ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
      },
      orderBy: { name: "asc" },
      ...(limit !== undefined ? { take: limit } : {}),
    }),

  getActiveDistricts: (state_id?: number) =>
    state_id
      ? prisma.district.findMany({ where: { is_active: true, state_id }, select: { id: true, name: true, state_id: true } })
      : prisma.district.findMany({ where: { is_active: true }, select: { id: true, name: true, state_id: true } }),

  createDistrict: (state_id: number, name: string) =>
    prisma.district.create({
      data: { state_id, name },
    }),

  updateDistrict: (id: number, data: any) =>
    prisma.district.update({
      where: { id },
      data,
    }),

  // ─── SCHOOLS (public search) ──────────────────────────────────────────────

  searchPublicSchools: (search: string, limit: number) =>
    prisma.school.findMany({
      where: {
        is_active:   true,
        is_verified: true,
        name: { contains: search, mode: "insensitive" },
      },
      select: {
        id: true,
        name: true,
        board: { select: { id: true, name: true } },
        district: { select: { id: true, name: true } },
      },
      orderBy: { name: "asc" },
      take: limit,
    }),

  // ─── CASCADE helpers ──────────────────────────────────────────────────────

  cascadeStatesByCountry: (country_id: number, is_active: boolean) =>
    prisma.state.updateMany({
      where: { country_id },
      data: { is_active },
    }),

  cascadeDistrictsByCountry: (country_id: number, is_active: boolean) =>
    prisma.district.updateMany({
      where: { state: { country_id } },
      data: { is_active },
    }),

  cascadeDistrictsByState: (state_id: number, is_active: boolean) =>
    prisma.district.updateMany({
      where: { state_id },
      data: { is_active },
    }),

  // ─── BULK UPLOAD helpers ──────────────────────────────────────────────────

  findOrCreateCountry: async (name: string) => {
    const existing = await prisma.country.findFirst({ where: { name } });
    if (existing) return { record: existing, created: false };
    const record = await prisma.country.create({ data: { name } });
    return { record, created: true };
  },

  findOrCreateState: async (country_id: number, name: string) => {
    const existing = await prisma.state.findFirst({ where: { country_id, name } });
    if (existing) return { record: existing, created: false };
    const record = await prisma.state.create({ data: { country_id, name } });
    return { record, created: true };
  },

  findOrCreateDistrict: async (state_id: number, name: string) => {
    const existing = await prisma.district.findFirst({ where: { state_id, name } });
    if (existing) return { record: existing, created: false };
    const record = await prisma.district.create({ data: { state_id, name } });
    return { record, created: true };
  },
};