import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../modules/questions/questions.repository.js", () => ({
  questionsRepository: {
    getModes:                    vi.fn(),
    findModeByName:              vi.fn(),
    createMode:                  vi.fn(),
    updateMode:                  vi.fn(),
    getTypes:                    vi.fn(),
    getAvailableTypes:           vi.fn(),
    getAvailableMarks:           vi.fn(),
    findTypeByName:              vi.fn(),
    createType:                  vi.fn(),
    updateType:                  vi.fn(),
    nullifyTypeOnBatches:        vi.fn(),
    deactivateQuestionsByType:   vi.fn(),
    nullifyTypeOnQuestions:      vi.fn(),
    deleteType:                  vi.fn(),
    getBatches:                  vi.fn(),
    updateBatch:                 vi.fn(),
    deactivateBatchWithQuestions: vi.fn(),
    deleteBatch:                 vi.fn(),
    getQuestion:                 vi.fn(),
    getQuestions:                vi.fn(),
    updateQuestion:              vi.fn(),
    deleteQuestion:              vi.fn(),
  },
}));

import { questionsService } from "../../modules/questions/questions.service.js";
import { questionsRepository } from "../../modules/questions/questions.repository.js";

const repo = vi.mocked(questionsRepository);

beforeEach(() => vi.clearAllMocks());

// ─────────────────────────────────────────────────────────────────────────────
// createMode — duplicate guard
// ─────────────────────────────────────────────────────────────────────────────

describe("questionsService.createMode", () => {
  it("throws when the mode already exists", async () => {
    repo.findModeByName.mockResolvedValueOnce({ id: 1, name: "PRACTICE" });
    await expect(questionsService.createMode("PRACTICE")).rejects.toThrow(
      'Mode "PRACTICE" already exists',
    );
    expect(repo.createMode).not.toHaveBeenCalled();
  });

  it("creates the mode when it does not yet exist", async () => {
    repo.findModeByName.mockResolvedValueOnce(null);
    repo.createMode.mockResolvedValueOnce({ id: 2, name: "CONTEST" });
    await questionsService.createMode("CONTEST");
    expect(repo.createMode).toHaveBeenCalledWith("CONTEST");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// createType — input validation
// ─────────────────────────────────────────────────────────────────────────────

describe("questionsService.createType", () => {
  it("throws 'Name required' for an empty name", async () => {
    await expect(questionsService.createType(1, "")).rejects.toThrow("Name required");
    expect(repo.createType).not.toHaveBeenCalled();
  });

  it("throws 'Name required' for a whitespace-only name", async () => {
    await expect(questionsService.createType(1, "   ")).rejects.toThrow("Name required");
  });

  it("trims the name before saving", async () => {
    repo.createType.mockResolvedValueOnce({ id: 1, name: "MCQ" });
    await questionsService.createType(1, "  MCQ  ");
    expect(repo.createType).toHaveBeenCalledWith(1, "MCQ");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// updateType — cascade deactivation
// ─────────────────────────────────────────────────────────────────────────────

describe("questionsService.updateType", () => {
  it("deactivates all questions and nullifies batch FKs when is_active = false", async () => {
    repo.updateType.mockResolvedValueOnce({ id: 1, is_active: false });
    repo.nullifyTypeOnBatches.mockResolvedValueOnce(undefined);
    repo.deactivateQuestionsByType.mockResolvedValueOnce(undefined);

    await questionsService.updateType(1, { is_active: false });

    expect(repo.nullifyTypeOnBatches).toHaveBeenCalledWith(1);
    expect(repo.deactivateQuestionsByType).toHaveBeenCalledWith(1);
  });

  it("does NOT cascade when is_active is not in the update payload", async () => {
    repo.updateType.mockResolvedValueOnce({ id: 1, name: "Essay" });

    await questionsService.updateType(1, { name: "Essay" });

    expect(repo.nullifyTypeOnBatches).not.toHaveBeenCalled();
    expect(repo.deactivateQuestionsByType).not.toHaveBeenCalled();
  });

  it("does NOT cascade when is_active is set to true", async () => {
    repo.updateType.mockResolvedValueOnce({ id: 1, is_active: true });

    await questionsService.updateType(1, { is_active: true });

    expect(repo.deactivateQuestionsByType).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// deleteType — FK cleanup before delete
// ─────────────────────────────────────────────────────────────────────────────

describe("questionsService.deleteType", () => {
  it("nullifies FK references on both questions and batches before deleting the type", async () => {
    repo.nullifyTypeOnQuestions.mockResolvedValueOnce(undefined);
    repo.nullifyTypeOnBatches.mockResolvedValueOnce(undefined);
    repo.deleteType.mockResolvedValueOnce({ id: 1 });

    await questionsService.deleteType(1);

    expect(repo.nullifyTypeOnQuestions).toHaveBeenCalledWith(1);
    expect(repo.nullifyTypeOnBatches).toHaveBeenCalledWith(1);
    expect(repo.deleteType).toHaveBeenCalledWith(1);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// bulkUploadTypes — stats counting
// ─────────────────────────────────────────────────────────────────────────────

describe("questionsService.bulkUploadTypes", () => {
  it("returns zero stats for an empty input array", async () => {
    const stats = await questionsService.bulkUploadTypes([]);
    expect(stats).toEqual({ inserted: 0, skipped: 0, skippedRows: 0 });
  });

  it("skips rows with missing syllabus_id or blank name", async () => {
    const stats = await questionsService.bulkUploadTypes([
      { syllabus_id: 0, name: "MCQ" },  // falsy syllabus_id
      { syllabus_id: 1, name: "" },     // blank name
    ]);
    expect(stats.skippedRows).toBe(2);
    expect(repo.createType).not.toHaveBeenCalled();
  });

  it("increments skipped when the type already exists for the syllabus", async () => {
    repo.findTypeByName.mockResolvedValueOnce({ id: 1, name: "MCQ" });
    const stats = await questionsService.bulkUploadTypes([{ syllabus_id: 1, name: "MCQ" }]);
    expect(stats.skipped).toBe(1);
    expect(repo.createType).not.toHaveBeenCalled();
  });

  it("increments inserted for a new type", async () => {
    repo.findTypeByName.mockResolvedValueOnce(null);
    repo.createType.mockResolvedValueOnce({ id: 2, name: "Essay" });
    const stats = await questionsService.bulkUploadTypes([{ syllabus_id: 1, name: "Essay" }]);
    expect(stats.inserted).toBe(1);
  });
});
