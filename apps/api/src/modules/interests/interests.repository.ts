import { prisma } from "@repo/database";

export const interestsRepository = {
  register: (user_id: number, syllabus_id: number) =>
    prisma.subjectInterest.upsert({
      where: { user_id_syllabus_id: { user_id, syllabus_id } },
      create: { user_id, syllabus_id },
      update: {},
    }),

  remove: (user_id: number, syllabus_id: number) =>
    prisma.subjectInterest.deleteMany({ where: { user_id, syllabus_id } }),

  getCount: (syllabus_id: number) =>
    prisma.subjectInterest.count({ where: { syllabus_id } }),

  hasInterest: async (user_id: number, syllabus_id: number) => {
    const row = await prisma.subjectInterest.findUnique({
      where: { user_id_syllabus_id: { user_id, syllabus_id } },
    });
    return row !== null;
  },

  adminGetAll: () =>
    prisma.subjectInterest.findMany({
      orderBy: { created_at: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true } },
        syllabus: { select: { id: true, title: true, container_slug: true } },
      },
    }),
};
