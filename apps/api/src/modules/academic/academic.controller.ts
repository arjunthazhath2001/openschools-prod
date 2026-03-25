import type { Request, Response } from "express";
import * as XLSX from "xlsx";
import { academicService } from "./academic.service.js";
import { cacheGet, cacheSet, cacheDel } from "../../config/redis.js";
import {
  createSubjectSchema, updateSubjectSchema, subjectIdParamSchema,
  createDifficultySchema, updateDifficultySchema, difficultyIdParamSchema,
  createMarkSchema, updateMarkSchema, markIdParamSchema,
  createSyllabusSchema, updateSyllabusSchema, syllabusIdParamSchema, syllabusQuerySchema,
  createAllowedMarkSchema, updateAllowedMarkSchema, allowedMarkIdParamSchema, allowedMarkQuerySchema,
  createUnitSchema, updateUnitSchema, unitIdParamSchema, unitQuerySchema,
  createChapterSchema, updateChapterSchema, chapterIdParamSchema, chapterQuerySchema,
  createSubtopicSchema, updateSubtopicSchema, subtopicIdParamSchema, subtopicQuerySchema,
  createSyllabusPromptSchema, updateSyllabusPromptSchema, syllabusPromptIdParamSchema, syllabusPromptQuerySchema,
  createSyllabusConfigSchema, updateSyllabusConfigSchema, syllabusConfigIdParamSchema, syllabusConfigQuerySchema,
} from "./academic.schema.js";

function parseXlsx(req: Request): Record<string, unknown>[] {
  const file = (req as any).file as { buffer: Buffer } | undefined;
  if (!file) throw new Error("No file uploaded");
  const wb = XLSX.read(file.buffer, { type: "buffer" });
  const sn = wb.SheetNames[0];
  if (!sn) throw new Error("Excel file is empty");
  const raw: any[] = XLSX.utils.sheet_to_json(wb.Sheets[sn]!);
  if (raw.length === 0) throw new Error("Sheet has no rows");
  return raw.map((row) => {
    const n: Record<string, unknown> = {};
    for (const key of Object.keys(row)) {
      const v = row[key];
      n[key.toLowerCase().trim()] = typeof v === "string" ? v.trim() : v;
    }
    return n;
  });
}

