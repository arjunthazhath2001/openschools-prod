import { z } from "zod";

/**
 * Params validation (for :id)
 */
export const countryIdParamSchema = z.object({
  id: z.coerce.number().int().positive("Invalid country id"),
});

/**
 * Create country
 */
export const createCountrySchema = z.object({
  name: z
    .string()
    .min(2, "Country name must be at least 2 characters")
    .max(100, "Country name too long")
    .trim(),
});

/**
 * Update country
 */
export const updateCountrySchema = z.object({
  name: z
    .string()
    .min(2)
    .max(100)
    .trim()
    .optional(),
  is_active: z.boolean().optional(),
});