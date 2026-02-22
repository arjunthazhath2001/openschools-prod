import { questionsRepository } from "./questions.repository.js";

export const questionsService = {
  // ─── Question Modes ───────────────────────────────────────────────────────
  getModes: () => questionsRepository.getModes(),

  createMode: async (name: "PRACTICE" | "CONTEST" | "PAPER") => {
    const existing = await questionsRepository.findModeByName(name);
    if (existing) throw new Error(`Mode "${name}" already exists`);
    return questionsRepository.createMode(name);
  },

  updateMode: (id: number, data: any) => questionsRepository.updateMode(id, data),

  // ─── Generation Batches ───────────────────────────────────────────────────
  getBatches: (filters: { syllabus_id?: number; mode_id?: number; chapter_id?: number }) => {
    const where: Record<string, unknown> = {};
    if (filters.syllabus_id !== undefined) where.syllabus_id = filters.syllabus_id;
    if (filters.mode_id     !== undefined) where.mode_id     = filters.mode_id;
    if (filters.chapter_id  !== undefined) where.chapter_id  = filters.chapter_id;
    return questionsRepository.getBatches(where);
  },

  updateBatch: (id: number, data: any) => questionsRepository.updateBatch(id, data),

  // ─── Questions ────────────────────────────────────────────────────────────
  getQuestions: (filters: { batch_id?: number; syllabus_id?: number; chapter_id?: number; subtopic_id?: number }) => {
    const where: Record<string, unknown> = {};
    if (filters.batch_id    !== undefined) where.generation_batch_id = filters.batch_id;
    if (filters.syllabus_id !== undefined) where.syllabus_id         = filters.syllabus_id;
    if (filters.chapter_id  !== undefined) where.chapter_id          = filters.chapter_id;
    if (filters.subtopic_id !== undefined) where.subtopic_id         = filters.subtopic_id;
    return questionsRepository.getQuestions(where);
  },

  updateQuestion: (id: number, data: any) => questionsRepository.updateQuestion(id, data),
};
