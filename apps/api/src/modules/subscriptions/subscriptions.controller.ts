import { type Request, type Response } from "express";
import { subscriptionsService } from "./subscriptions.service.js";
import { subscriptionsRepository } from "./subscriptions.repository.js";

export const subscriptionsController = {
  adminGetAll: async (_req: Request, res: Response) => {
    const rows = await subscriptionsRepository.adminGetAll();
    res.json(rows);
  },

  getStatus: async (req: Request, res: Response) => {
    const user_id = Number(req.query.user_id);
    if (!user_id) { res.status(400).json({ error: "user_id required" }); return; }
    const status = await subscriptionsService.getStatus(user_id);
    res.json(status);
  },

  getUserSyllabi: async (req: Request, res: Response) => {
    const user_id = Number(req.query.user_id);
    if (!user_id) { res.status(400).json({ error: "user_id required" }); return; }
    const rows = await subscriptionsService.getUserSyllabi(user_id);
    res.json(rows.map((r) => r.syllabus));
  },

  createOrder: async (req: Request, res: Response) => {
    const { user_id, plan_type, syllabus_id, syllabus_ids } = req.body as {
      user_id:       number;
      plan_type:     "SINGLE" | "BUNDLE";
      syllabus_id?:  number;
      syllabus_ids?: number[];
    };
    if (!user_id || !plan_type) { res.status(400).json({ error: "user_id and plan_type required" }); return; }
    if (plan_type === "BUNDLE" && (!syllabus_ids?.length)) {
      res.status(400).json({ error: "syllabus_ids required for BUNDLE plan" }); return;
    }
    const order = await subscriptionsService.createOrder({
      user_id,
      plan_type,
      syllabus_id:  syllabus_id ?? null,
      syllabus_ids: syllabus_ids ?? undefined,
    });
    res.json(order);
  },

  verify: async (req: Request, res: Response) => {
    const {
      user_id, razorpay_order_id, razorpay_payment_id, razorpay_signature,
      plan_type, syllabus_id, syllabus_ids,
    } = req.body as {
      user_id:             number;
      razorpay_order_id:   string;
      razorpay_payment_id: string;
      razorpay_signature:  string;
      plan_type:           "SINGLE" | "BUNDLE";
      syllabus_id?:        number;
      syllabus_ids?:       number[];
    };
    if (!user_id || !plan_type || !razorpay_order_id || !razorpay_payment_id) {
      res.status(400).json({ error: "Missing required fields" }); return;
    }
    const subs = await subscriptionsService.verify({
      user_id,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature: razorpay_signature ?? "",
      plan_type,
      syllabus_id:  syllabus_id ?? null,
      syllabus_ids: syllabus_ids ?? undefined,
    });
    res.json({ success: true, count: subs.length, expiry_date: subs[0]?.expiry_date });
  },

  recordView: async (req: Request, res: Response) => {
    const questionId = Number(req.params.questionId);
    const { user_id, syllabus_id } = req.body as { user_id: number; syllabus_id: number };
    if (!user_id || !questionId) { res.status(400).json({ error: "user_id and questionId required" }); return; }
    const result = await subscriptionsService.recordView(user_id, syllabus_id ?? 0);
    res.json(result);
  },
};
