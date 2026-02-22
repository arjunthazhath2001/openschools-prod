import { z } from "zod";

// ─── AFFILIATED UNIVERSITY ─────────────────────────────────────────────────

export const createUniversitySchema     = z.object({ name: z.string().min(1) });
export const updateUniversitySchema     = z.object({ name: z.string().min(1).optional(), is_active: z.boolean().optional() });
export const universityIdParamSchema    = z.object({ id: z.coerce.number().int().positive() });

// ─── PROGRAM ──────────────────────────────────────────────────────────────

export const createProgramSchema        = z.object({ name: z.string().min(1) });
export const updateProgramSchema        = z.object({ name: z.string().min(1).optional(), is_active: z.boolean().optional() });
export const programIdParamSchema       = z.object({ id: z.coerce.number().int().positive() });

// ─── SPECIALIZATION ───────────────────────────────────────────────────────

export const createSpecializationSchema  = z.object({ name: z.string().min(1), program_id: z.number().int().positive() });
export const updateSpecializationSchema  = z.object({ name: z.string().min(1).optional(), is_active: z.boolean().optional() });
export const specializationIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
export const specializationQuerySchema   = z.object({ program_id: z.coerce.number().int().positive().optional() });

// ─── SEMESTER ────────────────────────────────────────────────────────────

export const createSemesterSchema  = z.object({ number: z.coerce.number().int().positive() });
export const updateSemesterSchema  = z.object({ number: z.coerce.number().int().positive().optional(), is_active: z.boolean().optional() });
export const semesterIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
