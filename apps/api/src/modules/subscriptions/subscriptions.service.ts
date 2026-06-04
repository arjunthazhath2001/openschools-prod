import crypto from "crypto";
import { subscriptionsRepository } from "./subscriptions.repository.js";

export const subscriptionsService = {
  getStatus:      (user_id: number) => subscriptionsRepository.getStatus(user_id),
  getUserSyllabi: (user_id: number) => subscriptionsRepository.getUserSyllabi(user_id),

  createOrder: (data: {
    user_id:       number;
    plan_type:     "SINGLE" | "BUNDLE";
    syllabus_id:   number | null;
    syllabus_ids?: number[];
  }) => subscriptionsRepository.createOrder(data),

  verify: async (data: {
    user_id:             number;
    razorpay_order_id:   string;
    razorpay_payment_id: string;
    razorpay_signature:  string;
    plan_type:           "SINGLE" | "BUNDLE";
    syllabus_id:         number | null;
    syllabus_ids?:       number[];
  }) => {
    // Razorpay sends signature = HMAC-SHA256(order_id + "|" + payment_id, secret_key).
    // We recompute it server-side with our secret key. Matching signatures prove the
    // payment genuinely came from Razorpay — a client cannot forge this without knowing
    // the secret. Without this check, anyone could POST fake IDs to unlock a subscription.
    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(`${data.razorpay_order_id}|${data.razorpay_payment_id}`)
      .digest("hex");
    if (expected !== data.razorpay_signature) throw new Error("Invalid payment signature");

    if (data.plan_type === "BUNDLE" && data.syllabus_ids?.length) {
      return subscriptionsRepository.createBundleSubscriptions({
        user_id:             data.user_id,
        syllabus_ids:        data.syllabus_ids,
        razorpay_order_id:   data.razorpay_order_id,
        razorpay_payment_id: data.razorpay_payment_id,
      });
    }

    return [await subscriptionsRepository.createSubscription({
      user_id:             data.user_id,
      plan_type:           data.plan_type,
      syllabus_id:         data.syllabus_id,
      razorpay_order_id:   data.razorpay_order_id,
      razorpay_payment_id: data.razorpay_payment_id,
    })];
  },

  recordView: (user_id: number, question_syllabus_id: number) =>
    subscriptionsRepository.recordView(user_id, question_syllabus_id),
};
