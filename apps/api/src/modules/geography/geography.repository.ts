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
    })
};