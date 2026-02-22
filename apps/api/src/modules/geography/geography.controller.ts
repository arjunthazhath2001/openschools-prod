import type { Request, Response } from "express";
import { geographyService } from "./geography.service.js";
import {
  createCountrySchema,
  updateCountrySchema,
  countryIdParamSchema,
} from "./geography.schema.js";

export const geographyController = {
  async getAdminCountries(req: Request, res: Response) {
    const data = await geographyService.getAdminCountries();
    res.json(data);
  },

  async getPublicCountries(req: Request, res: Response) {
    const data = await geographyService.getPublicCountries();
    res.json(data);
  },

  async createCountry(req: Request, res: Response) {
    // ✅ Validate body
    const parsed = createCountrySchema.parse(req.body);

    const result = await geographyService.createCountry(parsed.name);
    res.status(201).json(result);
  },

  async updateCountry(req: Request, res: Response) {
    // ✅ Validate params
    const { id } = countryIdParamSchema.parse(req.params);

    // ✅ Validate body
    const parsedBody = updateCountrySchema.parse(req.body);

    const result = await geographyService.updateCountry(id, parsedBody);
    res.json(result);
  },
};