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
    rows: Array<{ school: string; board: string; district: string }>
  ) {
    const stats: {
      schools:     { inserted: number; skipped: number };
      skippedRows: number;
      errors:      Array<{ row: number; reason: string }>;
    } = {
      schools:     { inserted: 0, skipped: 0 },
      skippedRows: 0,
      errors:      [],
    };

    for (let i = 0; i < rows.length; i++) {
      const row          = rows[i]!;
      const schoolName   = row.school?.trim();
      const boardName    = row.board?.trim();
      const districtName = row.district?.trim();

      if (!schoolName || !boardName || !districtName) {
        stats.skippedRows++;
        continue;
      }

      const [boardExact, district] = await Promise.all([
        institutionsRepository.findBoardByName(boardName),
        institutionsRepository.findDistrictByName(districtName),
      ]);

      // Accept "Kerala State Board", "TN State Board", etc. → map to generic "State" board
      const board = boardExact ?? (
        /state\s*board/i.test(boardName)
          ? await institutionsRepository.findBoardByName("State")
          : null
      );

      if (!board && !district) {
        stats.errors.push({ row: i + 1, reason: `Board "${boardName}" and district "${districtName}" not found` });
        stats.skippedRows++;
        continue;
      }
      if (!board) {
        stats.errors.push({ row: i + 1, reason: `Board "${boardName}" not found` });
        stats.skippedRows++;
        continue;
      }
      if (!district) {
        stats.errors.push({ row: i + 1, reason: `District "${districtName}" not found` });
        stats.skippedRows++;
        continue;
      }

      const { created } = await institutionsRepository.findOrCreateSchool(schoolName, board.id, district.id);
      if (created) stats.schools.inserted++;
      else stats.schools.skipped++;
    }

    return stats;
  },
};
