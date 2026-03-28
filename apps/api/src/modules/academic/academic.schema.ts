import { z } from "zod";

// ─── Subjects ────────────────────────────────────────────────────────────────
export const createSubjectSchema  = z.object({ name: z.string().min(1) });
export const updateSubjectSchema  = z.object({ name: z.string().min(1).optional(), is_active: z.boolean().optional() });
export const subjectIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

// ─── Difficulty Levels ────────────────────────────────────────────────────────
export const createDifficultySchema  = z.object({ level: z.string().min(1) });
export const updateDifficultySchema  = z.object({ level: z.string().min(1).optional() });
export const difficultyIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

// ─── Master Marks ─────────────────────────────────────────────────────────────
export const createMarkSchema  = z.object({ value: z.coerce.number().int().positive() });
export const updateMarkSchema  = z.object({ value: z.coerce.number().int().positive().optional(), is_active: z.boolean().optional() });
export const markIdParamSchema = z.object({ id: z.coerce.number().int().positive() });

// ─── Syllabi ──────────────────────────────────────────────────────────────────
export const createSyllabusSchema = z.object({
  institution_id:           z.number().int().positive(),
  country_id:               z.number().int().positive(),
  state_id:                 z.number().int().positive().optional(),
  board_id:                 z.number().int().positive().optional(),
  affiliated_university_id: z.number().int().positive().optional(),
  program_id:               z.number().int().positive().optional(),
  specialization_id:        z.number().int().positive().optional(),
  semester_id:              z.number().int().positive().optional(),
  grade_id:                 z.number().int().positive().optional(),
  competitive_exam_id:      z.number().int().positive().optional(),
  subject_id:               z.number().int().positive(),
  medium_id:                z.number().int().positive().optional(),
  title:                    z.string().min(1).optional(),
  meta_title:               z.string().min(1).optional(),
  meta_description:         z.string().min(1).optional(),
  content:                  z.string().default(""),
});
export const updateSyllabusSchema  = z.object({
  is_active:         z.boolean().optional(),
  has_exam_tracks:   z.boolean().optional(),
  has_cb_questions:  z.boolean().optional(),
  title:            z.string().optional(),
  meta_title:       z.string().optional(),
  meta_description: z.string().optional(),
  content:          z.string().optional(),
  ncert_books:         z.array(z.object({ title: z.string(), url: z.string() })).nullable().optional(),
  hero_image_url:      z.string().nullable().optional(),
  supermemory_api_key: z.string().nullable().optional(),
});
export const syllabusIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
export const syllabusQuerySchema   = z.object({
  institution_id: z.coerce.number().int().positive().optional(),
  country_id:     z.coerce.number().int().positive().optional(),
  board_id:       z.coerce.number().int().positive().optional(),
  grade_id:       z.coerce.number().int().positive().optional(),
  is_active:      z.enum(["true", "false"]).transform((v) => v === "true").optional(),
});

// ─── Syllabus Allowed Marks ───────────────────────────────────────────────────
export const createAllowedMarkSchema  = z.object({ syllabus_id: z.number().int().positive(), mark_id: z.number().int().positive() });
export const updateAllowedMarkSchema  = z.object({ is_active: z.boolean().optional() });
export const allowedMarkIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
export const allowedMarkQuerySchema   = z.object({ syllabus_id: z.coerce.number().int().positive().optional() });

// ─── Units ────────────────────────────────────────────────────────────────────
export const createUnitSchema  = z.object({ syllabus_id: z.number().int().positive(), name: z.string().min(1) });
export const updateUnitSchema  = z.object({ name: z.string().min(1).optional(), is_active: z.boolean().optional() });
export const unitIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
export const unitQuerySchema   = z.object({ syllabus_id: z.coerce.number().int().positive().optional() });

// ─── Chapters ─────────────────────────────────────────────────────────────────
export const createChapterSchema  = z.object({ unit_id: z.number().int().positive(), name: z.string().min(1) });
export const updateChapterSchema  = z.object({ name: z.string().min(1).optional(), is_active: z.boolean().optional() });
export const chapterIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
export const chapterQuerySchema   = z.object({ unit_id: z.coerce.number().int().positive().optional() });

// ─── Subtopics ────────────────────────────────────────────────────────────────
export const createSubtopicSchema  = z.object({ chapter_id: z.number().int().positive(), name: z.string().min(1) });
export const updateSubtopicSchema  = z.object({ name: z.string().min(1).optional(), is_active: z.boolean().optional() });
export const subtopicIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
export const subtopicQuerySchema   = z.object({ chapter_id: z.coerce.number().int().positive().optional() });

// ─── Syllabus Prompt ──────────────────────────────────────────────────────────
export const createSyllabusPromptSchema = z.object({ syllabus_id: z.number().int().positive(), prompt_rules: z.string().min(1) });
export const updateSyllabusPromptSchema = z.object({ prompt_rules: z.string().min(1).optional(), is_active: z.boolean().optional() });
export const syllabusPromptIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
export const syllabusPromptQuerySchema   = z.object({ syllabus_id: z.coerce.number().int().positive().optional() });

// ─── Syllabus Config ──────────────────────────────────────────────────────────
export const createSyllabusConfigSchema = z.object({ syllabus_id: z.number().int().positive(), key: z.string().min(1), value: z.string().min(1) });
export const updateSyllabusConfigSchema = z.object({ key: z.string().min(1).optional(), value: z.string().min(1).optional() });
export const syllabusConfigIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
export const syllabusConfigQuerySchema   = z.object({ syllabus_id: z.coerce.number().int().positive().optional() });
