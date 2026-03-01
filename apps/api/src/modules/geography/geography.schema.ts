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

// ─── STATE ───────────────────────────────────────────────────────────────────

export const stateIdParamSchema = z.object({
  id: z.coerce.number().int().positive("Invalid state id"),
});

export const createStateSchema = z.object({
  country_id: z.number().int().positive("Invalid country id"),
  name: z
    .string()
    .min(2, "State name must be at least 2 characters")
    .max(100, "State name too long")
    .trim(),
});

export const updateStateSchema = z.object({
  name: z.string().min(2).max(100).trim().optional(),
  is_active: z.boolean().optional(),
});

export const stateQuerySchema = z.object({
  country_id: z.coerce.number().int().positive().optional(),
});

// ─── DISTRICT ────────────────────────────────────────────────────────────────

export const districtIdParamSchema = z.object({
  id: z.coerce.number().int().positive("Invalid district id"),
});

export const createDistrictSchema = z.object({
  state_id: z.number().int().positive("Invalid state id"),
  name: z
    .string()
    .min(2, "District name must be at least 2 characters")
    .max(100, "District name too long")
    .trim(),
});

export const updateDistrictSchema = z.object({
  name: z.string().min(2).max(100).trim().optional(),
  is_active: z.boolean().optional(),
});

export const districtQuerySchema = z.object({
  state_id: z.coerce.number().int().positive().optional(),
  search:   z.string().max(100).optional(),
  limit:    z.coerce.number().int().positive().max(50).optional(),
});