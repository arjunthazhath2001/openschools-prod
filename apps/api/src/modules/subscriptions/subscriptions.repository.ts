import Razorpay from "razorpay";
import { prisma } from "@repo/database";

const rzp = new Razorpay({
  key_id:     process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

export const subscriptionsRepository = {
  adminGetAll: () =>
    prisma.subscription.findMany({
      orderBy: { created_at: "desc" },
      select: {
        id:                  true,
        plan_type:           true,
        syllabus_id:         true,
        expiry_date:         true,
        is_active:           true,
        razorpay_order_id:   true,
        razorpay_payment_id: true,
        customer_phone:      true,
        created_at:          true,
        user:    { select: { id: true, name: true, email: true } },
        syllabus: { select: { id: true, title: true } },
      },
    }),

  getStatus: async (user_id: number) => {
    const user = await prisma.user.findUnique({
      where:  { id: user_id },
      select: { free_questions_used: true, role: true },
    });

    // Admins have unlimited access — treat as active ALL subscription
    if (user?.role === "ADMIN") {
      return {
        free_questions_used:     0,
        has_active_subscription: true,
        plan_type:               "ALL" as const,
        syllabus_id:             null,
        expiry_date:             null,
      };
    }

    const now = new Date();
    const sub = await prisma.subscription.findFirst({
      where: {
        user_id,
        is_active:   true,
        expiry_date: { gt: now },
      },
      select: { plan_type: true, syllabus_id: true, expiry_date: true },
      orderBy: { created_at: "desc" },
    });

    return {
      free_questions_used:   user?.free_questions_used ?? 0,
      has_active_subscription: !!sub,
      plan_type:   sub?.plan_type  ?? null,
      syllabus_id: sub?.syllabus_id ?? null,
      expiry_date: sub?.expiry_date ?? null,
    };
  },

  getUserSyllabi: (user_id: number) =>
    prisma.studentSyllabus.findMany({
      where:   { user_id },
      select:  { syllabus: { select: { id: true, title: true } } },
    }),

  createOrder: async (data: {
    user_id:     number;
    plan_type:   "SINGLE" | "ALL";
    syllabus_id: number | null;
  }) => {
    const amount = data.plan_type === "SINGLE" ? 22000 : 49900; // paise (SINGLE = ₹220, ALL = ₹499)
    const order  = await rzp.orders.create({
      amount,
      currency: "INR",
      receipt:  `rcpt_${data.user_id}_${Date.now()}`,
    });
    return { order_id: order.id, amount, currency: "INR", key_id: process.env.RAZORPAY_KEY_ID };
  },

  createSubscription: async (data: {
    user_id:             number;
    plan_type:           "SINGLE" | "ALL";
    syllabus_id:         number | null;
    razorpay_order_id:   string;
    razorpay_payment_id: string;
  }) => {
    const expiry_date = new Date();
    expiry_date.setFullYear(expiry_date.getFullYear() + 1);

    return prisma.subscription.create({
      data: {
        user_id:             data.user_id,
        plan_type:           data.plan_type,
        syllabus_id:         data.syllabus_id,
        expiry_date,
        is_active:           true,
        razorpay_order_id:   data.razorpay_order_id,
        razorpay_payment_id: data.razorpay_payment_id,
      },
    });
  },

  recordView: async (user_id: number, question_syllabus_id: number) => {
    const user = await prisma.user.findUnique({
      where:  { id: user_id },
      select: { free_questions_used: true, role: true },
    });

    // Admins bypass all restrictions
    if (user?.role === "ADMIN") return { allowed: true, questions_used: 0 };

    const current = user?.free_questions_used ?? 0;

    // Increment only if still within free limit
    if (current < 10) {
      await prisma.user.update({
        where: { id: user_id },
        data:  { free_questions_used: { increment: 1 } },
      });
    }

    const questions_used = Math.min(current + 1, 10);

    // Check subscription
    const now = new Date();
    const sub = await prisma.subscription.findFirst({
      where: { user_id, is_active: true, expiry_date: { gt: now } },
      select: { plan_type: true, syllabus_id: true },
      orderBy: { created_at: "desc" },
    });

    let allowed = false;
    if (questions_used < 10) {
      allowed = true;
    } else if (sub) {
      if (sub.plan_type === "ALL") {
        allowed = true;
      } else if (sub.plan_type === "SINGLE" && sub.syllabus_id === question_syllabus_id) {
        allowed = true;
      }
    }

    return { allowed, questions_used };
  },
};
