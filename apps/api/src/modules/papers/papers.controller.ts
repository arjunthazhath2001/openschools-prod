import { type Request, type Response } from "express";
import { papersService }      from "./papers.service.js";
import {
  adminGenerateSchema,
  teacherOrderSchema,
  teacherGenerateSchema,
} from "./papers.schema.js";

export const papersController = {
  // GET /papers/questions?syllabus_id=&unit_id=&chapter_id=
  getQuestions: async (req: Request, res: Response) => {
    const syllabus_id = req.query.syllabus_id ? Number(req.query.syllabus_id) : undefined;
    const unit_id     = req.query.unit_id     ? Number(req.query.unit_id)     : undefined;
    const chapter_id  = req.query.chapter_id  ? Number(req.query.chapter_id)  : undefined;
    const questions   = await papersService.getQuestions({ syllabus_id, unit_id, chapter_id });
    res.json(questions);
  },

  // GET /papers/pricing
  getPricing: async (_req: Request, res: Response) => {
    const pricing = await papersService.getPricing();
    res.json(pricing);
  },

  // POST /papers/admin/generate
  adminGenerate: async (req: Request, res: Response) => {
    const parsed = adminGenerateSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.issues }); return; }
    const result = await papersService.adminGenerate(parsed.data);
    res.json(result);
  },

  // POST /papers/teacher/order
  teacherOrder: async (req: Request, res: Response) => {
    const parsed = teacherOrderSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.issues }); return; }
    const result = await papersService.teacherCreateOrder(parsed.data);
    res.json(result);
  },

  // POST /papers/teacher/generate
  teacherGenerate: async (req: Request, res: Response) => {
    const parsed = teacherGenerateSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.issues }); return; }
    try {
      const result = await papersService.teacherGenerate(parsed.data);
      res.json(result);
    } catch (err: any) {
      const msg = err?.message ?? "Generation failed";
      if (msg.includes("signature") || msg.includes("purchase")) {
        res.status(400).json({ error: msg });
      } else {
        throw err;
      }
    }
  },

  // GET /papers/teacher/history?user_id=
  teacherHistory: async (req: Request, res: Response) => {
    const user_id = Number(req.query.user_id);
    if (!user_id) { res.status(400).json({ error: "user_id required" }); return; }
    const papers = await papersService.getTeacherHistory(user_id);
    res.json(papers);
  },
};
