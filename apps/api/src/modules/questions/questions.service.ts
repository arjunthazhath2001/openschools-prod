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

  createType: async (syllabus_id: number, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) throw new Error("Name required");
    return questionsRepository.createType(syllabus_id, trimmed);
  },

  updateType: (id: number, data: any) => questionsRepository.updateType(id, data),

  bulkUploadTypes: async (rows: Array<{ syllabus_id: number; name: string }>) => {
    const stats = { inserted: 0, reactivated: 0, deactivated: 0, skippedRows: 0 };

    // Filter out invalid rows
    const validRows = rows.filter((r) => r.syllabus_id && r.name?.trim());
    stats.skippedRows = rows.length - validRows.length;

    // Group incoming names by syllabus_id
    const incoming = new Map<number, Set<string>>();
    for (const r of validRows) {
      const name = r.name.trim();
      if (!incoming.has(r.syllabus_id)) incoming.set(r.syllabus_id, new Set());
      incoming.get(r.syllabus_id)!.add(name);
    }

    const syllabusIds = [...incoming.keys()];
    const existing   = await questionsRepository.getTypesBySyllabusIds(syllabusIds);

    // Build lookup: syllabus_id → name → existing record
    const lookup = new Map<string, typeof existing[0]>();
    for (const t of existing) lookup.set(`${t.syllabus_id}::${t.name}`, t);

    // Deactivate types whose names are NOT in the new list for their syllabus
    const toDeactivate = existing.filter((t) => !incoming.get(t.syllabus_id)?.has(t.name));
    if (toDeactivate.length) {
      await questionsRepository.deactivateTypes(toDeactivate.map((t) => t.id));
      stats.deactivated = toDeactivate.length;
    }

    // Insert new or reactivate existing for each incoming row
    for (const r of validRows) {
      const name = r.name.trim();
      const key  = `${r.syllabus_id}::${name}`;
      const rec  = lookup.get(key);
      if (!rec) {
        await questionsRepository.createType(r.syllabus_id, name);
        stats.inserted++;
      } else if (!rec.is_active) {
        await questionsRepository.activateType(rec.id);
        stats.reactivated++;
      }
      // already active with correct name → no-op
    }

    return stats;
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

  // ─── Questions ────────────────────────────────────────────────────────────
  getQuestion: (id: number) => questionsRepository.getQuestion(id),

  getQuestions: (filters: { batch_id?: number; syllabus_id?: number; unit_id?: number; chapter_id?: number; subtopic_id?: number; mark_id?: number; difficulty_level_id?: number; question_type_id?: number; mode_id?: number; is_approved?: boolean; is_active?: boolean; exam_track?: "BASIC" | "STANDARD" }) => {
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
    return questionsRepository.getQuestions(where);
  },

  updateQuestion: (id: number, data: any) => questionsRepository.updateQuestion(id, data),
};
