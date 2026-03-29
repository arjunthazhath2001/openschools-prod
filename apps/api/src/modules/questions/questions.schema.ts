import { z } from "zod";

const QuestionModeEnum = z.enum(["PRACTICE", "CONTEST", "PAPER"]);

// ─── Question Modes ───────────────────────────────────────────────────────────
export const createModeSchema  = z.object({ name: QuestionModeEnum });
export const updateModeSchema  = z.object({ name: QuestionModeEnum.optional(), is_active: z.boolean().optional() });
export const modeIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

// ─── Question Types ───────────────────────────────────────────────────────────
export const createTypeSchema  = z.object({ syllabus_id: z.number().int().positive(), name: z.string().min(1) });
export const updateTypeSchema  = z.object({ name: z.string().min(1).optional(), is_active: z.boolean().optional() });
export const typeIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
export const typeQuerySchema   = z.object({
  syllabus_id: z.coerce.number().int().positive().optional(),
  unit_id:     z.coerce.number().int().positive().optional(),
  chapter_id:  z.coerce.number().int().positive().optional(),
});
export const availableMarksQuerySchema = z.object({
  syllabus_id: z.coerce.number().int().positive(),
  unit_id:     z.coerce.number().int().positive().optional(),
  chapter_id:  z.coerce.number().int().positive().optional(),
});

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
  batch_id:            z.coerce.number().int().positive().optional(),
  syllabus_id:         z.coerce.number().int().positive().optional(),
  unit_id:             z.coerce.number().int().positive().optional(),
  chapter_id:          z.coerce.number().int().positive().optional(),
  subtopic_id:         z.coerce.number().int().positive().optional(),
  mark_id:             z.coerce.number().int().positive().optional(),
  difficulty_level_id: z.coerce.number().int().positive().optional(),
  question_type_id:    z.coerce.number().int().positive().optional(),
  mode_id:             z.coerce.number().int().positive().optional(),
  is_approved:         z.coerce.boolean().optional(),
  is_active:           z.coerce.boolean().optional(),
  exam_track:          z.enum(["BASIC", "STANDARD"]).optional(),
  is_competency_based: z.coerce.boolean().optional(),
});
export const updateQuestionSchema  = z.object({
  is_approved: z.boolean().optional(),
  is_active:   z.boolean().optional(),
});
export const questionIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
