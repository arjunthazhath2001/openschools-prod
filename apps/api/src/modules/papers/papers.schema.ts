import { z } from "zod";

const paperDetailsSchema = z.object({
  school_name:  z.string().min(1).max(200),
  exam_title:   z.string().min(1).max(200),
  subject:      z.string().min(1).max(200),
  class_name:   z.string().min(1).max(100),
  time_allowed: z.string().min(1).max(100),
  instructions: z.array(z.string()).optional(),
});

export const adminGenerateSchema = paperDetailsSchema.extend({
  question_ids: z.array(z.number().int().positive()).min(1).max(150),
});

export const teacherOrderSchema = z.object({
  user_id:      z.number().int().positive(),
  syllabus_id:  z.number().int().positive(),
  question_ids: z.array(z.number().int().positive()).min(1).max(150),
});

export const teacherGenerateSchema = paperDetailsSchema.extend({
  user_id:             z.number().int().positive(),
  purchase_id:         z.number().int().positive(),
  syllabus_id:         z.number().int().positive(),
  question_ids:        z.array(z.number().int().positive()).min(1).max(150),
  razorpay_order_id:   z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature:  z.string().min(1),
});

export const marketingGenerateSchema = z.object({
  question_ids: z.array(z.number().int().positive()).min(1).max(150),
  title:        z.string().min(1).max(200),
  subject:      z.string().min(1).max(200),
  class_name:   z.string().min(1).max(100),
  exam_title:   z.string().min(1).max(200),
  time_allowed: z.string().min(1).max(100),
});

export type AdminGenerateInput      = z.infer<typeof adminGenerateSchema>;
export type TeacherOrderInput       = z.infer<typeof teacherOrderSchema>;
export type TeacherGenerateInput    = z.infer<typeof teacherGenerateSchema>;
export type MarketingGenerateInput  = z.infer<typeof marketingGenerateSchema>;

// ── Auto-generate (Full Exam mode) ───────────────────────────────────────────

const markCountSchema = z.object({
  mark_value: z.number().int().positive(),
  count:      z.number().int().min(1),
});

export const adminAutoGenerateSchema = paperDetailsSchema.extend({
  syllabus_id: z.number().int().positive(),
  mark_counts: z.array(markCountSchema).min(1),
});

export const teacherAutoOrderSchema = z.object({
  user_id:     z.number().int().positive(),
  syllabus_id: z.number().int().positive(),
  mark_counts: z.array(markCountSchema).min(1),
});

export const teacherAutoGenerateSchema = paperDetailsSchema.extend({
  user_id:             z.number().int().positive(),
  purchase_id:         z.number().int().positive(),
  syllabus_id:         z.number().int().positive(),
  mark_counts:         z.array(markCountSchema).min(1),
  razorpay_order_id:   z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature:  z.string().min(1),
  include_used:        z.boolean().optional(),
});

export type AdminAutoGenerateInput   = z.infer<typeof adminAutoGenerateSchema>;
export type TeacherAutoOrderInput    = z.infer<typeof teacherAutoOrderSchema>;
export type TeacherAutoGenerateInput = z.infer<typeof teacherAutoGenerateSchema>;

// ── Free (first paper) generate ───────────────────────────────────────────────

export const teacherFreeGenerateSchema = paperDetailsSchema.extend({
  user_id:      z.number().int().positive(),
  syllabus_id:  z.number().int().positive(),
  question_ids: z.array(z.number().int().positive()).min(1).max(150),
});

export const teacherAutoFreeGenerateSchema = paperDetailsSchema.extend({
  user_id:      z.number().int().positive(),
  syllabus_id:  z.number().int().positive(),
  mark_counts:  z.array(markCountSchema).min(1),
  include_used: z.boolean().optional(),
});

export type TeacherFreeGenerateInput     = z.infer<typeof teacherFreeGenerateSchema>;
export type TeacherAutoFreeGenerateInput = z.infer<typeof teacherAutoFreeGenerateSchema>;

// ── Admin marketing generate by mark type ─────────────────────────────────────

export const adminMarketingByMarkSchema = z.object({
  syllabus_id:  z.number().int().positive(),
  mark_value:   z.number().int().positive(),
  title:        z.string().min(1).max(200),
  exam_title:   z.string().min(1).max(200),
  subject:      z.string().min(1).max(200),
  class_name:   z.string().min(1).max(100),
  time_allowed: z.string().min(1).max(100),
});

export type AdminMarketingByMarkInput = z.infer<typeof adminMarketingByMarkSchema>;
