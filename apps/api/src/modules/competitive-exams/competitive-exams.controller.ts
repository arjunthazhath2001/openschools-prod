import type { Request, Response } from "express";
import * as XLSX from "xlsx";
import { competitiveExamsService } from "./competitive-exams.service.js";
import {
  createExamSchema, updateExamSchema, examIdParamSchema,
  createLevelSchema, updateLevelSchema, levelIdParamSchema,
  createPaperSchema, updatePaperSchema, paperIdParamSchema,
} from "./competitive-exams.schema.js";

export const competitiveExamsController = {
  // ── Exams ──────────────────────────────────────────────────────────────────
  async getAdminExams(_req: Request, res: Response) {
    const data = await competitiveExamsService.getAdminExams();
    res.json(data);
  },

  async getPublicExams(_req: Request, res: Response) {
    const data = await competitiveExamsService.getPublicExams();
    res.json(data);
  },

  async createExam(req: Request, res: Response) {
    const { name } = createExamSchema.parse(req.body);
    const result = await competitiveExamsService.createExam(name);
    res.status(201).json(result);
  },

  async updateExam(req: Request, res: Response) {
    const { id } = examIdParamSchema.parse(req.params);
    const data   = updateExamSchema.parse(req.body);
    const result = await competitiveExamsService.updateExam(id, data);
    res.json(result);
  },

  async bulkUpload(req: Request, res: Response) {
    try {
      const file = (req as any).file as { buffer: Buffer } | undefined;
      if (!file) { res.status(400).json({ message: "No file uploaded" }); return; }

      const workbook  = XLSX.read(file.buffer, { type: "buffer" });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) { res.status(400).json({ message: "Excel file is empty" }); return; }

      const raw: any[] = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]!);
      if (raw.length === 0) { res.status(400).json({ message: "Sheet has no rows" }); return; }

      const rows = raw.map((row) => {
        const n: Record<string, string> = {};
        for (const key of Object.keys(row)) {
          n[key.toLowerCase().trim()] = String(row[key] ?? "").trim();
        }
        return { exam: n["exam"] ?? "" };
      });

      const stats = await competitiveExamsService.bulkUpload(rows);
      res.json({ message: "Bulk upload complete", stats });
    } catch (err: any) {
      res.status(500).json({ message: err?.message ?? "Bulk upload failed" });
    }
  },

  // ── Levels ─────────────────────────────────────────────────────────────────
  async getAdminLevels(_req: Request, res: Response) {
    const data = await competitiveExamsService.getAdminLevels();
    res.json(data);
  },

  async getPublicLevels(req: Request, res: Response) {
    const exam_id = Number(req.query["exam_id"]);
    if (!exam_id || isNaN(exam_id)) { res.status(400).json({ message: "exam_id required" }); return; }
    const data = await competitiveExamsService.getPublicLevels(exam_id);
    res.json(data);
  },

  async createLevel(req: Request, res: Response) {
    const { competitive_exam_id, name } = createLevelSchema.parse(req.body);
    const result = await competitiveExamsService.createLevel(competitive_exam_id, name);
    res.status(201).json(result);
  },

  async updateLevel(req: Request, res: Response) {
    const { id } = levelIdParamSchema.parse(req.params);
    const data   = updateLevelSchema.parse(req.body);
    const result = await competitiveExamsService.updateLevel(id, data);
    res.json(result);
  },

  async bulkUploadLevels(req: Request, res: Response) {
    try {
      const file = (req as any).file as { buffer: Buffer } | undefined;
      if (!file) { res.status(400).json({ message: "No file uploaded" }); return; }

      const workbook  = XLSX.read(file.buffer, { type: "buffer" });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) { res.status(400).json({ message: "Excel file is empty" }); return; }

      const raw: any[] = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]!);
      if (raw.length === 0) { res.status(400).json({ message: "Sheet has no rows" }); return; }

      const rows = raw.map((row) => {
        const n: Record<string, string> = {};
        for (const key of Object.keys(row)) {
          n[key.toLowerCase().trim()] = String(row[key] ?? "").trim();
        }
        return { exam: n["exam"] ?? "", level: n["level"] ?? "" };
      });

      const stats = await competitiveExamsService.bulkUploadLevels(rows);
      res.json({ message: "Bulk upload complete", stats });
    } catch (err: any) {
      res.status(500).json({ message: err?.message ?? "Bulk upload failed" });
    }
  },

  // ── Papers ─────────────────────────────────────────────────────────────────
  async getAdminPapers(_req: Request, res: Response) {
    const data = await competitiveExamsService.getAdminPapers();
    res.json(data);
  },

  async getPublicPapers(req: Request, res: Response) {
    const exam_id  = Number(req.query["exam_id"]);
    const level_id = req.query["level_id"] ? Number(req.query["level_id"]) : undefined;
    if (!exam_id || isNaN(exam_id)) { res.status(400).json({ message: "exam_id required" }); return; }
    const data = await competitiveExamsService.getPublicPapers(exam_id, level_id);
    res.json(data);
  },

  async createPaper(req: Request, res: Response) {
    const { competitive_exam_id, name, exam_level_id } = createPaperSchema.parse(req.body);
    const result = await competitiveExamsService.createPaper(competitive_exam_id, name, exam_level_id);
    res.status(201).json(result);
  },

  async updatePaper(req: Request, res: Response) {
    const { id } = paperIdParamSchema.parse(req.params);
    const data   = updatePaperSchema.parse(req.body);
    const result = await competitiveExamsService.updatePaper(id, data);
    res.json(result);
  },

  async bulkUploadPapers(req: Request, res: Response) {
    try {
      const file = (req as any).file as { buffer: Buffer } | undefined;
      if (!file) { res.status(400).json({ message: "No file uploaded" }); return; }

      const workbook  = XLSX.read(file.buffer, { type: "buffer" });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) { res.status(400).json({ message: "Excel file is empty" }); return; }

      const raw: any[] = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]!);
      if (raw.length === 0) { res.status(400).json({ message: "Sheet has no rows" }); return; }

      const rows = raw.map((row) => {
        const n: Record<string, string> = {};
        for (const key of Object.keys(row)) {
          n[key.toLowerCase().trim()] = String(row[key] ?? "").trim();
        }
        return { exam: n["exam"] ?? "", level: n["level"] ?? "", paper: n["paper"] ?? "" };
      });

      const stats = await competitiveExamsService.bulkUploadPapers(rows);
      res.json({ message: "Bulk upload complete", stats });
    } catch (err: any) {
      res.status(500).json({ message: err?.message ?? "Bulk upload failed" });
    }
  },
};
