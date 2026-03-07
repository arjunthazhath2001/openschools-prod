import Razorpay from "razorpay";
import { prisma } from "@repo/database";

const rzp = new Razorpay({
  key_id:     process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

export const papersRepository = {
  // ─── Questions for paper selection ──────────────────────────────────────────
  getPaperQuestions: (filters: {
    syllabus_id?: number;
    unit_id?:     number;
    chapter_id?:  number;
  }) => {
    const where: Record<string, unknown> = {
      is_approved: true,
      is_active:   true,
    };
    if (filters.syllabus_id !== undefined) where.syllabus_id = filters.syllabus_id;
    if (filters.unit_id     !== undefined) where.chapter     = { unit_id: filters.unit_id };
    if (filters.chapter_id  !== undefined) where.chapter_id  = filters.chapter_id;

    return prisma.question.findMany({
      where,
      orderBy: [{ chapter_id: "asc" }, { mark_id: "asc" }, { id: "asc" }],
      include: {
        chapter:          { select: { name: true } },
        subtopic:         { select: { name: true } },
        mark:             { select: { value: true } },
        difficulty_level: { select: { level: true } },
        question_type:    { select: { name: true } },
      },
    });
  },

  getQuestionsByIds: (ids: number[]) =>
    prisma.question.findMany({
      where: { id: { in: ids }, is_approved: true, is_active: true },
      include: {
        chapter:       { select: { name: true } },
        subtopic:      { select: { name: true } },
        mark:          { select: { value: true } },
        question_type: { select: { name: true } },
      },
    }),

  // ─── Pricing ────────────────────────────────────────────────────────────────
  getActivePricing: () =>
    prisma.pricingConfig.findFirst({ where: { is_active: true } }),

  // ─── Razorpay order ─────────────────────────────────────────────────────────
  createOrder: async (data: {
    user_id:      number;
    syllabus_id:  number;
    total_marks:  number;
    total_amount: number; // in rupees
  }) => {
    const amountPaise = Math.round(data.total_amount * 100);
    const order = await rzp.orders.create({
      amount:   amountPaise,
      currency: "INR",
      receipt:  `paper_${data.user_id}_${Date.now()}`,
    });

    const purchase = await prisma.purchase.create({
      data: {
        teacher_id:        data.user_id,
        syllabus_id:       data.syllabus_id,
        total_marks:       data.total_marks,
        total_amount:      data.total_amount,
        status:            "PENDING",
        razorpay_order_id: order.id,
      },
    });

    return {
      purchase_id: purchase.id,
      order_id:    order.id,
      amount:      amountPaise,
      currency:    "INR",
      key_id:      process.env.RAZORPAY_KEY_ID,
    };
  },

  // ─── Mark purchase as paid, save generated paper record ───────────────────
  completePurchase: async (data: {
    purchase_id:         number;
    user_id:             number;
    syllabus_id:         number;
    question_pdf_url:    string;
    answer_key_pdf_url:  string;
  }) => {
    const [, paper] = await prisma.$transaction([
      prisma.purchase.update({
        where: { id: data.purchase_id },
        data:  { status: "PAID" },
      }),
      prisma.generatedPaper.create({
        data: {
          teacher_id:         data.user_id,
          syllabus_id:        data.syllabus_id,
          purchase_id:        data.purchase_id,
          question_pdf_url:   data.question_pdf_url,
          answer_key_pdf_url: data.answer_key_pdf_url,
        },
      }),
    ]);
    return paper;
  },

  // ─── Teacher paper history ───────────────────────────────────────────────────
  getTeacherPapers: (teacher_id: number) =>
    prisma.generatedPaper.findMany({
      where:   { teacher_id },
      orderBy: { id: "desc" },
      include: {
        syllabus: { select: { title: true } },
        purchase: { select: { total_marks: true, total_amount: true } },
      },
    }),

  getPurchaseById: (id: number) => prisma.purchase.findUnique({ where: { id } }),

  // ─── Free paper: check + create ─────────────────────────────────────────────
  hasGeneratedPaper: (teacher_id: number) =>
    prisma.generatedPaper.count({ where: { teacher_id } }).then((c) => c > 0),

  createFreePurchase: (data: { user_id: number; syllabus_id: number; total_marks: number }) =>
    prisma.purchase.create({
      data: {
        teacher_id:        data.user_id,
        syllabus_id:       data.syllabus_id,
        total_marks:       data.total_marks,
        total_amount:      0,
        status:            "PAID",
        razorpay_order_id: "FREE",
      },
    }),

  // ─── Teacher question usage tracking ────────────────────────────────────────
  getUsedQuestionIds: async (teacher_id: number, syllabus_id?: number) => {
    const rows = await prisma.teacherQuestionUsage.findMany({
      where: syllabus_id !== undefined
        ? { teacher_id, question: { syllabus_id } }
        : { teacher_id },
      select: { question_id: true },
    });
    return rows.map((r) => r.question_id);
  },

  recordQuestionUsage: (teacher_id: number, paper_id: number, question_ids: number[]) =>
    prisma.teacherQuestionUsage.createMany({
      data:           question_ids.map((question_id) => ({ teacher_id, question_id, paper_id })),
      skipDuplicates: true,
    }),

  // ─── Auto-generate: available question counts per mark type ─────────────────
  getAutoCountsBySyllabus: async (syllabus_id: number, exclude_ids?: number[]) => {
    const allowedMarks = await prisma.syllabusAllowedMark.findMany({
      where:   { syllabus_id },
      include: { mark: { select: { id: true, value: true } } },
      orderBy: { id: "asc" },
    });
    return Promise.all(
      allowedMarks.map(async (am) => ({
        mark_id:    am.mark.id,
        mark_value: am.mark.value,
        available:  await prisma.question.count({
          where: {
            syllabus_id, is_approved: true, is_active: true, mark_id: am.mark.id,
            ...(exclude_ids?.length ? { id: { notIn: exclude_ids } } : {}),
          },
        }),
      }))
    );
  },

  // ─── Auto-generate: all questions for a given mark value (shuffle in service) ──
  getQuestionsByMarkValue: (syllabus_id: number, mark_value: number, exclude_ids?: number[]) =>
    prisma.question.findMany({
      where: {
        syllabus_id,
        is_approved: true,
        is_active:   true,
        mark:        { value: mark_value },
        ...(exclude_ids?.length ? { id: { notIn: exclude_ids } } : {}),
      },
      include: {
        chapter:       { select: { name: true } },
        subtopic:      { select: { name: true } },
        mark:          { select: { value: true } },
        question_type: { select: { name: true } },
      },
    }),

  // ─── Practice mode questions (for marketing paper selection) ────────────────
  getPracticeQuestions: (filters: {
    syllabus_id?: number;
    unit_id?:     number;
    chapter_id?:  number;
  }) => {
    const where: Record<string, unknown> = {
      is_approved: true,
      is_active:   true,
      mode:        { name: "PRACTICE" },
    };
    if (filters.syllabus_id !== undefined) where.syllabus_id = filters.syllabus_id;
    if (filters.unit_id     !== undefined) where.chapter     = { unit_id: filters.unit_id };
    if (filters.chapter_id  !== undefined) where.chapter_id  = filters.chapter_id;

    return prisma.question.findMany({
      where,
      orderBy: [{ chapter_id: "asc" }, { mark_id: "asc" }, { id: "asc" }],
      include: {
        chapter:          { select: { name: true } },
        subtopic:         { select: { name: true } },
        mark:             { select: { value: true } },
        difficulty_level: { select: { level: true } },
        question_type:    { select: { name: true } },
      },
    });
  },

  // ─── Marketing paper ─────────────────────────────────────────────────────────
  createMarketingPaper: async (data: {
    title:       string;
    subject:     string;
    class_name:  string;
    pdf_path:    string;
    question_ids: number[];
  }) => {
    return prisma.marketingPaper.create({
      data: {
        title:      data.title,
        subject:    data.subject,
        class_name: data.class_name,
        pdf_path:   data.pdf_path,
        questions: {
          create: data.question_ids.map((qid, i) => ({
            question_id: qid,
            position:    i + 1,
          })),
        },
      },
    });
  },

  getMarketingPaper: (token: string) =>
    prisma.marketingPaper.findUnique({
      where: { token },
      include: {
        questions: {
          orderBy: { position: "asc" },
          include: {
            question: {
              include: {
                chapter:          { select: { name: true } },
                subtopic:         { select: { name: true } },
                mark:             { select: { value: true } },
                difficulty_level: { select: { level: true } },
                question_type:    { select: { name: true } },
              },
            },
          },
        },
      },
    }),

  listMarketingPapers: () =>
    prisma.marketingPaper.findMany({
      orderBy: { created_at: "desc" },
      select: { id: true, token: true, title: true, subject: true, class_name: true, created_at: true },
    }),

  updateMarketingPaperPdfPath: (id: number, pdf_path: string) =>
    prisma.marketingPaper.update({ where: { id }, data: { pdf_path } }),
};
