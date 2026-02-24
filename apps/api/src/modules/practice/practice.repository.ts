import { prisma } from "@repo/database";

export const practiceRepository = {

  // ─── Likes ───────────────────────────────────────────────────────────────
  getLikeCount: (question_id: number) =>
    prisma.questionLike.count({ where: { question_id, is_active: true } }),

  // ─── Comments ────────────────────────────────────────────────────────────
  getComments: (question_id: number) =>
    prisma.questionComment.findMany({
      where: { question_id, parent_id: null, is_active: true },
      orderBy: { created_at: "asc" },
      include: {
        user:    { select: { id: true, name: true } },
        replies: {
          where: { is_active: true },
          orderBy: { created_at: "asc" },
          include: {
            user: { select: { id: true, name: true } },
            replies: {
              where: { is_active: true },
              orderBy: { created_at: "asc" },
              include: { user: { select: { id: true, name: true } } },
            },
          },
        },
      },
    }),

  getCommentCount: (question_id: number) =>
    prisma.questionComment.count({ where: { question_id, is_active: true } }),

  createComment: (data: {
    question_id:  number;
    comment_text: string;
    guest_name?:  string;
    parent_id?:   number;
    image_url?:   string;
  }) =>
    prisma.questionComment.create({
      data: {
        question_id:  data.question_id,
        comment_text: data.comment_text,
        guest_name:   data.guest_name ?? null,
        parent_id:    data.parent_id ?? null,
        image_url:    data.image_url ?? null,
      },
      include: {
        user:    { select: { id: true, name: true } },
        replies: true,
      },
    }),

  // ─── Reports ─────────────────────────────────────────────────────────────
  createReport: (data: {
    question_id:   number;
    report_type:   string;
    report_reason: string;
  }) =>
    prisma.questionReport.create({
      data: {
        question_id:   data.question_id,
        report_type:   data.report_type,
        report_reason: data.report_reason,
        reported_by:   1,
      },
    }),
};
