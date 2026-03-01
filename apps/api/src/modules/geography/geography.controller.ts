import type { Request, Response } from "express";
import * as XLSX from "xlsx";
import { geographyService } from "./geography.service.js";
import {
  createCountrySchema,
  updateCountrySchema,
  countryIdParamSchema,
  stateIdParamSchema,
  createStateSchema,
  updateStateSchema,
  stateQuerySchema,
  districtIdParamSchema,
  createDistrictSchema,
  updateDistrictSchema,
  districtQuerySchema,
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

  // ─── STATE ───────────────────────────────────────────────────────────────

  async getAdminStates(req: Request, res: Response) {
    const { country_id } = stateQuerySchema.parse(req.query);
    const data = await geographyService.getAdminStates(country_id);
    res.json(data);
  },

  async getPublicStates(req: Request, res: Response) {
    const { country_id } = stateQuerySchema.parse(req.query);
    const data = await geographyService.getPublicStates(country_id);
    res.json(data);
  },

  async createState(req: Request, res: Response) {
    const parsed = createStateSchema.parse(req.body);
    const result = await geographyService.createState(parsed.country_id, parsed.name);
    res.status(201).json(result);
  },

  async updateState(req: Request, res: Response) {
    const { id } = stateIdParamSchema.parse(req.params);
    const parsedBody = updateStateSchema.parse(req.body);
    const result = await geographyService.updateState(id, parsedBody);
    res.json(result);
  },

  // ─── DISTRICT ────────────────────────────────────────────────────────────

  async getAdminDistricts(req: Request, res: Response) {
    const { state_id, search, limit } = districtQuerySchema.parse(req.query);
    const data = await geographyService.getAdminDistricts(state_id, search, limit);
    res.json(data);
  },

  async getPublicDistricts(req: Request, res: Response) {
    const { state_id } = districtQuerySchema.parse(req.query);
    const data = await geographyService.getPublicDistricts(state_id);
    res.json(data);
  },

  async searchPublicSchools(req: Request, res: Response) {
    const search = String(req.query.search ?? "");
    const data = await geographyService.searchPublicSchools(search);
    res.json(data);
  },

  async createDistrict(req: Request, res: Response) {
    const parsed = createDistrictSchema.parse(req.body);
    const result = await geographyService.createDistrict(parsed.state_id, parsed.name);
    res.status(201).json(result);
  },

  async updateDistrict(req: Request, res: Response) {
    const { id } = districtIdParamSchema.parse(req.params);
    const parsedBody = updateDistrictSchema.parse(req.body);
    const result = await geographyService.updateDistrict(id, parsedBody);
    res.json(result);
  },

  // ─── BULK UPLOAD ──────────────────────────────────────────────────────────

  async bulkUpload(req: Request, res: Response) {
    const file = (req as any).file as { buffer: Buffer; mimetype: string; originalname: string } | undefined;
    if (!file) {
      res.status(400).json({ message: "No file uploaded" });
      return;
    }

    const workbook = XLSX.read(file.buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      res.status(400).json({ message: "Excel file is empty" });
      return;
    }

    const raw: any[] = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]!);
    if (raw.length === 0) {
      res.status(400).json({ message: "Sheet has no rows" });
      return;
    }

    // Normalize headers to lowercase so "Country" / "country" / "COUNTRY" all work
    const rows = raw.map((row) => {
      const normalized: Record<string, string> = {};
      for (const key of Object.keys(row)) {
        normalized[key.toLowerCase().trim()] = String(row[key] ?? "").trim();
      }
      return {
        country: normalized["country"] ?? "",
        state: normalized["state"] ?? "",
        district: normalized["district"] ?? "",
      };
    });

    const stats = await geographyService.bulkUploadGeography(rows);
    res.json({ message: "Bulk upload complete", stats });
  },
};