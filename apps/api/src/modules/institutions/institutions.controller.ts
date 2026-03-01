import type { Request, Response } from "express";
import * as XLSX from "xlsx";
import { institutionsService } from "./institutions.service.js";
import {
  createInstitutionSchema,
  updateInstitutionSchema,
  institutionIdParamSchema,
  createBoardSchema,
  updateBoardSchema,
  boardIdParamSchema,
  createGradeSchema,
  updateGradeSchema,
  gradeIdParamSchema,
  createSchoolSchema,
  updateSchoolSchema,
  schoolIdParamSchema,
  schoolQuerySchema,
} from "./institutions.schema.js";

export const institutionsController = {
  // ─── INSTITUTION ──────────────────────────────────────────────────────────────

  async getAdminInstitutions(req: Request, res: Response) {
    const data = await institutionsService.getAdminInstitutions();
    res.json(data);
  },

  async getPublicInstitutions(req: Request, res: Response) {
    const data = await institutionsService.getPublicInstitutions();
    res.json(data);
  },

  async createInstitution(req: Request, res: Response) {
    const parsed = createInstitutionSchema.parse(req.body);
    const result = await institutionsService.createInstitution(parsed.name);
    res.status(201).json(result);
  },

  async updateInstitution(req: Request, res: Response) {
    const { id } = institutionIdParamSchema.parse(req.params);
    const parsedBody = updateInstitutionSchema.parse(req.body);
    const result = await institutionsService.updateInstitution(id, parsedBody);
    res.json(result);
  },

  // ─── BOARD ───────────────────────────────────────────────────────────────────

  async getAdminBoards(req: Request, res: Response) {
    const data = await institutionsService.getAdminBoards();
    res.json(data);
  },

  async getPublicBoards(req: Request, res: Response) {
    const data = await institutionsService.getPublicBoards();
    res.json(data);
  },

  async createBoard(req: Request, res: Response) {
    const parsed = createBoardSchema.parse(req.body);
    const result = await institutionsService.createBoard(parsed.name);
    res.status(201).json(result);
  },

  async updateBoard(req: Request, res: Response) {
    const { id } = boardIdParamSchema.parse(req.params);
    const parsedBody = updateBoardSchema.parse(req.body);
    const result = await institutionsService.updateBoard(id, parsedBody);
    res.json(result);
  },

  // ─── GRADE ───────────────────────────────────────────────────────────────────

  async getAdminGrades(req: Request, res: Response) {
    const data = await institutionsService.getAdminGrades();
    res.json(data);
  },

  async getPublicGrades(req: Request, res: Response) {
    const data = await institutionsService.getPublicGrades();
    res.json(data);
  },

  async createGrade(req: Request, res: Response) {
    const parsed = createGradeSchema.parse(req.body);
    const result = await institutionsService.createGrade(parsed.name);
    res.status(201).json(result);
  },

  async updateGrade(req: Request, res: Response) {
    const { id } = gradeIdParamSchema.parse(req.params);
    const parsedBody = updateGradeSchema.parse(req.body);
    const result = await institutionsService.updateGrade(id, parsedBody);
    res.json(result);
  },

  // ─── SCHOOL ──────────────────────────────────────────────────────────────────

  async getAdminSchools(req: Request, res: Response) {
    const { board_id, district_id, state_id, country_id, search } = schoolQuerySchema.parse(req.query);
    const data = await institutionsService.getAdminSchools(board_id, district_id, state_id, country_id, search);
    res.json(data);
  },

  async getPublicSchools(req: Request, res: Response) {
    const { board_id, district_id, state_id, country_id } = schoolQuerySchema.parse(req.query);
    const data = await institutionsService.getPublicSchools(board_id, district_id, state_id, country_id);
    res.json(data);
  },

  async createSchool(req: Request, res: Response) {
    const parsed = createSchoolSchema.parse(req.body);
    const result = await institutionsService.createSchool(parsed.name, parsed.board_id, parsed.district_id);
    res.status(201).json(result);
  },

  async updateSchool(req: Request, res: Response) {
    const { id } = schoolIdParamSchema.parse(req.params);
    const parsedBody = updateSchoolSchema.parse(req.body);
    const result = await institutionsService.updateSchool(id, parsedBody);
    res.json(result);
  },

  // ─── SUGGEST / PENDING / APPROVE ─────────────────────────────────────────

  async suggestSchool(req: Request, res: Response) {
    const { name, board_id, district_id } = req.body as { name: string; board_id: number; district_id: number };
    if (!name?.trim() || !board_id || !district_id) {
      res.status(400).json({ message: "name, board_id, and district_id are required" }); return;
    }
    const school = await institutionsService.suggestSchool(name, Number(board_id), Number(district_id));
    res.status(201).json(school);
  },

  async getPendingSchools(req: Request, res: Response) {
    const schools = await institutionsService.getPendingSchools();
    res.json(schools);
  },

  async approveSchool(req: Request, res: Response) {
    const id = Number(req.params.id);
    if (!id) { res.status(400).json({ message: "id required" }); return; }
    const school = await institutionsService.approveSchool(id);
    res.json(school);
  },

  // ─── BULK UPLOAD (schools) ────────────────────────────────────────────────

  async bulkUploadSchools(req: Request, res: Response) {
    try {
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

      const rows = raw.map((row) => {
        const normalized: Record<string, string> = {};
        for (const key of Object.keys(row)) {
          normalized[key.toLowerCase().trim()] = String(row[key] ?? "").trim();
        }
        return {
          school:   normalized["school"]   ?? "",
          board:    normalized["board"]    ?? "",
          district: normalized["district"] ?? "",
        };
      });

      const stats = await institutionsService.bulkUploadSchools(rows);
      res.json({ message: "Bulk upload complete", stats });
    } catch (err: any) {
      res.status(500).json({ message: err?.message ?? "Bulk upload failed" });
    }
  },
};
