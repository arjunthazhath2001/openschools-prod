import { institutionsRepository } from "./institutions.repository.js";

export const institutionsService = {
  // ─── INSTITUTION ──────────────────────────────────────────────────────────────

  async getAdminInstitutions() {
    return institutionsRepository.getInstitutions();
  },

  async getPublicInstitutions() {
    return institutionsRepository.getActiveInstitutions();
  },

  async createInstitution(name: string) {
    const trimmed = name?.trim();
    if (!trimmed) throw new Error("Name required");
    return institutionsRepository.createInstitution(trimmed);
  },

  async updateInstitution(id: number, data: any) {
    return institutionsRepository.updateInstitution(id, data);
  },

  // ─── BOARD ───────────────────────────────────────────────────────────────────

  async getAdminBoards() {
    return institutionsRepository.getBoards();
  },

  async getPublicBoards() {
    return institutionsRepository.getActiveBoards();
  },

  async createBoard(name: string) {
    const trimmed = name?.trim();
    if (!trimmed) throw new Error("Name required");
    return institutionsRepository.createBoard(trimmed);
  },

  async updateBoard(id: number, data: any) {
    return institutionsRepository.updateBoard(id, data);
  },

  // ─── GRADE ───────────────────────────────────────────────────────────────────

  async getAdminGrades() {
    return institutionsRepository.getGrades();
  },

  async getPublicGrades() {
    return institutionsRepository.getActiveGrades();
  },

  async createGrade(name: string) {
    const trimmed = name?.trim();
    if (!trimmed) throw new Error("Name required");
    return institutionsRepository.createGrade(trimmed);
  },

  async updateGrade(id: number, data: any) {
    return institutionsRepository.updateGrade(id, data);
  },

  // ─── SCHOOL ──────────────────────────────────────────────────────────────────

  async getAdminSchools(board_id?: number, district_id?: number, state_id?: number, country_id?: number) {
    return institutionsRepository.getSchools(board_id, district_id, state_id, country_id);
  },

  async getPublicSchools(board_id?: number, district_id?: number, state_id?: number, country_id?: number) {
    return institutionsRepository.getActiveSchools(board_id, district_id, state_id, country_id);
  },

  async createSchool(name: string, board_id: number, district_id: number) {
    const trimmed = name?.trim();
    if (!trimmed) throw new Error("Name required");
    return institutionsRepository.createSchool(trimmed, board_id, district_id);
  },

  async updateSchool(id: number, data: any) {
    return institutionsRepository.updateSchool(id, data);
  },

  // ─── BULK UPLOAD (schools) ────────────────────────────────────────────────

  async bulkUploadSchools(
    rows: Array<{ school: string; board_id: number; district_id: number }>
  ) {
    const stats: {
      schools:       { inserted: number; skipped: number };
      skippedRows:   number;
      invalidIds:    Array<{ row: number; reason: string }>;
    } = {
      schools:     { inserted: 0, skipped: 0 },
      skippedRows: 0,
      invalidIds:  [],
    };

    for (let i = 0; i < rows.length; i++) {
      const row        = rows[i]!;
      const schoolName = row.school?.trim();
      const boardId    = row.board_id;
      const districtId = row.district_id;

      if (!schoolName || !boardId || !districtId) {
        stats.skippedRows++;
        continue;
      }

      const [board, district] = await Promise.all([
        institutionsRepository.findBoardById(boardId),
        institutionsRepository.findDistrictById(districtId),
      ]);

      if (!board && !district) {
        stats.invalidIds.push({ row: i + 1, reason: `board_id ${boardId} and district_id ${districtId} not found` });
        stats.skippedRows++;
        continue;
      }
      if (!board) {
        stats.invalidIds.push({ row: i + 1, reason: `board_id ${boardId} not found` });
        stats.skippedRows++;
        continue;
      }
      if (!district) {
        stats.invalidIds.push({ row: i + 1, reason: `district_id ${districtId} not found` });
        stats.skippedRows++;
        continue;
      }

      const { created } = await institutionsRepository.findOrCreateSchool(schoolName, boardId, districtId);
      if (created) stats.schools.inserted++;
      else stats.schools.skipped++;
    }

    return stats;
  },
};