export const academicController = {
  // ─── Subjects ─────────────────────────────────────────────────────────────
  async getAdminSubjects(_req: Request, res: Response) {
    const data = await academicService.getAdminSubjects();
    res.json(data);
  },
  async getPublicSubjects(_req: Request, res: Response) {
    const data = await academicService.getPublicSubjects();
    res.json(data);
  },
  async createSubject(req: Request, res: Response) {
    const { name } = createSubjectSchema.parse(req.body);
    const result   = await academicService.createSubject(name);
    res.status(201).json(result);
  },
  async updateSubject(req: Request, res: Response) {
    const { id } = subjectIdParamSchema.parse(req.params);
    const data   = updateSubjectSchema.parse(req.body);
    const result = await academicService.updateSubject(id, data);
    res.json(result);
  },
  async bulkUploadSubjects(req: Request, res: Response) {
    try {
      const rows   = parseXlsx(req);
      const parsed = rows.map((r) => ({ subject: String(r["subject"] ?? "").trim() }));
      const stats  = await academicService.bulkUploadSubjects(parsed);
      res.json({ message: "Bulk upload complete", stats });
    } catch (err: any) { res.status(500).json({ message: err?.message ?? "Bulk upload failed" }); }
  },

  // ─── Difficulty Levels ────────────────────────────────────────────────────
  async getDifficultyLevels(_req: Request, res: Response) {
    const data = await academicService.getDifficultyLevels();
    res.json(data);
  },
  async createDifficulty(req: Request, res: Response) {
    const { level } = createDifficultySchema.parse(req.body);
    const result    = await academicService.createDifficulty(level);
    res.status(201).json(result);
  },
  async updateDifficulty(req: Request, res: Response) {
    const { id } = difficultyIdParamSchema.parse(req.params);
    const data   = updateDifficultySchema.parse(req.body);
    const result = await academicService.updateDifficulty(id, data);
    res.json(result);
  },

  // ─── Master Marks ─────────────────────────────────────────────────────────
  async getAdminMarks(_req: Request, res: Response) {
    const data = await academicService.getAdminMarks();
    res.json(data);
  },
  async getPublicMarks(_req: Request, res: Response) {
    const data = await academicService.getPublicMarks();
    res.json(data);
  },
  async createMark(req: Request, res: Response) {
    const { value } = createMarkSchema.parse(req.body);
    const result    = await academicService.createMark(value);
    res.status(201).json(result);
  },
  async updateMark(req: Request, res: Response) {
    const { id } = markIdParamSchema.parse(req.params);
    const data   = updateMarkSchema.parse(req.body);
    const result = await academicService.updateMark(id, data);
    res.json(result);
  },

  // ─── Grades (public) ──────────────────────────────────────────────────────
  async getPublicGrades(_req: Request, res: Response) {
    const data = await academicService.getPublicGrades();
    res.json(data);
  },

  // ─── Public school browsing ────────────────────────────────────────────────
  async getSchoolBoards(_req: Request, res: Response) {
    try {
      const data = await academicService.getPublicSchoolBoards();
      res.json(data);
    } catch (err: any) {
      console.error("[academic/school/boards] error:", err.message);
      res.status(500).json({ error: err.message });
    }
  },

  async getSchoolBoardGrades(req: Request, res: Response) {
    try {
      const { boardSlug } = req.params as { boardSlug: string };
      const data = await academicService.getGradesForBoardSlug(boardSlug);
      if (!data.length) { res.status(404).json({ message: "Board not found or has no grades" }); return; }
      res.json(data);
    } catch (err: any) {
      console.error("[academic/school/boards/:boardSlug/grades] error:", err.message);
      res.status(500).json({ error: err.message });
    }
  },

  async getSchoolBoardGradeSubjects(req: Request, res: Response) {
    try {
      const { boardSlug, gradeSlug } = req.params as { boardSlug: string; gradeSlug: string };
      const data = await academicService.getSubjectsForBoardAndGradeSlug(boardSlug, gradeSlug);
      if (!data.length) { res.status(404).json({ message: "No subjects found for this board and grade" }); return; }
      res.json(data);
    } catch (err: any) {
      console.error("[academic/school/boards/:boardSlug/grades/:gradeSlug/subjects] error:", err.message);
      res.status(500).json({ error: err.message });
    }
  },

  async getSchoolSubjectSyllabus(req: Request, res: Response) {
    try {
      const { boardSlug, gradeSlug, subjectSlug } = req.params as { boardSlug: string; gradeSlug: string; subjectSlug: string };
      const data = await academicService.getSyllabusForBoardGradeSubject(boardSlug, gradeSlug, subjectSlug);
      if (!data) { res.status(404).json({ message: "Syllabus not found" }); return; }
      res.json(data);
    } catch (err: any) {
      console.error("[academic/school/boards/.../:subjectSlug] error:", err.message);
      res.status(500).json({ error: err.message });
    }
  },

  // ─── Syllabi ──────────────────────────────────────────────────────────────
  async getSyllabi(req: Request, res: Response) {
    const filters = syllabusQuerySchema.parse(req.query);
    const data    = await academicService.getSyllabi(filters);
    res.json(data);
  },
  async getSyllabusById(req: Request, res: Response) {
    const { id } = syllabusIdParamSchema.parse(req.params);
    const data   = await academicService.getSyllabusById(id);
    if (!data) { res.status(404).json({ message: "Syllabus not found" }); return; }
    res.json(data);
  },
  async createSyllabus(req: Request, res: Response) {
    try {
      const data   = createSyllabusSchema.parse(req.body);
      const result = await academicService.createSyllabus(data);
      res.status(201).json(result);
    } catch (err: any) { res.status(400).json({ message: err?.message ?? "Failed to create syllabus" }); }
  },
  async updateSyllabus(req: Request, res: Response) {
    const { id } = syllabusIdParamSchema.parse(req.params);
    const data   = updateSyllabusSchema.parse(req.body);
    const result = await academicService.updateSyllabus(id, data);
    res.json(result);
  },
  async deleteSyllabus(req: Request, res: Response) {
    const { id } = syllabusIdParamSchema.parse(req.params);
    try {
      await academicService.deleteSyllabus(id);
      res.json({ message: "Syllabus deleted" });
    } catch (err: any) {
      res.status(400).json({ message: err?.message ?? "Delete failed" });
    }
  },
  async bulkUploadSyllabi(req: Request, res: Response) {
    try {
      const rows  = parseXlsx(req);
      const stats = await academicService.bulkUploadSyllabi(rows);
      res.json({ message: "Bulk upload complete", stats });
    } catch (err: any) { res.status(500).json({ message: err?.message ?? "Bulk upload failed" }); }
  },

  // ─── Allowed Marks ────────────────────────────────────────────────────────
  async getAllowedMarks(req: Request, res: Response) {
    const { syllabus_id } = allowedMarkQuerySchema.parse(req.query);
    const data            = await academicService.getAllowedMarks(syllabus_id);
    res.json(data);
  },
  async createAllowedMark(req: Request, res: Response) {
    try {
      const { syllabus_id, mark_id } = createAllowedMarkSchema.parse(req.body);
      const result = await academicService.createAllowedMark(syllabus_id, mark_id);
      res.status(201).json(result);
    } catch (err: any) { res.status(400).json({ message: err?.message ?? "Failed" }); }
  },
  async updateAllowedMark(req: Request, res: Response) {
    const { id } = allowedMarkIdParamSchema.parse(req.params);
    const data   = updateAllowedMarkSchema.parse(req.body);
    const result = await academicService.updateAllowedMark(id, data);
    res.json(result);
  },
  async bulkUploadAllowedMarks(req: Request, res: Response) {
    try {
      const rows   = parseXlsx(req);
      const parsed = rows.map((r) => ({
        syllabus_id: Number(r["syllabus_id"] ?? 0),
        mark_id:     Number(r["mark_id"]     ?? 0),
      }));
      const stats = await academicService.bulkUploadAllowedMarks(parsed);
      res.json({ message: "Bulk upload complete", stats });
    } catch (err: any) { res.status(500).json({ message: err?.message ?? "Bulk upload failed" }); }
  },

  // ─── Units ────────────────────────────────────────────────────────────────
  async getUnits(req: Request, res: Response) {
    const { syllabus_id } = unitQuerySchema.parse(req.query);
    const cacheKey = syllabus_id ? `units:${syllabus_id}` : null;
    if (cacheKey) {
      const hit = await cacheGet(cacheKey);
      if (hit) { res.setHeader("Content-Type", "application/json"); res.send(hit); return; }
    }
    const data = await academicService.getUnits(syllabus_id);
    if (cacheKey) await cacheSet(cacheKey, JSON.stringify(data), 3600);
    res.json(data);
  },
  async createUnit(req: Request, res: Response) {
    const { syllabus_id, name } = createUnitSchema.parse(req.body);
    const result                = await academicService.createUnit(syllabus_id, name);
    await cacheDel(`units:${syllabus_id}`);
    res.status(201).json(result);
  },
  async updateUnit(req: Request, res: Response) {
    const { id } = unitIdParamSchema.parse(req.params);
    const data   = updateUnitSchema.parse(req.body);
    const result = await academicService.updateUnit(id, data);
    // Invalidate units cache for the syllabus this unit belongs to (best effort).
    res.json(result);
  },
  async deleteUnit(req: Request, res: Response) {
    try {
      const { id } = unitIdParamSchema.parse(req.params);
      await academicService.deleteUnit(id);
      res.json({ success: true });
    } catch (err: any) { res.status(400).json({ message: err?.message ?? "Failed to delete unit" }); }
  },
  async deleteAllUnits(req: Request, res: Response) {
    try {
      const { syllabus_id } = unitQuerySchema.parse(req.query);
      if (!syllabus_id) { res.status(400).json({ message: "syllabus_id required" }); return; }
      await academicService.deleteAllUnits(syllabus_id);
      await cacheDel(`units:${syllabus_id}`);
      res.json({ success: true });
    } catch (err: any) { res.status(400).json({ message: err?.message ?? "Failed to delete units" }); }
  },

  // ─── Chapters ─────────────────────────────────────────────────────────────
  async getChapters(req: Request, res: Response) {
    const { unit_id } = chapterQuerySchema.parse(req.query);
    const cacheKey = unit_id ? `chapters:${unit_id}` : null;
    if (cacheKey) {
      const hit = await cacheGet(cacheKey);
      if (hit) { res.setHeader("Content-Type", "application/json"); res.send(hit); return; }
    }
    const data = await academicService.getChapters(unit_id);
    if (cacheKey) await cacheSet(cacheKey, JSON.stringify(data), 3600);
    res.json(data);
  },
  async createChapter(req: Request, res: Response) {
    const { unit_id, name } = createChapterSchema.parse(req.body);
    const result            = await academicService.createChapter(unit_id, name);
    await cacheDel(`chapters:${unit_id}`);
    res.status(201).json(result);
  },
  async updateChapter(req: Request, res: Response) {
    const { id } = chapterIdParamSchema.parse(req.params);
    const data   = updateChapterSchema.parse(req.body);
    const result = await academicService.updateChapter(id, data);
    res.json(result);
  },

  // ─── Subtopics ────────────────────────────────────────────────────────────
  async getSubtopics(req: Request, res: Response) {
    const { chapter_id } = subtopicQuerySchema.parse(req.query);
    const data           = await academicService.getSubtopics(chapter_id);
    res.json(data);
  },
  async createSubtopic(req: Request, res: Response) {
    const { chapter_id, name } = createSubtopicSchema.parse(req.body);
    const result               = await academicService.createSubtopic(chapter_id, name);
    res.status(201).json(result);
  },
  async updateSubtopic(req: Request, res: Response) {
    const { id } = subtopicIdParamSchema.parse(req.params);
    const data   = updateSubtopicSchema.parse(req.body);
    const result = await academicService.updateSubtopic(id, data);
    res.json(result);
  },

  // ─── Content Counts ───────────────────────────────────────────────────────
  async getContentCounts(req: Request, res: Response) {
    const syllabus_id = Number(req.query["syllabus_id"]);
    if (!syllabus_id) { res.status(400).json({ message: "syllabus_id required" }); return; }
    const data = await academicService.getContentCounts(syllabus_id);
    res.json(data);
  },

  // ─── Content Bulk Upload (Units + Chapters + Subtopics) ───────────────────
  async bulkUploadContent(req: Request, res: Response) {
    try {
      const rows   = parseXlsx(req);
      const parsed = rows.map((r) => ({
        syllabus_id: Number(r["syllabus_id"] ?? 0),
        unit:        String(r["unit"]        ?? "").trim(),
        chapter:     String(r["chapter"]     ?? "").trim(),
        subtopic:    String(r["subtopic"]    ?? "").trim(),
      }));
      const stats = await academicService.bulkUploadContent(parsed);
      // Invalidate units cache for every syllabus touched by the upload
      const syllabusIds = [...new Set(parsed.map((r) => r.syllabus_id).filter(Boolean))];
      await Promise.all(syllabusIds.map((id) => cacheDel(`units:${id}`)));
      res.json({ message: "Bulk upload complete", stats });
    } catch (err: any) { res.status(500).json({ message: err?.message ?? "Bulk upload failed" }); }
  },

  // ─── Syllabus Prompts ─────────────────────────────────────────────────────
  async getSyllabusPrompts(req: Request, res: Response) {
    const { syllabus_id } = syllabusPromptQuerySchema.parse(req.query);
    const data            = await academicService.getSyllabusPrompts(syllabus_id);
    res.json(data);
  },
  async createSyllabusPrompt(req: Request, res: Response) {
    try {
      const { syllabus_id, prompt_rules } = createSyllabusPromptSchema.parse(req.body);
      const result = await academicService.createSyllabusPrompt(syllabus_id, prompt_rules);
      res.status(201).json(result);
    } catch (err: any) { res.status(400).json({ message: err?.message ?? "Failed" }); }
  },
  async updateSyllabusPrompt(req: Request, res: Response) {
    const { id } = syllabusPromptIdParamSchema.parse(req.params);
    const data   = updateSyllabusPromptSchema.parse(req.body);
    const result = await academicService.updateSyllabusPrompt(id, data);
    res.json(result);
  },

  // ─── Syllabus Config ──────────────────────────────────────────────────────
  async getSyllabusConfig(req: Request, res: Response) {
    const { syllabus_id } = syllabusConfigQuerySchema.parse(req.query);
    const data            = await academicService.getSyllabusConfig(syllabus_id);
    res.json(data);
  },
  async createSyllabusConfig(req: Request, res: Response) {
    try {
      const { syllabus_id, key, value } = createSyllabusConfigSchema.parse(req.body);
      const result = await academicService.createSyllabusConfig(syllabus_id, key, value);
      res.status(201).json(result);
    } catch (err: any) { res.status(400).json({ message: err?.message ?? "Failed" }); }
  },
  async updateSyllabusConfig(req: Request, res: Response) {
    const { id } = syllabusConfigIdParamSchema.parse(req.params);
    const data   = updateSyllabusConfigSchema.parse(req.body);
    const result = await academicService.updateSyllabusConfig(id, data);
    res.json(result);
  },
  async deleteSyllabusConfig(req: Request, res: Response) {
    const { id } = syllabusConfigIdParamSchema.parse(req.params);
    await academicService.deleteSyllabusConfig(id);
    res.json({ message: "Deleted" });
  },

  // ─── SEO landing pages ───────────────────────────────────────────────────
  async getSeoSyllabusList(_req: Request, res: Response) {
    const data = await academicService.getSeoSyllabusList();
    res.json(data);
  },

  async getSyllabusLandingBySlug(req: Request, res: Response) {
    const slug = String(req.params.slug ?? "").trim();
    if (!slug) { res.status(400).json({ message: "slug required" }); return; }
    const data = await academicService.getSyllabusLandingBySlug(slug);
    if (!data)  { res.status(404).json({ message: "Not found" }); return; }
    res.json(data);
  },

  // ─── Yearly papers ───────────────────────────────────────────────────────
  async getYearlyPapers(req: Request, res: Response) {
    const id = Number(req.params.id);
    const data = await academicService.getYearlyPapers(id);
    res.json(data);
  },

  async createYearlyPaper(req: Request, res: Response) {
    try {
      const id     = Number(req.params.id);
      const result = await academicService.createYearlyPaper(id, req.body);
      res.status(201).json(result);
    } catch (err: any) { res.status(400).json({ message: err?.message ?? "Failed" }); }
  },

  async updateYearlyPaper(req: Request, res: Response) {
    const id     = Number(req.params.id);
    const result = await academicService.updateYearlyPaper(id, req.body);
    res.json(result);
  },

  async deleteYearlyPaper(req: Request, res: Response) {
    const id = Number(req.params.id);
    await academicService.deleteYearlyPaper(id);
    res.json({ message: "Deleted" });
  },

  // ─── FAQs ─────────────────────────────────────────────────────────────────
  async getFaqs(req: Request, res: Response) {
    const id   = Number(req.params.id);
    const data = await academicService.getFaqs(id);
    res.json(data);
  },

  async createFaq(req: Request, res: Response) {
    try {
      const id     = Number(req.params.id);
      const result = await academicService.createFaq(id, req.body);
      res.status(201).json(result);
    } catch (err: any) { res.status(400).json({ message: err?.message ?? "Failed" }); }
  },

  async updateFaq(req: Request, res: Response) {
    const id     = Number(req.params.id);
    const result = await academicService.updateFaq(id, req.body);
    res.json(result);
  },

  async deleteFaq(req: Request, res: Response) {
    const id = Number(req.params.id);
    await academicService.deleteFaq(id);
    res.json({ message: "Deleted" });
  },

  // ─── Sub-pages (admin) ────────────────────────────────────────────────────
  async getSubPages(req: Request, res: Response) {
    const id   = Number(req.params.id);
    const data = await academicService.getSubPages(id);
    res.json(data);
  },

  async createSubPage(req: Request, res: Response) {
    try {
      const id     = Number(req.params.id);
      const result = await academicService.createSubPage(id, req.body);
      res.status(201).json(result);
    } catch (err: any) { res.status(400).json({ message: err?.message ?? "Failed" }); }
  },

  async updateSubPage(req: Request, res: Response) {
    const id     = Number(req.params.id);
    const result = await academicService.updateSubPage(id, req.body);
    res.json(result);
  },

  async deleteSubPage(req: Request, res: Response) {
    const id = Number(req.params.id);
    await academicService.deleteSubPage(id);
    res.json({ message: "Deleted" });
  },

  // ─── Sub-page FAQs (admin) ────────────────────────────────────────────────
  async getSubPageFaqs(req: Request, res: Response) {
    const id   = Number(req.params.id);
    const data = await academicService.getSubPageFaqs(id);
    res.json(data);
  },

  async createSubPageFaq(req: Request, res: Response) {
    try {
      const id     = Number(req.params.id);
      const result = await academicService.createSubPageFaq(id, req.body);
      res.status(201).json(result);
    } catch (err: any) { res.status(400).json({ message: err?.message ?? "Failed" }); }
  },

  async updateSubPageFaq(req: Request, res: Response) {
    const id     = Number(req.params.id);
    const result = await academicService.updateSubPageFaq(id, req.body);
    res.json(result);
  },

  async deleteSubPageFaq(req: Request, res: Response) {
    const id = Number(req.params.id);
    await academicService.deleteSubPageFaq(id);
    res.json({ message: "Deleted" });
  },

  // ─── Sub-pages (public) ───────────────────────────────────────────────────
  async getSubPagePublic(req: Request, res: Response) {
    const { boardSlug, gradeSlug, subjectSlug, pageSlug } = req.params;
    const data = await academicService.getSubPagePublic(String(boardSlug), String(gradeSlug), String(subjectSlug), String(pageSlug));
    if (!data) { res.status(404).json({ message: "Not found" }); return; }
    res.json(data);
  },

  async listSubPageSlugs(req: Request, res: Response) {
    const { boardSlug, gradeSlug, subjectSlug } = req.params;
    const data = await academicService.listSubPageSlugs(String(boardSlug), String(gradeSlug), String(subjectSlug));
    res.json(data);
  },

  async getAllSubPageSlugsForSitemap(req: Request, res: Response) {
    const data = await academicService.getAllSubPageSlugsForSitemap();
    res.json(data);
  },

  // ─── Questions (admin) ────────────────────────────────────────────────────
  async getQuestions(req: Request, res: Response) {
    const data = await academicService.getQuestions(Number(req.params.id));
    res.json(data);
  },

  async createQuestion(req: Request, res: Response) {
    try {
      const result = await academicService.createQuestion(Number(req.params.id), req.body);
      res.status(201).json(result);
    } catch (err: any) { res.status(400).json({ message: err?.message ?? "Failed" }); }
  },

  async updateQuestion(req: Request, res: Response) {
    const result = await academicService.updateQuestion(Number(req.params.id), req.body);
    res.json(result);
  },

  async deleteQuestion(req: Request, res: Response) {
    await academicService.deleteQuestion(Number(req.params.id));
    res.json({ message: "Deleted" });
  },

  // ─── Questions (public) ───────────────────────────────────────────────────
  async getQuestionPublic(req: Request, res: Response) {
    const { boardSlug, gradeSlug, subjectSlug, pageSlug, questionSlug } = req.params;
    const data = await academicService.getQuestionPublic(String(boardSlug), String(gradeSlug), String(subjectSlug), String(pageSlug), String(questionSlug));
    if (!data) { res.status(404).json({ message: "Not found" }); return; }
    res.json(data);
  },

  async getAllQuestionSlugsForSitemap(req: Request, res: Response) {
    const data = await academicService.getAllQuestionSlugsForSitemap();
    res.json(data);
  },

  // ─── Books ────────────────────────────────────────────────────────────────
  async getBooks(req: Request, res: Response) {
    res.json(await academicService.getBooks(Number(req.params.id)));
  },
  async getBookBySlug(req: Request, res: Response) {
    const { boardSlug, gradeSlug, subjectSlug, bookSlug } = req.params;
    const data = await academicService.getBookBySlug(String(boardSlug), String(gradeSlug), String(subjectSlug), String(bookSlug));
    if (!data) { res.status(404).json({ message: "Not found" }); return; }
    res.json(data);
  },
  async getBooksForSyllabus(req: Request, res: Response) {
    const { boardSlug, gradeSlug, subjectSlug } = req.params;
    res.json(await academicService.getBooksForSyllabus(String(boardSlug), String(gradeSlug), String(subjectSlug)));
  },
  async getAllBookSlugsForSitemap(req: Request, res: Response) {
    res.json(await academicService.getAllBookSlugsForSitemap());
  },
  async createBook(req: Request, res: Response) {
    try { res.status(201).json(await academicService.createBook(Number(req.params.id), req.body)); }
    catch (err: any) { res.status(400).json({ message: err?.message ?? "Failed" }); }
  },
  async updateBook(req: Request, res: Response) {
    res.json(await academicService.updateBook(Number(req.params.id), req.body));
  },
  async deleteBook(req: Request, res: Response) {
    await academicService.deleteBook(Number(req.params.id));
    res.json({ message: "Deleted" });
  },

  // ─── Book Chapters ────────────────────────────────────────────────────────
  async getBookChapters(req: Request, res: Response) {
    res.json(await academicService.getBookChapters(Number(req.params.id)));
  },
  async getChapterBySlug(req: Request, res: Response) {
    const { boardSlug, gradeSlug, subjectSlug, bookSlug, chapterSlug } = req.params;
    const data = await academicService.getChapterBySlug(String(boardSlug), String(gradeSlug), String(subjectSlug), String(bookSlug), String(chapterSlug));
    if (!data) { res.status(404).json({ message: "Not found" }); return; }
    res.json(data);
  },
  async getAllChapterSlugsForSitemap(req: Request, res: Response) {
    res.json(await academicService.getAllChapterSlugsForSitemap());
  },
  async createBookChapter(req: Request, res: Response) {
    try { res.status(201).json(await academicService.createBookChapter(Number(req.params.id), req.body)); }
    catch (err: any) { res.status(400).json({ message: err?.message ?? "Failed" }); }
  },
  async updateBookChapter(req: Request, res: Response) {
    res.json(await academicService.updateBookChapter(Number(req.params.id), req.body));
  },
  async deleteBookChapter(req: Request, res: Response) {
    await academicService.deleteBookChapter(Number(req.params.id));
    res.json({ message: "Deleted" });
  },

  // ─── Book Questions ───────────────────────────────────────────────────────
  async getBookQuestions(req: Request, res: Response) {
    res.json(await academicService.getBookQuestions(Number(req.params.id)));
  },
  async getBookQuestionBySlug(req: Request, res: Response) {
    const { boardSlug, gradeSlug, subjectSlug, bookSlug, chapterSlug, questionSlug } = req.params;
    const data = await academicService.getBookQuestionBySlug(String(boardSlug), String(gradeSlug), String(subjectSlug), String(bookSlug), String(chapterSlug), String(questionSlug));
    if (!data) { res.status(404).json({ message: "Not found" }); return; }
    res.json(data);
  },
  async getAllBookQuestionSlugsForSitemap(req: Request, res: Response) {
    res.json(await academicService.getAllBookQuestionSlugsForSitemap());
  },
  async createBookQuestion(req: Request, res: Response) {
    try { res.status(201).json(await academicService.createBookQuestion(Number(req.params.id), req.body)); }
    catch (err: any) { res.status(400).json({ message: err?.message ?? "Failed" }); }
  },
  async updateBookQuestion(req: Request, res: Response) {
    res.json(await academicService.updateBookQuestion(Number(req.params.id), req.body));
  },
  async deleteBookQuestion(req: Request, res: Response) {
    await academicService.deleteBookQuestion(Number(req.params.id));
    res.json({ message: "Deleted" });
  },
};
