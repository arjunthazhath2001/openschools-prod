import { z } from "zod";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const createPostSchema = z.object({
  title:           z.string().min(1),
  slug:            z.string().min(1).regex(slugRegex, "Slug must be lowercase alphanumeric with hyphens"),
  content:         z.string().min(1),
  metaTitle:       z.string().min(1),
  metaDescription: z.string().min(1),
  excerpt:         z.string().min(1),
});

export const updatePostSchema = z.object({
  title:           z.string().min(1).optional(),
  slug:            z.string().min(1).regex(slugRegex, "Slug must be lowercase alphanumeric with hyphens").optional(),
  content:         z.string().optional(),
  metaTitle:       z.string().optional(),
  metaDescription: z.string().optional(),
  excerpt:         z.string().optional(),
  published:       z.boolean().optional(),
});

export const postIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
