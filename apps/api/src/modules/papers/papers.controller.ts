import fs                       from "fs";
import path                     from "path";
import { type Request, type Response } from "express";
import { papersService }      from "./papers.service.js";
import { papersRepository }  from "./papers.repository.js";
import {
  adminGenerateSchema,
  adminAutoGenerateSchema,
  marketingGenerateSchema,
  teacherOrderSchema,
  teacherGenerateSchema,
  teacherAutoOrderSchema,
  teacherAutoGenerateSchema,
  teacherFreeGenerateSchema,
  teacherAutoFreeGenerateSchema,
  adminMarketingByMarkSchema,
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

  // GET /papers/teacher/download/:paper_id?user_id=&type=question|answer_key
  teacherDownload: async (req: Request, res: Response) => {
    const paper_id = Number(req.params.paper_id);
    const user_id  = Number(req.query.user_id);
    const type     = req.query.type === "answer_key" ? "answer_key" : "question";
    if (!paper_id || !user_id) { res.status(400).json({ error: "paper_id and user_id required" }); return; }
    try {
      const filepath = await papersService.getTeacherPdfPath(paper_id, user_id, type);
      if (!fs.existsSync(filepath)) { res.status(404).json({ error: "File not found" }); return; }
      const filename = path.basename(filepath);
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      fs.createReadStream(filepath).pipe(res);
    } catch (err: any) {
      res.status(404).json({ error: err?.message ?? "Not found" });
    }
  },

  // GET /papers/practice-questions?syllabus_id=&unit_id=&chapter_id=
  getPracticeQuestions: async (req: Request, res: Response) => {
    const syllabus_id = req.query.syllabus_id ? Number(req.query.syllabus_id) : undefined;
    const unit_id     = req.query.unit_id     ? Number(req.query.unit_id)     : undefined;
    const chapter_id  = req.query.chapter_id  ? Number(req.query.chapter_id)  : undefined;
    try {
      const questions = await papersService.getPracticeQuestions({ syllabus_id, unit_id, chapter_id });
      res.json(questions);
    } catch (err: any) {
      console.error("[getPracticeQuestions]", err);
      res.status(500).json({ error: err?.message ?? "Failed to fetch questions" });
    }
  },

  // POST /papers/marketing/generate
  marketingGenerate: async (req: Request, res: Response) => {
    const parsed = marketingGenerateSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.issues }); return; }
    try {
      const result = await papersService.marketingGenerate(parsed.data);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err?.message ?? "Generation failed" });
    }
  },

  // GET /papers/marketing/:token
  getMarketingPaper: async (req: Request, res: Response) => {
    const token = String(req.params.token);
    try {
      const paper = await papersService.getMarketingPaper(token);
      res.json(paper);
    } catch {
      res.status(404).json({ error: "Paper not found" });
    }
  },

  // GET /papers/marketing/:token/pdf
  downloadMarketingPdf: async (req: Request, res: Response) => {
    const token = String(req.params.token);
    const paper = await papersService.getMarketingPaper(token).catch(() => null);
    if (!paper) { res.status(404).json({ error: "Paper not found" }); return; }
    const record = await papersRepository.getMarketingPaper(token);
    if (!record || !record.pdf_path || record.pdf_path === "pending" || !fs.existsSync(record.pdf_path)) {
      res.status(404).json({ error: "PDF not found" }); return;
    }
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="marketing_paper.pdf"`);
    fs.createReadStream(record.pdf_path).pipe(res);
  },

  // GET /papers/marketing/list
  listMarketingPapers: async (_req: Request, res: Response) => {
    const papers = await papersService.listMarketingPapers();
    res.json(papers);
  },

  // GET /papers/auto/counts?syllabus_id=&teacher_id=&include_used=
  getAutoCounts: async (req: Request, res: Response) => {
    const syllabus_id  = Number(req.query.syllabus_id);
    const teacher_id   = req.query.teacher_id   ? Number(req.query.teacher_id) : undefined;
    const include_used = req.query.include_used === "true";
    if (!syllabus_id) { res.status(400).json({ error: "syllabus_id required" }); return; }
    const counts = await papersService.getAutoCounts(syllabus_id, teacher_id, include_used);
    res.json(counts);
  },

  // GET /papers/teacher/used-ids?teacher_id=&syllabus_id=
  getTeacherUsedIds: async (req: Request, res: Response) => {
    const teacher_id  = Number(req.query.teacher_id);
    const syllabus_id = req.query.syllabus_id ? Number(req.query.syllabus_id) : undefined;
    if (!teacher_id) { res.status(400).json({ error: "teacher_id required" }); return; }
    const ids = await papersRepository.getUsedQuestionIds(teacher_id, syllabus_id);
    res.json(ids);
  },

  // POST /papers/admin/auto-generate
  adminAutoGenerate: async (req: Request, res: Response) => {
    const parsed = adminAutoGenerateSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.issues }); return; }
    try {
      const result = await papersService.adminAutoGenerate(parsed.data);
      res.json(result);
    } catch (err: any) {
      res.status(400).json({ error: err?.message ?? "Generation failed" });
    }
  },

  // POST /papers/teacher/auto-order
  teacherAutoOrder: async (req: Request, res: Response) => {
    const parsed = teacherAutoOrderSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.issues }); return; }
    const result = await papersService.teacherAutoOrder(parsed.data);
    res.json(result);
  },

  // POST /papers/teacher/auto-generate
  teacherAutoGenerate: async (req: Request, res: Response) => {
    const parsed = teacherAutoGenerateSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.issues }); return; }
    try {
      const result = await papersService.teacherAutoGenerate(parsed.data);
      res.json(result);
    } catch (err: any) {
      const msg = err?.message ?? "Generation failed";
      if (msg.includes("signature") || msg.includes("purchase") || msg.includes("available")) {
        res.status(400).json({ error: msg });
      } else {
        throw err;
      }
    }
  },

  // POST /papers/teacher/free-generate
  teacherFreeGenerate: async (req: Request, res: Response) => {
    const parsed = teacherFreeGenerateSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.issues }); return; }
    try {
      const result = await papersService.teacherFreeGenerate(parsed.data);
      res.json(result);
    } catch (err: any) {
      const msg = err?.message ?? "Generation failed";
      if (msg === "Free paper already used") {
        res.status(403).json({ error: msg });
      } else {
        throw err;
      }
    }
  },

  // POST /papers/admin/marketing/generate-by-mark
  adminMarketingGenerateByMark: async (req: Request, res: Response) => {
    const parsed = adminMarketingByMarkSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.issues }); return; }
    try {
      const result = await papersService.adminMarketingGenerateByMark(parsed.data);
      res.json(result);
    } catch (err: any) {
      res.status(400).json({ error: err?.message ?? "Generation failed" });
    }
  },

  // POST /papers/teacher/auto-free-generate
  teacherAutoFreeGenerate: async (req: Request, res: Response) => {
    const parsed = teacherAutoFreeGenerateSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.issues }); return; }
    try {
      const result = await papersService.teacherAutoFreeGenerate(parsed.data);
      res.json(result);
    } catch (err: any) {
      const msg = err?.message ?? "Generation failed";
      if (msg === "Free paper already used" || msg.includes("available") || msg.includes("requested")) {
        res.status(msg === "Free paper already used" ? 403 : 400).json({ error: msg });
      } else {
        throw err;
      }
    }
  },
};
