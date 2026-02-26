import { prisma } from "@repo/database";

export const languagesRepository = {
  getAll:    () => prisma.language.findMany({ orderBy: { name: "asc" } }),
  getActive: () => prisma.language.findMany({ where: { is_active: true }, orderBy: { name: "asc" } }),
  create:    (data: { name: string; native_name: string; code: string }) =>
    prisma.language.create({ data }),
  update:    (id: number, data: any) => prisma.language.update({ where: { id }, data }),
};
