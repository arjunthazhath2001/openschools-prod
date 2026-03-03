import { higherEducationRepository } from "./higher-education.repository.js";

export const higherEducationService = {
  // ─── AFFILIATED UNIVERSITY ────────────────────────────────────────────────

  async getAdminUniversities() { return higherEducationRepository.getUniversities(); },
  async getPublicUniversities() { return higherEducationRepository.getActiveUniversities(); },

  async createUniversity(name: string) {
    const trimmed = name?.trim();
    if (!trimmed) throw new Error("Name required");
    return higherEducationRepository.createUniversity(trimmed);
  },

  async updateUniversity(id: number, data: any) {
    return higherEducationRepository.updateUniversity(id, data);
  },

  // ─── PROGRAM ─────────────────────────────────────────────────────────────

  async getAdminPrograms() { return higherEducationRepository.getPrograms(); },
  async getPublicPrograms() { return higherEducationRepository.getActivePrograms(); },

  async createProgram(name: string) {
    const trimmed = name?.trim();
    if (!trimmed) throw new Error("Name required");
    return higherEducationRepository.createProgram(trimmed);
  },

  async updateProgram(id: number, data: any) {
    return higherEducationRepository.updateProgram(id, data);
  },

  // ─── SPECIALIZATION ───────────────────────────────────────────────────────

  async getAdminSpecializations(program_id?: number) {
    return higherEducationRepository.getSpecializations(program_id);
  },

  async getPublicSpecializations(program_id?: number) {
    return higherEducationRepository.getActiveSpecializations(program_id);
  },

  async createSpecialization(name: string, program_id: number) {
    const trimmed = name?.trim();
    if (!trimmed) throw new Error("Name required");
    return higherEducationRepository.createSpecialization(trimmed, program_id);
  },

  async updateSpecialization(id: number, data: any) {
    return higherEducationRepository.updateSpecialization(id, data);
  },

  // ─── SEMESTER ────────────────────────────────────────────────────────────

  async getAdminSemesters() { return higherEducationRepository.getSemesters(); },
  async getPublicSemesters() { return higherEducationRepository.getActiveSemesters(); },

  async createSemester(number: number) {
    return higherEducationRepository.createSemester(number);
  },

  async updateSemester(id: number, data: any) {
    return higherEducationRepository.updateSemester(id, data);
  },

  // ─── BULK UPLOAD (universities) ───────────────────────────────────────────

  async bulkUploadUniversities(rows: Array<{ university: string }>) {
    const stats = { inserted: 0, skipped: 0, skippedRows: 0 };
    for (const row of rows) {
      const name = row.university?.trim();
      if (!name) { stats.skippedRows++; continue; }
      const { created } = await higherEducationRepository.findOrCreateUniversity(name);
      if (created) stats.inserted++;
      else stats.skipped++;
    }
    return stats;
  },

  // ─── BULK UPLOAD (programs + specializations) ─────────────────────────────

  async bulkUpload(rows: Array<{ program: string; specialization: string }>) {
    const stats = {
      programs:        { inserted: 0, skipped: 0 },
      specializations: { inserted: 0, skipped: 0 },
      skippedRows:     0,
    };

    for (const row of rows) {
      const programName       = row.program?.trim();
      const specializationName = row.specialization?.trim();
      if (!programName || !specializationName) { stats.skippedRows++; continue; }

      const { record: program, created: programCreated } =
        await higherEducationRepository.findOrCreateProgram(programName);
      if (programCreated) stats.programs.inserted++;
      else stats.programs.skipped++;

      const { created: specCreated } =
        await higherEducationRepository.findOrCreateSpecialization(specializationName, program.id);
      if (specCreated) stats.specializations.inserted++;
      else stats.specializations.skipped++;
    }

    return stats;
  },
};
