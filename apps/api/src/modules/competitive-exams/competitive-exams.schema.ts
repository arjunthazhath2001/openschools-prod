import { z } from "zod";

export const createExamSchema  = z.object({ name: z.string().min(1) });
export const updateExamSchema  = z.object({ name: z.string().min(1).optional(), is_active: z.boolean().optional() });
export const examIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
