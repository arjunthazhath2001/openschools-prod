import { prisma } from "@repo/database";

const LIST_SELECT = {
  id: true, title: true, slug: true,
  excerpt: true, published: true,
  publishedAt: true, createdAt: true, updatedAt: true,
} as const;

export const blogRepository = {
  findAll: () =>
    prisma.blogPost.findMany({ orderBy: { createdAt: "desc" }, select: LIST_SELECT }),

  findPublished: () =>
    prisma.blogPost.findMany({
      where: { published: true },
      orderBy: { publishedAt: "desc" },
      select: LIST_SELECT,
    }),

  findById: (id: number) =>
    prisma.blogPost.findUnique({ where: { id } }),

  findBySlug: (slug: string) =>
    prisma.blogPost.findFirst({ where: { slug, published: true } }),

  create: (data: {
    title: string; slug: string; content: string;
    metaTitle: string; metaDescription: string; excerpt: string;
  }) => prisma.blogPost.create({ data, select: LIST_SELECT }),

  update: (id: number, data: any) =>
    prisma.blogPost.update({ where: { id }, data }),
};
