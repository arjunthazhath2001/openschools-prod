import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../modules/academic/academic.repository.js", () => ({
  academicRepository: {
    getSubjects:                      vi.fn(),
    getActiveSubjects:                vi.fn(),
    createSubject:                    vi.fn(),
    updateSubject:                    vi.fn(),
    findSubjectByName:                vi.fn(),
    getDifficultyLevels:              vi.fn(),
    createDifficulty:                 vi.fn(),
    updateDifficulty:                 vi.fn(),
    getMasterMarks:                   vi.fn(),
    getActiveMarks:                   vi.fn(),
    createMark:                       vi.fn(),
    updateMark:                       vi.fn(),
    getSyllabi:                       vi.fn(),
    getSyllabusById:                  vi.fn(),
    updateSyllabus:                   vi.fn(),
    cascadeSyllabusActive:            vi.fn(),
    deleteSyllabus:                   vi.fn(),
    createSyllabus:                   vi.fn(),
    getActiveGrades:                  vi.fn(),
    getPublicSchoolBoards:            vi.fn(),
    getGradesForBoardSlug:            vi.fn(),
    getSubjectsForBoardAndGradeSlug:  vi.fn(),
    getSyllabusForBoardGradeSubject:  vi.fn(),
    // Used inside generateSyllabusDefaults (called by createSyllabus)
    getInstitutionById:               vi.fn(),
    getSubjectById:                   vi.fn(),
    getLanguageById:                  vi.fn(),
    getBoardById:                     vi.fn(),
    getCountryById:                   vi.fn(),
    getGradeById:                     vi.fn(),
    getStateById:                     vi.fn(),
    getAffiliatedUniversityById:      vi.fn(),
    getProgramById:                   vi.fn(),
    getSpecializationById:            vi.fn(),
    getSemesterById:                  vi.fn(),
    getCompetitiveExamById:           vi.fn(),
  },
}));

import { academicService } from "../../modules/academic/academic.service.js";
import { academicRepository } from "../../modules/academic/academic.repository.js";

const repo = vi.mocked(academicRepository);

beforeEach(() => vi.clearAllMocks());

// ─────────────────────────────────────────────────────────────────────────────
// createSubject
// ─────────────────────────────────────────────────────────────────────────────

describe("academicService.createSubject", () => {
  it("throws 'Name required' for an empty string", async () => {
    await expect(academicService.createSubject("")).rejects.toThrow("Name required");
    expect(repo.createSubject).not.toHaveBeenCalled();
  });

  it("throws 'Name required' for a whitespace-only string", async () => {
    await expect(academicService.createSubject("   ")).rejects.toThrow("Name required");
  });

  it("trims whitespace before saving", async () => {
    repo.createSubject.mockResolvedValueOnce({ id: 1, name: "Mathematics" });
    await academicService.createSubject("  Mathematics  ");
    expect(repo.createSubject).toHaveBeenCalledWith("Mathematics");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// createDifficulty
// ─────────────────────────────────────────────────────────────────────────────

describe("academicService.createDifficulty", () => {
  it("throws 'Level required' for an empty string", async () => {
    await expect(academicService.createDifficulty("")).rejects.toThrow("Level required");
    expect(repo.createDifficulty).not.toHaveBeenCalled();
  });

  it("trims and delegates to the repository", async () => {
    repo.createDifficulty.mockResolvedValueOnce({ id: 1, level: "Easy" });
    await academicService.createDifficulty("  Easy  ");
    expect(repo.createDifficulty).toHaveBeenCalledWith("Easy");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// bulkUploadSubjects
// ─────────────────────────────────────────────────────────────────────────────

describe("academicService.bulkUploadSubjects", () => {
  it("returns all-zero stats for an empty input array", async () => {
    const stats = await academicService.bulkUploadSubjects([]);
    expect(stats).toEqual({ inserted: 0, skipped: 0, skippedRows: 0 });
  });

  it("increments skippedRows for a row with a blank subject name", async () => {
    const stats = await academicService.bulkUploadSubjects([{ subject: "" }, { subject: "   " }]);
    expect(stats.skippedRows).toBe(2);
    expect(repo.createSubject).not.toHaveBeenCalled();
  });

  it("increments skipped when the subject already exists in the DB", async () => {
    repo.findSubjectByName.mockResolvedValueOnce({ id: 1, name: "Physics" });
    const stats = await academicService.bulkUploadSubjects([{ subject: "Physics" }]);
    expect(stats.skipped).toBe(1);
    expect(stats.inserted).toBe(0);
  });

  it("increments inserted for a subject that does not yet exist", async () => {
    repo.findSubjectByName.mockResolvedValueOnce(null);
    repo.createSubject.mockResolvedValueOnce({ id: 2, name: "Chemistry" });
    const stats = await academicService.bulkUploadSubjects([{ subject: "Chemistry" }]);
    expect(stats.inserted).toBe(1);
  });

  it("handles a mixed batch: insert + skip + skippedRow", async () => {
    repo.findSubjectByName
      .mockResolvedValueOnce(null)           // "Chemistry" → new
      .mockResolvedValueOnce({ id: 1 });     // "Physics" → existing
    repo.createSubject.mockResolvedValueOnce({ id: 2 });

    const stats = await academicService.bulkUploadSubjects([
      { subject: "Chemistry" },
      { subject: "Physics" },
      { subject: "" },
    ]);

    expect(stats.inserted).toBe(1);
    expect(stats.skipped).toBe(1);
    expect(stats.skippedRows).toBe(1);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// updateSyllabus — cascade behaviour
// ─────────────────────────────────────────────────────────────────────────────

describe("academicService.updateSyllabus", () => {
  it("cascades is_active to child records when is_active is in the update payload", async () => {
    repo.updateSyllabus.mockResolvedValueOnce({ id: 10, is_active: false });
    repo.cascadeSyllabusActive.mockResolvedValueOnce(undefined);

    await academicService.updateSyllabus(10, { is_active: false });

    expect(repo.cascadeSyllabusActive).toHaveBeenCalledWith(10, false);
  });

  it("does NOT cascade when is_active is absent from the payload", async () => {
    repo.updateSyllabus.mockResolvedValueOnce({ id: 10, title: "Updated Title" });

    await academicService.updateSyllabus(10, { title: "Updated Title" });

    expect(repo.cascadeSyllabusActive).not.toHaveBeenCalled();
  });
});
