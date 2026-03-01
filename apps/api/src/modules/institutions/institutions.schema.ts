import { z } from "zod";

// ─── INSTITUTION ──────────────────────────────────────────────────────────────

export const createInstitutionSchema = z.object({ name: z.string().min(1) });
export const updateInstitutionSchema = z.object({
  name: z.string().min(1).optional(),
  is_active: z.boolean().optional(),
});
export const institutionIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

// ─── BOARD ───────────────────────────────────────────────────────────────────

export const createBoardSchema = z.object({ name: z.string().min(1) });
export const updateBoardSchema = z.object({
  name: z.string().min(1).optional(),
  is_active: z.boolean().optional(),
});
export const boardIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

// ─── GRADE ───────────────────────────────────────────────────────────────────

export const createGradeSchema = z.object({ name: z.string().min(1) });
export const updateGradeSchema = z.object({
  name: z.string().min(1).optional(),
  is_active: z.boolean().optional(),
});
export const gradeIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

// ─── SCHOOL ──────────────────────────────────────────────────────────────────

export const createSchoolSchema = z.object({
  name: z.string().min(1),
  board_id: z.number().int().positive(),
  district_id: z.number().int().positive(),
});
export const updateSchoolSchema = z.object({
  name: z.string().min(1).optional(),
  board_id: z.number().int().positive().optional(),
  district_id: z.number().int().positive().optional(),
  is_active: z.boolean().optional(),
});
export const schoolIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
export const schoolQuerySchema = z.object({
  board_id:    z.coerce.number().int().positive().optional(),
  district_id: z.coerce.number().int().positive().optional(),
  state_id:    z.coerce.number().int().positive().optional(),
  country_id:  z.coerce.number().int().positive().optional(),
  search:      z.string().min(1).optional(),
});
