import type { Request, Response } from "express";
import { questionsService } from "./questions.service.js";
import {
  createModeSchema, updateModeSchema, modeIdParamSchema,
  batchQuerySchema, updateBatchSchema, batchIdParamSchema,
  questionQuerySchema, updateQuestionSchema, questionIdParamSchema,
} from "./questions.schema.js";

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

  // ─── Questions ────────────────────────────────────────────────────────────
  async getQuestions(req: Request, res: Response) {
    const filters = questionQuerySchema.parse(req.query);
    const data    = await questionsService.getQuestions(filters);
    res.json(data);
  },

  async updateQuestion(req: Request, res: Response) {
    const { id } = questionIdParamSchema.parse(req.params);
    const data   = updateQuestionSchema.parse(req.body);
    const result = await questionsService.updateQuestion(id, data);
    res.json(result);
  },
};
