import { competitiveExamsRepository } from "./competitive-exams.repository.js";

export const competitiveExamsService = {
  // ── Exams ──────────────────────────────────────────────────────────────────
  async getAdminExams() { return competitiveExamsRepository.getExams(); },
  async getPublicExams() { return competitiveExamsRepository.getActiveExams(); },

  async createExam(name: string) {
    const trimmed = name?.trim();
    if (!trimmed) throw new Error("Name required");
    return competitiveExamsRepository.createExam(trimmed);
  },

  async updateExam(id: number, data: any) {
    return competitiveExamsRepository.updateExam(id, data);
  },

  async bulkUpload(rows: Array<{ exam: string }>) {
    const stats = { inserted: 0, skipped: 0, skippedRows: 0 };
    for (const row of rows) {
      const name = row.exam?.trim();
      if (!name) { stats.skippedRows++; continue; }
      const { created } = await competitiveExamsRepository.findOrCreateExam(name);
      if (created) stats.inserted++;
      else stats.skipped++;
    }
    return stats;
  },

  // ── Levels ─────────────────────────────────────────────────────────────────
  async getAdminLevels() { return competitiveExamsRepository.getLevels(); },

  async getPublicLevels(competitive_exam_id: number) {
    return competitiveExamsRepository.getActiveLevelsByExam(competitive_exam_id);
  },

  async createLevel(competitive_exam_id: number, name: string) {
    const trimmed = name?.trim();
    if (!trimmed) throw new Error("Name required");
    return competitiveExamsRepository.createLevel(competitive_exam_id, trimmed);
  },

  async updateLevel(id: number, data: any) {
    return competitiveExamsRepository.updateLevel(id, data);
  },

  async bulkUploadLevels(rows: Array<{ exam: string; level: string }>) {
    const stats = { inserted: 0, skipped: 0, skippedRows: 0 };
    for (const row of rows) {
      const examName  = row.exam?.trim();
      const levelName = row.level?.trim();
      if (!examName || !levelName) { stats.skippedRows++; continue; }
      const { record: exam } = await competitiveExamsRepository.findOrCreateExam(examName);
      const { created }      = await competitiveExamsRepository.findOrCreateLevel(exam.id, levelName);
      if (created) stats.inserted++;
      else stats.skipped++;
    }
    return stats;
  },

  // ── Papers ─────────────────────────────────────────────────────────────────
  async getAdminPapers() { return competitiveExamsRepository.getPapers(); },

  async getPublicPapers(competitive_exam_id: number, exam_level_id?: number) {
    return competitiveExamsRepository.getActivePapersByExam(competitive_exam_id, exam_level_id);
  },

  async createPaper(competitive_exam_id: number, name: string, exam_level_id?: number) {
    const trimmed = name?.trim();
    if (!trimmed) throw new Error("Name required");
    return competitiveExamsRepository.createPaper(competitive_exam_id, trimmed, exam_level_id);
  },

  async updatePaper(id: number, data: any) {
    return competitiveExamsRepository.updatePaper(id, data);
  },

  async bulkUploadPapers(rows: Array<{ exam: string; level?: string; paper: string }>) {
    const stats = { inserted: 0, skipped: 0, skippedRows: 0 };
    for (const row of rows) {
      const examName  = row.exam?.trim();
      const paperName = row.paper?.trim();
      const levelName = row.level?.trim();
      if (!examName || !paperName) { stats.skippedRows++; continue; }
      const { record: exam } = await competitiveExamsRepository.findOrCreateExam(examName);
      let levelId: number | undefined;
      if (levelName) {
        const { record: level } = await competitiveExamsRepository.findOrCreateLevel(exam.id, levelName);
        levelId = level.id;
      }
      const { created } = await competitiveExamsRepository.findOrCreatePaper(exam.id, paperName, levelId);
      if (created) stats.inserted++;
      else stats.skipped++;
    }
    return stats;
  },
};
