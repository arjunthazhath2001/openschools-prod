import { z } from "zod";

export const addCommentSchema = z.object({
  comment_text: z.string().min(1).max(2000),
  guest_name:   z.string().min(1).max(100).optional(),
  parent_id:    z.coerce.number().int().positive().optional(),
  image_url:    z.string().optional(),
  user_id:      z.coerce.number().int().positive().optional(),
});

export const reportSchema = z.object({
  report_type:   z.string().min(1).max(50),
  report_reason: z.string().min(1).max(1000),
  reported_by:   z.coerce.number().int().positive().optional(),
});
