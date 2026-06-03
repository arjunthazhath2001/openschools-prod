import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../modules/competitive-exams/competitive-exams.repository.js", () => ({
  competitiveExamsRepository: {
    getExams:              vi.fn(),
    getActiveExams:        vi.fn(),
    createExam:            vi.fn(),
    updateExam:            vi.fn(),
    findOrCreateExam:      vi.fn(),
    getLevels:             vi.fn(),
    getActiveLevelsByExam: vi.fn(),
    createLevel:           vi.fn(),
    updateLevel:           vi.fn(),
    findOrCreateLevel:     vi.fn(),
    getPapers:             vi.fn(),
    getActivePapersByExam: vi.fn(),
    createPaper:           vi.fn(),
    updatePaper:           vi.fn(),
    findOrCreatePaper:     vi.fn(),
  },
}));

import { competitiveExamsService } from "../../modules/competitive-exams/competitive-exams.service.js";
import { competitiveExamsRepository } from "../../modules/competitive-exams/competitive-exams.repository.js";

const repo = vi.mocked(competitiveExamsRepository);

beforeEach(() => vi.clearAllMocks());

// ─────────────────────────────────────────────────────────────────────────────
// createExam
// ─────────────────────────────────────────────────────────────────────────────

describe("competitiveExamsService.createExam", () => {
  it("throws 'Name required' for an empty string", async () => {
    await expect(competitiveExamsService.createExam("")).rejects.toThrow("Name required");
    expect(repo.createExam).not.toHaveBeenCalled();
  });

  it("throws 'Name required' for a whitespace-only string", async () => {
    await expect(competitiveExamsService.createExam("   ")).rejects.toThrow("Name required");
  });

  it("trims the name and delegates to the repository", async () => {
    repo.createExam.mockResolvedValueOnce({ id: 1, name: "JEE" });
    await competitiveExamsService.createExam("  JEE  ");
    expect(repo.createExam).toHaveBeenCalledWith("JEE");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// createLevel
// ─────────────────────────────────────────────────────────────────────────────

describe("competitiveExamsService.createLevel", () => {
  it("throws 'Name required' for an empty name", async () => {
    await expect(competitiveExamsService.createLevel(1, "")).rejects.toThrow("Name required");
    expect(repo.createLevel).not.toHaveBeenCalled();
  });

  it("trims and delegates to the repository", async () => {
    repo.createLevel.mockResolvedValueOnce({ id: 1, name: "Mains" });
    await competitiveExamsService.createLevel(1, "  Mains  ");
    expect(repo.createLevel).toHaveBeenCalledWith(1, "Mains");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// createPaper
// ─────────────────────────────────────────────────────────────────────────────

describe("competitiveExamsService.createPaper", () => {
  it("throws 'Name required' for an empty name", async () => {
    await expect(competitiveExamsService.createPaper(1, "")).rejects.toThrow("Name required");
    expect(repo.createPaper).not.toHaveBeenCalled();
  });

  it("trims the name and forwards the optional level id", async () => {
    repo.createPaper.mockResolvedValueOnce({ id: 1, name: "2024 Paper 1" });
    await competitiveExamsService.createPaper(1, " 2024 Paper 1 ", 3);
    expect(repo.createPaper).toHaveBeenCalledWith(1, "2024 Paper 1", 3);
  });

  it("passes undefined when no level id is provided", async () => {
    repo.createPaper.mockResolvedValueOnce({ id: 2, name: "Sample Paper" });
    await competitiveExamsService.createPaper(1, "Sample Paper");
    expect(repo.createPaper).toHaveBeenCalledWith(1, "Sample Paper", undefined);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// bulkUpload — exam stats
// ─────────────────────────────────────────────────────────────────────────────

describe("competitiveExamsService.bulkUpload", () => {
  it("returns zero stats for an empty input array", async () => {
    const stats = await competitiveExamsService.bulkUpload([]);
    expect(stats).toEqual({ inserted: 0, skipped: 0, skippedRows: 0 });
  });

  it("increments skippedRows for rows with blank exam names", async () => {
    const stats = await competitiveExamsService.bulkUpload([{ exam: "" }, { exam: "   " }]);
    expect(stats.skippedRows).toBe(2);
    expect(repo.findOrCreateExam).not.toHaveBeenCalled();
  });

  it("increments inserted when a new exam is created", async () => {
    repo.findOrCreateExam.mockResolvedValueOnce({ created: true, record: { id: 1, name: "NEET" } });
    const stats = await competitiveExamsService.bulkUpload([{ exam: "NEET" }]);
    expect(stats.inserted).toBe(1);
    expect(stats.skipped).toBe(0);
  });

  it("increments skipped when the exam already exists", async () => {
    repo.findOrCreateExam.mockResolvedValueOnce({ created: false, record: { id: 1, name: "JEE" } });
    const stats = await competitiveExamsService.bulkUpload([{ exam: "JEE" }]);
    expect(stats.skipped).toBe(1);
    expect(stats.inserted).toBe(0);
  });

  it("handles a mixed batch correctly", async () => {
    repo.findOrCreateExam
      .mockResolvedValueOnce({ created: true,  record: { id: 1 } }) // NEET → new
      .mockResolvedValueOnce({ created: false, record: { id: 2 } }); // JEE  → existing

    const stats = await competitiveExamsService.bulkUpload([
      { exam: "NEET" },
      { exam: "JEE" },
      { exam: "" },
    ]);

    expect(stats.inserted).toBe(1);
    expect(stats.skipped).toBe(1);
    expect(stats.skippedRows).toBe(1);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// bulkUploadLevels
// ─────────────────────────────────────────────────────────────────────────────

describe("competitiveExamsService.bulkUploadLevels", () => {
  it("skips rows where exam or level name is blank", async () => {
    const stats = await competitiveExamsService.bulkUploadLevels([
      { exam: "",    level: "Mains" },
      { exam: "JEE", level: "" },
    ]);
    expect(stats.skippedRows).toBe(2);
    expect(repo.findOrCreateExam).not.toHaveBeenCalled();
  });

  it("inserts a new level under an existing (or newly created) exam", async () => {
    repo.findOrCreateExam.mockResolvedValueOnce({ created: false, record: { id: 1, name: "JEE" } });
    repo.findOrCreateLevel.mockResolvedValueOnce({ created: true, record: { id: 5, name: "Mains" } });

    const stats = await competitiveExamsService.bulkUploadLevels([{ exam: "JEE", level: "Mains" }]);

    expect(stats.inserted).toBe(1);
    expect(repo.findOrCreateLevel).toHaveBeenCalledWith(1, "Mains");
  });

  it("counts as skipped when the level already exists", async () => {
    repo.findOrCreateExam.mockResolvedValueOnce({ created: false, record: { id: 1, name: "JEE" } });
    repo.findOrCreateLevel.mockResolvedValueOnce({ created: false, record: { id: 5, name: "Mains" } });

    const stats = await competitiveExamsService.bulkUploadLevels([{ exam: "JEE", level: "Mains" }]);

    expect(stats.skipped).toBe(1);
    expect(stats.inserted).toBe(0);
  });
});
