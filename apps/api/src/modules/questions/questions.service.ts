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

  // ─── Question Types ───────────────────────────────────────────────────────
  getTypes: (filters: { syllabus_id?: number }) =>
    questionsRepository.getTypes(filters.syllabus_id),

  getAvailableTypes: (filters: { syllabus_id: number; unit_id?: number; chapter_id?: number }) =>
    questionsRepository.getAvailableTypes(filters.syllabus_id, filters.unit_id, filters.chapter_id),

  getAvailableMarks: (filters: { syllabus_id: number; unit_id?: number; chapter_id?: number }) =>
    questionsRepository.getAvailableMarks(filters.syllabus_id, filters.unit_id, filters.chapter_id),

  createType: async (syllabus_id: number, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) throw new Error("Name required");
    return questionsRepository.createType(syllabus_id, trimmed);
  },

  updateType: async (id: number, data: any) => {
    const result = await questionsRepository.updateType(id, data);
    // Cascade: deactivating a type deactivates all its questions
    if (data.is_active === false) {
      await questionsRepository.nullifyTypeOnBatches(id);
      await questionsRepository.deactivateQuestionsByType(id);
    }
    return result;
  },

  bulkUploadTypes: async (rows: Array<{ syllabus_id: number; name: string }>) => {
    const stats = { inserted: 0, skipped: 0, skippedRows: 0 };
    for (const row of rows) {
      if (!row.syllabus_id || !row.name?.trim()) { stats.skippedRows++; continue; }
      const existing = await questionsRepository.findTypeByName(row.syllabus_id, row.name.trim());
      if (existing) { stats.skipped++; continue; }
      await questionsRepository.createType(row.syllabus_id, row.name.trim());
      stats.inserted++;
    }
    return stats;
  },

  deleteType: async (id: number) => {
    // Nullify FK references before deleting so no constraint error
    await questionsRepository.nullifyTypeOnQuestions(id);
    await questionsRepository.nullifyTypeOnBatches(id);
    return questionsRepository.deleteType(id);
  },

  // ─── Generation Batches ───────────────────────────────────────────────────
  getBatches: (filters: { syllabus_id?: number; mode_id?: number; chapter_id?: number }) => {
    const where: Record<string, unknown> = {};
    if (filters.syllabus_id !== undefined) where.syllabus_id = filters.syllabus_id;
    if (filters.mode_id     !== undefined) where.mode_id     = filters.mode_id;
    if (filters.chapter_id  !== undefined) where.chapter_id  = filters.chapter_id;
    return questionsRepository.getBatches(where);
  },

  updateBatch: (id: number, data: any) => {
    if (data.is_active === false) {
      return questionsRepository.deactivateBatchWithQuestions(id);
    }
    return questionsRepository.updateBatch(id, data);
  },

  deleteBatch: (id: number) => questionsRepository.deleteBatch(id),

  // ─── Questions ────────────────────────────────────────────────────────────
  getQuestion: (id: number) => questionsRepository.getQuestion(id),

  getQuestions: (filters: { batch_id?: number; syllabus_id?: number; unit_id?: number; chapter_id?: number; subtopic_id?: number; mark_id?: number; difficulty_level_id?: number; question_type_id?: number; mode_id?: number; is_approved?: boolean; is_active?: boolean; exam_track?: "BASIC" | "STANDARD"; is_competency_based?: boolean }) => {
    const where: Record<string, unknown> = {};
    if (filters.batch_id            !== undefined) where.generation_batch_id = filters.batch_id;
    if (filters.syllabus_id         !== undefined) where.syllabus_id         = filters.syllabus_id;
    // unit_id: filter via chapter relation (only when no chapter_id is specified — chapter already implies a unit)
    if (filters.unit_id !== undefined && filters.chapter_id === undefined) {
      where.chapter = { unit_id: filters.unit_id };
    }
    if (filters.chapter_id          !== undefined) where.chapter_id          = filters.chapter_id;
    if (filters.subtopic_id         !== undefined) where.subtopic_id         = filters.subtopic_id;
    if (filters.mark_id             !== undefined) where.mark_id             = filters.mark_id;
    if (filters.difficulty_level_id !== undefined) where.difficulty_level_id = filters.difficulty_level_id;
    if (filters.question_type_id    !== undefined) where.question_type_id    = filters.question_type_id;
    if (filters.mode_id             !== undefined) where.mode_id             = filters.mode_id;
    if (filters.is_approved         !== undefined) where.is_approved         = filters.is_approved;
    if (filters.is_active           !== undefined) where.is_active           = filters.is_active;
    // exam_track filter: include questions tagged for the chosen track OR null (applies to all).
    if (filters.exam_track !== undefined) {
      where.OR = [{ exam_track: filters.exam_track }, { exam_track: null }];
    }
    if (filters.is_competency_based !== undefined) where.is_competency_based = filters.is_competency_based;
    return questionsRepository.getQuestions(where);
  },

  updateQuestion: (id: number, data: any) => questionsRepository.updateQuestion(id, data),

  deleteQuestion: (id: number) => questionsRepository.deleteQuestion(id),

  getSyllabusStats: () => questionsRepository.getSyllabusStats(),
};
