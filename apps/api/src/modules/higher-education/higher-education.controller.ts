import type { Request, Response } from "express";
import * as XLSX from "xlsx";
import { higherEducationService } from "./higher-education.service.js";
import {
  createUniversitySchema,
  updateUniversitySchema,
  universityIdParamSchema,
  createProgramSchema,
  updateProgramSchema,
  programIdParamSchema,
  createSpecializationSchema,
  updateSpecializationSchema,
  specializationIdParamSchema,
  specializationQuerySchema,
  createSemesterSchema,
  updateSemesterSchema,
  semesterIdParamSchema,
} from "./higher-education.schema.js";

export const higherEducationController = {
  // ─── AFFILIATED UNIVERSITY ────────────────────────────────────────────────

  async getAdminUniversities(_req: Request, res: Response) {
    const data = await higherEducationService.getAdminUniversities();
    res.json(data);
  },

  async getPublicUniversities(_req: Request, res: Response) {
    const data = await higherEducationService.getPublicUniversities();
    res.json(data);
  },

  async createUniversity(req: Request, res: Response) {
    const { name } = createUniversitySchema.parse(req.body);
    const result = await higherEducationService.createUniversity(name);
    res.status(201).json(result);
  },

  async updateUniversity(req: Request, res: Response) {
    const { id } = universityIdParamSchema.parse(req.params);
    const data   = updateUniversitySchema.parse(req.body);
    const result = await higherEducationService.updateUniversity(id, data);
    res.json(result);
  },

  // ─── PROGRAM ─────────────────────────────────────────────────────────────

  async getAdminPrograms(_req: Request, res: Response) {
    const data = await higherEducationService.getAdminPrograms();
    res.json(data);
  },

  async getPublicPrograms(_req: Request, res: Response) {
    const data = await higherEducationService.getPublicPrograms();
    res.json(data);
  },

  async createProgram(req: Request, res: Response) {
    const { name } = createProgramSchema.parse(req.body);
    const result = await higherEducationService.createProgram(name);
    res.status(201).json(result);
  },

  async updateProgram(req: Request, res: Response) {
    const { id } = programIdParamSchema.parse(req.params);
    const data   = updateProgramSchema.parse(req.body);
    const result = await higherEducationService.updateProgram(id, data);
    res.json(result);
  },

  // ─── SPECIALIZATION ───────────────────────────────────────────────────────

  async getAdminSpecializations(req: Request, res: Response) {
    const { program_id } = specializationQuerySchema.parse(req.query);
    const data = await higherEducationService.getAdminSpecializations(program_id);
    res.json(data);
  },

  async getPublicSpecializations(req: Request, res: Response) {
    const { program_id } = specializationQuerySchema.parse(req.query);
    const data = await higherEducationService.getPublicSpecializations(program_id);
    res.json(data);
  },

  async createSpecialization(req: Request, res: Response) {
    const { name, program_id } = createSpecializationSchema.parse(req.body);
    const result = await higherEducationService.createSpecialization(name, program_id);
    res.status(201).json(result);
  },

  async updateSpecialization(req: Request, res: Response) {
    const { id } = specializationIdParamSchema.parse(req.params);
    const data   = updateSpecializationSchema.parse(req.body);
    const result = await higherEducationService.updateSpecialization(id, data);
    res.json(result);
  },

  // ─── SEMESTER ────────────────────────────────────────────────────────────

  async getAdminSemesters(_req: Request, res: Response) {
    const data = await higherEducationService.getAdminSemesters();
    res.json(data);
  },

  async getPublicSemesters(_req: Request, res: Response) {
    const data = await higherEducationService.getPublicSemesters();
    res.json(data);
  },

  async createSemester(req: Request, res: Response) {
    const { number } = createSemesterSchema.parse(req.body);
    const result = await higherEducationService.createSemester(number);
    res.status(201).json(result);
  },

  async updateSemester(req: Request, res: Response) {
    const { id } = semesterIdParamSchema.parse(req.params);
    const data   = updateSemesterSchema.parse(req.body);
    const result = await higherEducationService.updateSemester(id, data);
    res.json(result);
  },

  // ─── BULK UPLOAD ─────────────────────────────────────────────────────────

  async bulkUploadUniversities(req: Request, res: Response) {
    try {
      const file = (req as any).file as { buffer: Buffer } | undefined;
      if (!file) { res.status(400).json({ message: "No file uploaded" }); return; }

      const workbook  = XLSX.read(file.buffer, { type: "buffer" });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) { res.status(400).json({ message: "Excel file is empty" }); return; }

      const raw: any[] = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]!);
      if (raw.length === 0) { res.status(400).json({ message: "Sheet has no rows" }); return; }

      const rows = raw.map((row) => {
        const n: Record<string, string> = {};
        for (const key of Object.keys(row)) {
          n[key.toLowerCase().trim()] = String(row[key] ?? "").trim();
        }
        return { university: n["university"] ?? "" };
      });

      const stats = await higherEducationService.bulkUploadUniversities(rows);
      res.json({ message: "Bulk upload complete", stats });
    } catch (err: any) {
      res.status(500).json({ message: err?.message ?? "Bulk upload failed" });
    }
  },

  async bulkUpload(req: Request, res: Response) {
    try {
      const file = (req as any).file as { buffer: Buffer } | undefined;
      if (!file) { res.status(400).json({ message: "No file uploaded" }); return; }

      const workbook  = XLSX.read(file.buffer, { type: "buffer" });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) { res.status(400).json({ message: "Excel file is empty" }); return; }

      const raw: any[] = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]!);
      if (raw.length === 0) { res.status(400).json({ message: "Sheet has no rows" }); return; }

      const rows = raw.map((row) => {
        const n: Record<string, string> = {};
        for (const key of Object.keys(row)) {
          n[key.toLowerCase().trim()] = String(row[key] ?? "").trim();
        }
        return { program: n["program"] ?? "", specialization: n["specialization"] ?? "" };
      });

      const stats = await higherEducationService.bulkUpload(rows);
      res.json({ message: "Bulk upload complete", stats });
    } catch (err: any) {
      res.status(500).json({ message: err?.message ?? "Bulk upload failed" });
    }
  },
};
