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
    user_id?:     number;
  }) =>
    prisma.questionComment.create({
      data: {
        question_id:  data.question_id,
        comment_text: data.comment_text,
        guest_name:   data.guest_name ?? null,
        parent_id:    data.parent_id ?? null,
        image_url:    data.image_url ?? null,
        user_id:      data.user_id ?? null,
      },
      include: {
        user:    { select: { id: true, name: true } },
        replies: true,
      },
    }),

  deleteComment: (id: number, guestName: string) =>
    prisma.questionComment.updateMany({
      where: { id, guest_name: guestName, is_active: true },
      data:  { is_active: false },
    }),

  likeComment: (id: number) =>
    prisma.questionComment.update({
      where: { id },
      data:  { like_count: { increment: 1 } },
      select: { id: true, like_count: true },
    }),

  // ─── Question likes (toggle) ─────────────────────────────────────────────
  getQuestionLikeStatus: async (question_id: number, user_id: number) => {
    const row = await prisma.questionLike.findFirst({
      where:  { question_id, user_id, is_active: true },
      select: { id: true },
    });
    return { liked: !!row };
  },

  toggleQuestionLike: async (question_id: number, user_id: number) => {
    const existing = await prisma.questionLike.findFirst({
      where:  { question_id, user_id },
      select: { id: true, is_active: true },
    });
    if (existing) {
      await prisma.questionLike.update({
        where: { id: existing.id },
        data:  { is_active: !existing.is_active },
      });
    } else {
      await prisma.questionLike.create({
        data: { question_id, user_id, is_active: true },
      });
    }
    const liked = existing ? !existing.is_active : true;
    const count = await prisma.questionLike.count({ where: { question_id, is_active: true } });
    return { liked, count };
  },

  // SESSION TRACKING DISABLED — commented out to reduce DB CPU load.

  // getActiveSessionCount: () =>
  //   prisma.practiceSession.count({
  //     where: {
  //       ended_at:          null,
  //       last_heartbeat_at: { gte: new Date(Date.now() - 90_000) },
  //     },
  //   }),

  // startSession: (user_id: number) =>
  //   prisma.practiceSession.create({ data: { user_id }, select: { id: true } }),

  // recordSessionTime: async (session_id: number, user_id: number, seconds: number, end: boolean) => {
  //   if (seconds <= 0 && !end) return;
  //   const today = new Date();
  //   today.setUTCHours(0, 0, 0, 0);
  //   const ops: Promise<unknown>[] = [
  //     prisma.practiceSession.update({
  //       where: { id: session_id },
  //       data:  {
  //         ...(seconds > 0 ? { total_seconds: { increment: seconds } } : {}),
  //         ...(end          ? { ended_at: new Date() }                 : {}),
  //       },
  //     }),
  //   ];
  //   if (seconds > 0) {
  //     ops.push(
  //       prisma.userDailyStat.upsert({
  //         where:  { user_id_date: { user_id, date: today } },
  //         create: { user_id, date: today, total_seconds: seconds },
  //         update: { total_seconds: { increment: seconds } },
  //       }),
  //       prisma.userOverallStat.upsert({
  //         where:  { user_id },
  //         create: { user_id, total_seconds: seconds },
  //         update: { total_seconds: { increment: seconds } },
  //       }),
  //     );
  //   }
  //   await Promise.all(ops);
  // },

  getUserStats: async (user_id: number) => {
    const [overall, contestsWon, contestsAttended] = await Promise.all([
      prisma.userOverallStat.findUnique({ where: { user_id } }),
      prisma.leaderboardSnapshot.count({ where: { user_id, rank: 1 } }),
      prisma.contestSubmission
        .groupBy({ by: ["contest_id"], where: { user_id } })
        .then((r) => r.length),
    ]);
    const questions = overall?.total_questions_attempted ?? 0;
    const nationwide_rank = questions > 0
      ? (await prisma.userOverallStat.count({
          where: { total_questions_attempted: { gt: questions } },
        })) + 1
      : null;
    return {
      total_seconds:             overall?.total_seconds ?? 0,
      total_questions_attempted: questions,
      contests_won:              contestsWon,
      contests_attended:         contestsAttended,
      nationwide_rank,
    };
  },

  // ─── Liked questions list ────────────────────────────────────────────────
  getLikedQuestions: (user_id: number) =>
    prisma.questionLike.findMany({
      where:   { user_id, is_active: true },
      orderBy: { created_at: "desc" },
      select: {
        created_at: true,
        question: {
          select: {
            id:                  true,
            question_text:       true,
            question_image_url:  true,
            answer_text:         true,
            answer_image_url:    true,
            chapter:          { select: { name: true } },
            subtopic:         { select: { name: true } },
            syllabus:         { select: { title: true } },
            mark:             { select: { value: true } },
            difficulty_level: { select: { level: true } },
            question_type:    { select: { name: true } },
          },
        },
      },
    }),

  // ─── User comments list ──────────────────────────────────────────────────
  getUserComments: (user_id: number) =>
    prisma.questionComment.findMany({
      where:   { user_id, is_active: true },
      orderBy: { created_at: "desc" },
      select: {
        id:           true,
        comment_text: true,
        image_url:    true,
        like_count:   true,
        created_at:   true,
        question: {
          select: {
            id:                  true,
            question_text:       true,
            question_image_url:  true,
            answer_text:         true,
            answer_image_url:    true,
            chapter:          { select: { name: true } },
            subtopic:         { select: { name: true } },
            syllabus:         { select: { title: true } },
            mark:             { select: { value: true } },
            difficulty_level: { select: { level: true } },
            question_type:    { select: { name: true } },
          },
        },
      },
    }),

  // ─── Question views ──────────────────────────────────────────────────────
  getViewedIds: (user_id: number) =>
    prisma.questionView
      .findMany({ where: { user_id }, select: { question_id: true } })
      .then((rows) => rows.map((r) => r.question_id)),

  recordView: (user_id: number, question_id: number) =>
    prisma.questionView.upsert({
      where:  { user_id_question_id: { user_id, question_id } },
      create: { user_id, question_id },
      update: {},
    }),

  // ─── Reports ─────────────────────────────────────────────────────────────
  createReport: (data: {
    question_id:   number;
    report_type:   string;
    report_reason: string;
    reported_by?:  number;
  }) =>
    prisma.questionReport.create({
      data: {
        question_id:   data.question_id,
        report_type:   data.report_type,
        report_reason: data.report_reason,
        reported_by:   data.reported_by ?? null,
      },
    }),
};
