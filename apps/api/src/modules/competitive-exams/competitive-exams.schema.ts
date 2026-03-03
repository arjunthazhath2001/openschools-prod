import { z } from "zod";

export const createExamSchema  = z.object({ name: z.string().min(1) });
export const updateExamSchema  = z.object({ name: z.string().min(1).optional(), is_active: z.boolean().optional() });
export const examIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

// Exam Levels
export const createLevelSchema = z.object({
  competitive_exam_id: z.number().int().positive(),
  name: z.string().min(1),
});
export const updateLevelSchema = z.object({
  name: z.string().min(1).optional(),
  is_active: z.boolean().optional(),
});
export const levelIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

// Exam Papers
export const createPaperSchema = z.object({
  competitive_exam_id: z.number().int().positive(),
  exam_level_id: z.number().int().positive().optional(),
  name: z.string().min(1),
});
export const updatePaperSchema = z.object({
  name: z.string().min(1).optional(),
  is_active: z.boolean().optional(),
});
export const paperIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
