import { competitiveExamsRepository } from "./competitive-exams.repository.js";

export const competitiveExamsService = {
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
};
