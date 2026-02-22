import type { Request, Response } from "express";
import * as XLSX from "xlsx";
import { competitiveExamsService } from "./competitive-exams.service.js";
import { createExamSchema, updateExamSchema, examIdParamSchema } from "./competitive-exams.schema.js";

export const competitiveExamsController = {
  async getAdminExams(_req: Request, res: Response) {
    const data = await competitiveExamsService.getAdminExams();
    res.json(data);
  },

  async getPublicExams(_req: Request, res: Response) {
    const data = await competitiveExamsService.getPublicExams();
    res.json(data);
  },

  async createExam(req: Request, res: Response) {
    const { name } = createExamSchema.parse(req.body);
    const result = await competitiveExamsService.createExam(name);
    res.status(201).json(result);
  },

  async updateExam(req: Request, res: Response) {
    const { id } = examIdParamSchema.parse(req.params);
    const data   = updateExamSchema.parse(req.body);
    const result = await competitiveExamsService.updateExam(id, data);
    res.json(result);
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
        return { exam: n["exam"] ?? "" };
      });

      const stats = await competitiveExamsService.bulkUpload(rows);
      res.json({ message: "Bulk upload complete", stats });
    } catch (err: any) {
      res.status(500).json({ message: err?.message ?? "Bulk upload failed" });
    }
  },
};
