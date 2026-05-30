import { describe, it, expect, vi, beforeEach } from "vitest";

// vi.hoisted() runs BEFORE any import statements are processed, which means
// we can create mock functions here and safely reference them inside vi.mock()
// factory functions below. Without hoisting, the variables would be undefined
// when the factory runs.
const dbMocks = vi.hoisted(() => ({
  boardFindMany:    vi.fn(),
  districtFindMany: vi.fn(),
  schoolFindMany:   vi.fn(),
  schoolCreateMany: vi.fn(),
}));

vi.mock("@repo/database", () => ({
  prisma: {
    board:    { findMany: dbMocks.boardFindMany },
    district: { findMany: dbMocks.districtFindMany },
    school:   { findMany: dbMocks.schoolFindMany, createMany: dbMocks.schoolCreateMany },
  },
}));

vi.mock("../../modules/institutions/institutions.repository.js", () => ({
  institutionsRepository: {
    getInstitutions:       vi.fn(),
    getActiveInstitutions: vi.fn(),
    createInstitution:     vi.fn(),
    updateInstitution:     vi.fn(),
    getBoards:             vi.fn(),
    getActiveBoards:       vi.fn(),
    createBoard:           vi.fn(),
    updateBoard:           vi.fn(),
    getGrades:             vi.fn(),
    getActiveGrades:       vi.fn(),
    createGrade:           vi.fn(),
    updateGrade:           vi.fn(),
    getSchools:            vi.fn(),
    getActiveSchools:      vi.fn(),
    createSchool:          vi.fn(),
    updateSchool:          vi.fn(),
    suggestSchool:         vi.fn(),
    getPendingSchools:     vi.fn(),
    approveSchool:         vi.fn(),
  },
}));

import { institutionsService } from "../../modules/institutions/institutions.service.js";
import { institutionsRepository } from "../../modules/institutions/institutions.repository.js";

const repo = vi.mocked(institutionsRepository);

beforeEach(() => vi.clearAllMocks());

// ─────────────────────────────────────────────────────────────────────────────
// createBoard — input validation
// ─────────────────────────────────────────────────────────────────────────────

