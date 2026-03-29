import type { Request, Response } from "express";
import * as XLSX from "xlsx";
import { questionsService } from "./questions.service.js";
import { cacheGet, cacheSet, cacheDelPattern } from "../../config/redis.js";
import {
  createModeSchema, updateModeSchema, modeIdParamSchema,
  createTypeSchema, updateTypeSchema, typeIdParamSchema, typeQuerySchema,
  availableMarksQuerySchema,
  batchQuerySchema, updateBatchSchema, batchIdParamSchema,
  questionQuerySchema, updateQuestionSchema, questionIdParamSchema,
} from "./questions.schema.js";

function parseXlsx(req: Request): Record<string, unknown>[] {
  const file = (req as any).file as { buffer: Buffer } | undefined;
  if (!file) throw new Error("No file uploaded");
  const wb  = XLSX.read(file.buffer, { type: "buffer" });
  const sn  = wb.SheetNames[0];
  if (!sn) throw new Error("Excel file is empty");
  const raw: any[] = XLSX.utils.sheet_to_json(wb.Sheets[sn]!);
  if (raw.length === 0) throw new Error("Sheet has no rows");
  return raw.map((row) => {
    const n: Record<string, unknown> = {};
    for (const key of Object.keys(row)) {
      const v = row[key];
      n[key.toLowerCase().trim()] = typeof v === "string" ? v.trim() : v;
    }
    return n;
  });
}

export const questionsController = {
  // ─── Question Modes ───────────────────────────────────────────────────────
  async getModes(_req: Request, res: Response) {
    const data = await questionsService.getModes();
    res.json(data);
  },

  async createMode(req: Request, res: Response) {
    try {
      const { name } = createModeSchema.parse(req.body);
      const result   = await questionsService.createMode(name);
      res.status(201).json(result);
    } catch (err: any) { res.status(400).json({ message: err?.message ?? "Failed to create mode" }); }
  },

  async updateMode(req: Request, res: Response) {
    const { id } = modeIdParamSchema.parse(req.params);
    const data   = updateModeSchema.parse(req.body);
    const result = await questionsService.updateMode(id, data);
    res.json(result);
  },

  // ─── Question Types ───────────────────────────────────────────────────────
  async getTypes(req: Request, res: Response) {
    const filters = typeQuerySchema.parse(req.query);
    const data    = await questionsService.getTypes(filters);
    res.json(data);
  },

  async getAvailableTypes(req: Request, res: Response) {
    const filters = typeQuerySchema.parse(req.query);
    if (!filters.syllabus_id) { res.status(400).json({ message: "syllabus_id required" }); return; }
    const data = await questionsService.getAvailableTypes(filters as { syllabus_id: number; unit_id?: number; chapter_id?: number });
    res.json(data);
  },

  async getAvailableMarks(req: Request, res: Response) {
    const filters = availableMarksQuerySchema.parse(req.query);
    const data    = await questionsService.getAvailableMarks(filters);
    res.json(data);
  },

  async createType(req: Request, res: Response) {
    try {
      const { syllabus_id, name } = createTypeSchema.parse(req.body);
      const result = await questionsService.createType(syllabus_id, name);
      res.status(201).json(result);
    } catch (err: any) { res.status(400).json({ message: err?.message ?? "Failed to create type" }); }
  },

  async updateType(req: Request, res: Response) {
    const { id } = typeIdParamSchema.parse(req.params);
    const data   = updateTypeSchema.parse(req.body);
    const result = await questionsService.updateType(id, data);
    res.json(result);
  },

  async deleteType(req: Request, res: Response) {
    try {
      const { id } = typeIdParamSchema.parse(req.params);
      await questionsService.deleteType(id);
      res.json({ message: "Deleted" });
    } catch (err: any) { res.status(500).json({ message: err?.message ?? "Delete failed" }); }
  },

  async bulkUploadTypes(req: Request, res: Response) {
    try {
      const rows   = parseXlsx(req);
      const parsed = rows.map((r) => ({
        syllabus_id: Number(r["syllabus_id"] ?? 0),
        name:        String(r["name"]        ?? "").trim(),
      }));
      const stats = await questionsService.bulkUploadTypes(parsed);
      res.json({ message: "Bulk upload complete", stats });
    } catch (err: any) { res.status(500).json({ message: err?.message ?? "Bulk upload failed" }); }
  },

  // ─── Generation Batches ───────────────────────────────────────────────────
  async getBatches(req: Request, res: Response) {
    const filters = batchQuerySchema.parse(req.query);
    const data    = await questionsService.getBatches(filters);
    res.json(data);
  },

  async updateBatch(req: Request, res: Response) {
    const { id } = batchIdParamSchema.parse(req.params);
    const data   = updateBatchSchema.parse(req.body);
    const result = await questionsService.updateBatch(id, data);
    res.json(result);
  },

  async deleteBatch(req: Request, res: Response) {
    try {
      const { id } = batchIdParamSchema.parse(req.params);
      await questionsService.deleteBatch(id);
      res.json({ message: "Deleted" });
    } catch (err: any) { res.status(500).json({ message: err?.message ?? "Delete failed" }); }
  },

  // ─── Questions ────────────────────────────────────────────────────────────
  async getQuestion(req: Request, res: Response) {
    const { id } = questionIdParamSchema.parse(req.params);
    const data   = await questionsService.getQuestion(id);
    if (!data) { res.status(404).json({ message: "Question not found" }); return; }
    res.json(data);
  },

  async getQuestions(req: Request, res: Response) {
    const filters  = questionQuerySchema.parse(req.query);
    const cacheKey = `q:${JSON.stringify(filters)}`;

    const cached = await cacheGet(cacheKey);
    if (cached) { res.json(JSON.parse(cached)); return; }

    const data = await questionsService.getQuestions(filters);
    await cacheSet(cacheKey, JSON.stringify(data), 86400); // 24h TTL; LFU eviction keeps hot subjects in cache
    res.json(data);
  },

  async updateQuestion(req: Request, res: Response) {
    const { id } = questionIdParamSchema.parse(req.params);
    const data   = updateQuestionSchema.parse(req.body);
    const result = await questionsService.updateQuestion(id, data);
    // Invalidate all question list caches so admin changes are immediately visible.
    await cacheDelPattern("q:*");
    res.json(result);
  },

  async deleteQuestion(req: Request, res: Response) {
    try {
      const { id } = questionIdParamSchema.parse(req.params);
      await questionsService.deleteQuestion(id);
      await cacheDelPattern("q:*");
      res.json({ message: "Deleted" });
    } catch (err: any) { res.status(500).json({ message: err?.message ?? "Delete failed" }); }
  },

  async getSyllabusStats(_req: Request, res: Response) {
    const data = await questionsService.getSyllabusStats();
    res.json(data);
  },
};
