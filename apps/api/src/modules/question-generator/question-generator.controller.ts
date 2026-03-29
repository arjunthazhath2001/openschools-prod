import type { Request, Response } from "express";
import { z } from "zod";
import { questionGeneratorService } from "./question-generator.service.js";
import { cacheDelPattern } from "../../config/redis.js";

const generateSchema = z.object({
  syllabus_id:         z.number().int().positive(),
  chapter_id:          z.number().int().positive(),
  subtopic_ids:        z.array(z.number().int().positive()).min(1),
  mark_ids:            z.array(z.number().int().positive()).min(1),
  difficulty_level_ids: z.array(z.number().int().positive()).min(1),
  mode_id:             z.number().int().positive(),
  count:               z.number().int().min(1).max(50),
  question_type_ids:   z.array(z.number().int().positive()).min(1).optional(),
  exam_track:          z.enum(["BASIC", "STANDARD"]).nullable().optional(),
  is_competency_based: z.boolean().optional(),
});

const batchIdSchema     = z.object({ batch_id: z.coerce.number().int().positive() });
const questionIdSchema  = z.object({ id: z.coerce.number().int().positive() });

export const questionGeneratorController = {
  async generate(req: Request, res: Response) {
    try {
      const params = generateSchema.parse(req.body);
      const result = await questionGeneratorService.generate(params);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ message: err?.message ?? "Generation failed" });
    }
  },

  async getPendingQuestions(req: Request, res: Response) {
    try {
      const { batch_id } = batchIdSchema.parse(req.query);
      const data         = await questionGeneratorService.getPendingQuestions(batch_id);
      res.json(data);
    } catch (err: any) {
      res.status(400).json({ message: err?.message ?? "Failed" });
    }
  },

  async approveQuestion(req: Request, res: Response) {
    try {
      const { id } = questionIdSchema.parse(req.params);
      const result = await questionGeneratorService.approveQuestion(id);
      await cacheDelPattern("q:*");
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ message: err?.message ?? "Failed" });
    }
  },

  async rejectQuestion(req: Request, res: Response) {
    try {
      const { id } = questionIdSchema.parse(req.params);
      const result = await questionGeneratorService.rejectQuestion(id);
      await cacheDelPattern("q:*");
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ message: err?.message ?? "Failed" });
    }
  },
};
