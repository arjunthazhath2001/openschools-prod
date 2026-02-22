import { z } from "zod";

const QuestionModeEnum = z.enum(["PRACTICE", "CONTEST", "PAPER"]);

// ─── Question Modes ───────────────────────────────────────────────────────────
export const createModeSchema  = z.object({ name: QuestionModeEnum });
export const updateModeSchema  = z.object({ name: QuestionModeEnum.optional(), is_active: z.boolean().optional() });
export const modeIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

// ─── Generation Batches ───────────────────────────────────────────────────────
export const batchQuerySchema  = z.object({
  syllabus_id: z.coerce.number().int().positive().optional(),
  mode_id:     z.coerce.number().int().positive().optional(),
  chapter_id:  z.coerce.number().int().positive().optional(),
});
export const updateBatchSchema  = z.object({ is_active: z.boolean() });
export const batchIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

// ─── Questions ────────────────────────────────────────────────────────────────
export const questionQuerySchema = z.object({
  batch_id:    z.coerce.number().int().positive().optional(),
  syllabus_id: z.coerce.number().int().positive().optional(),
  chapter_id:  z.coerce.number().int().positive().optional(),
  subtopic_id: z.coerce.number().int().positive().optional(),
});
export const updateQuestionSchema  = z.object({
  is_approved: z.boolean().optional(),
  is_active:   z.boolean().optional(),
});
export const questionIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