describe("institutionsService.createBoard", () => {
  it("throws 'Name required' for an empty string", async () => {
    await expect(institutionsService.createBoard("")).rejects.toThrow("Name required");
    expect(repo.createBoard).not.toHaveBeenCalled();
  });

  it("throws 'Name required' for a whitespace-only string", async () => {
    await expect(institutionsService.createBoard("   ")).rejects.toThrow("Name required");
  });

  it("trims the name and delegates to the repository", async () => {
    repo.createBoard.mockResolvedValueOnce({ id: 1, name: "CBSE" });

    await institutionsService.createBoard("  CBSE  ");

    expect(repo.createBoard).toHaveBeenCalledWith("CBSE");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// suggestSchool — sanitization
// ─────────────────────────────────────────────────────────────────────────────

describe("institutionsService.suggestSchool", () => {
  it("throws 'Name required' when name is empty after trimming", async () => {
    await expect(institutionsService.suggestSchool("   ", 1, 1)).rejects.toThrow("Name required");
  });

  it("strips HTML-injection characters before saving", async () => {
    repo.suggestSchool.mockResolvedValueOnce({ id: 99, name: "Alert School", is_verified: false });

    await institutionsService.suggestSchool('<script>Alert School</script>', 1, 1);

    const savedName = repo.suggestSchool.mock.calls[0]![0] as string;
    // The service strips < > " ' ` ; characters
    expect(savedName).not.toMatch(/[<>"'`;]/);
    // The actual school name text should survive
    expect(savedName).toContain("Alert School");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// bulkUploadSchools — row-level validation
// ─────────────────────────────────────────────────────────────────────────────

describe("institutionsService.bulkUploadSchools — row validation", () => {
  it("returns all-zero stats immediately for an empty input array", async () => {
    dbMocks.boardFindMany.mockResolvedValueOnce([]);
    dbMocks.districtFindMany.mockResolvedValueOnce([]);

    const stats = await institutionsService.bulkUploadSchools([]);

    expect(stats.schools.inserted).toBe(0);
    expect(stats.schools.skipped).toBe(0);
    expect(stats.errors).toHaveLength(0);
    expect(stats.skippedRows).toBe(0);
  });

  it("skips a row whose school name is an empty string", async () => {
    dbMocks.boardFindMany.mockResolvedValueOnce([{ id: 1, name: "CBSE" }]);
    dbMocks.districtFindMany.mockResolvedValueOnce([{ id: 10, name: "Ernakulam" }]);

    const stats = await institutionsService.bulkUploadSchools([
      { school: "", board: "CBSE", district: "Ernakulam" },
    ]);

    expect(stats.skippedRows).toBe(1);
    expect(stats.schools.inserted).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// bulkUploadSchools — fuzzy matching (tests the levenshtein + fuzzyLookup logic)
// ─────────────────────────────────────────────────────────────────────────────

describe("institutionsService.bulkUploadSchools — fuzzy matching", () => {
  it("matches a board name with a 1-character typo (edit distance ≤ 2)", async () => {
    // 'cbsee' vs 'cbse' → levenshtein distance = 1, within threshold of 2 → match
    dbMocks.boardFindMany.mockResolvedValueOnce([{ id: 1, name: "CBSE" }]);
    dbMocks.districtFindMany.mockResolvedValueOnce([{ id: 10, name: "Ernakulam" }]);
    dbMocks.schoolFindMany.mockResolvedValueOnce([]);
    dbMocks.schoolCreateMany.mockResolvedValueOnce({ count: 1 });

    const stats = await institutionsService.bulkUploadSchools([
      { school: "ABC School", board: "CBSEE", district: "Ernakulam" },
    ]);

    expect(stats.errors).toHaveLength(0);
    expect(stats.schools.inserted).toBe(1);
    expect(stats.fuzzyMatches).toHaveLength(1);
    expect(stats.fuzzyMatches[0]!.input).toBe("CBSEE");
    expect(stats.fuzzyMatches[0]!.matched).toBe("CBSE");
  });

  it("records an error for a board name with edit distance > 2 (no match)", async () => {
    // 'ib' vs 'cbse' → levenshtein distance = 3, exceeds threshold of 2 → no match
    dbMocks.boardFindMany.mockResolvedValueOnce([{ id: 1, name: "CBSE" }]);
    dbMocks.districtFindMany.mockResolvedValueOnce([{ id: 10, name: "Ernakulam" }]);

    const stats = await institutionsService.bulkUploadSchools([
      { school: "ABC School", board: "IB", district: "Ernakulam" },
    ]);

    expect(stats.errors).toHaveLength(1);
    expect(stats.errors[0]!.reason).toMatch(/Board "IB" not found/);
    expect(stats.schools.inserted).toBe(0);
  });

  it("records an error for an unrecognised district", async () => {
    dbMocks.boardFindMany.mockResolvedValueOnce([{ id: 1, name: "CBSE" }]);
    dbMocks.districtFindMany.mockResolvedValueOnce([{ id: 10, name: "Ernakulam" }]);

    const stats = await institutionsService.bulkUploadSchools([
      { school: "ABC School", board: "CBSE", district: "Timbuktu" },
    ]);

    expect(stats.errors[0]!.reason).toMatch(/District "Timbuktu" not found/);
  });

  it("skips inserting a school that already exists in the database", async () => {
    dbMocks.boardFindMany.mockResolvedValueOnce([{ id: 1, name: "CBSE" }]);
    dbMocks.districtFindMany.mockResolvedValueOnce([{ id: 10, name: "Ernakulam" }]);
    // Simulate that this school already exists
    dbMocks.schoolFindMany.mockResolvedValueOnce([
      { name: "ABC School", board_id: 1, district_id: 10 },
    ]);

    const stats = await institutionsService.bulkUploadSchools([
      { school: "ABC School", board: "CBSE", district: "Ernakulam" },
    ]);

    expect(stats.schools.skipped).toBe(1);
    expect(stats.schools.inserted).toBe(0);
    expect(dbMocks.schoolCreateMany).not.toHaveBeenCalled();
  });
});
