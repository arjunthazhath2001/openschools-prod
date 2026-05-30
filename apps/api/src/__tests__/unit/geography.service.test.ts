import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the repository before the service module is imported.
// Vitest hoists vi.mock() calls automatically, so this intercepts the import
// inside geography.service.ts regardless of where in the file it appears.
vi.mock("../../modules/geography/geography.repository.js", () => ({
  geographyRepository: {
    getCountries:              vi.fn(),
    getActiveCountries:        vi.fn(),
    createCountry:             vi.fn(),
    updateCountry:             vi.fn(),
    cascadeStatesByCountry:    vi.fn(),
    cascadeDistrictsByCountry: vi.fn(),
    cascadeDistrictsByState:   vi.fn(),
    getStates:                 vi.fn(),
    getActiveStates:           vi.fn(),
    createState:               vi.fn(),
    updateState:               vi.fn(),
    getDistricts:              vi.fn(),
    getActiveDistricts:        vi.fn(),
    createDistrict:            vi.fn(),
    updateDistrict:            vi.fn(),
    searchPublicSchools:       vi.fn(),
    findOrCreateCountry:       vi.fn(),
    findOrCreateState:         vi.fn(),
    findOrCreateDistrict:      vi.fn(),
  },
}));

import { geographyService } from "../../modules/geography/geography.service.js";
import { geographyRepository } from "../../modules/geography/geography.repository.js";

// vi.mocked() gives us typed access to the vi.fn() stubs on the mock object.
const repo = vi.mocked(geographyRepository);

beforeEach(() => vi.clearAllMocks());

// ─────────────────────────────────────────────────────────────────────────────
// createCountry
// ─────────────────────────────────────────────────────────────────────────────

describe("geographyService.createCountry", () => {
  it("throws 'Name required' for an empty string", async () => {
    await expect(geographyService.createCountry("")).rejects.toThrow("Name required");
    expect(repo.createCountry).not.toHaveBeenCalled();
  });

  it("throws 'Name required' for a whitespace-only string", async () => {
    await expect(geographyService.createCountry("   ")).rejects.toThrow("Name required");
    expect(repo.createCountry).not.toHaveBeenCalled();
  });

  it("trims the name before passing it to the repository", async () => {
    repo.createCountry.mockResolvedValueOnce({ id: 1, name: "India" });

    const result = await geographyService.createCountry("  India  ");

    expect(repo.createCountry).toHaveBeenCalledWith("India");
    expect(result).toEqual({ id: 1, name: "India" });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// createState
// ─────────────────────────────────────────────────────────────────────────────

describe("geographyService.createState", () => {
  it("throws 'Name required' for an empty name", async () => {
    await expect(geographyService.createState(1, "")).rejects.toThrow("Name required");
  });

  it("trims the name and delegates to the repository", async () => {
    repo.createState.mockResolvedValueOnce({ id: 5, name: "Kerala", country_id: 1 });

    await geographyService.createState(1, " Kerala ");

    expect(repo.createState).toHaveBeenCalledWith(1, "Kerala");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// updateCountry — cascade behaviour
// ─────────────────────────────────────────────────────────────────────────────

describe("geographyService.updateCountry", () => {
  it("cascades is_active to all states and districts under that country", async () => {
    repo.updateCountry.mockResolvedValueOnce({ id: 1, name: "India", is_active: false });
    repo.cascadeStatesByCountry.mockResolvedValueOnce({ count: 3 });
    repo.cascadeDistrictsByCountry.mockResolvedValueOnce({ count: 10 });

    await geographyService.updateCountry(1, { is_active: false });

    expect(repo.cascadeStatesByCountry).toHaveBeenCalledWith(1, false);
    expect(repo.cascadeDistrictsByCountry).toHaveBeenCalledWith(1, false);
  });

  it("does NOT cascade when only the name is updated (no is_active in payload)", async () => {
    repo.updateCountry.mockResolvedValueOnce({ id: 1, name: "Bharat", is_active: true });

    await geographyService.updateCountry(1, { name: "Bharat" });

    expect(repo.cascadeStatesByCountry).not.toHaveBeenCalled();
    expect(repo.cascadeDistrictsByCountry).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// updateState — cascade behaviour
// ─────────────────────────────────────────────────────────────────────────────

describe("geographyService.updateState", () => {
  it("cascades is_active to all districts under that state", async () => {
    repo.updateState.mockResolvedValueOnce({ id: 5, name: "Kerala", is_active: false });
    repo.cascadeDistrictsByState.mockResolvedValueOnce({ count: 4 });

    await geographyService.updateState(5, { is_active: false });

    expect(repo.cascadeDistrictsByState).toHaveBeenCalledWith(5, false);
  });

  it("does NOT cascade when only the name is updated", async () => {
    repo.updateState.mockResolvedValueOnce({ id: 5, name: "Kerala", is_active: true });

    await geographyService.updateState(5, { name: "Kerala" });

    expect(repo.cascadeDistrictsByState).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// searchPublicSchools — minimum-length guard
// ─────────────────────────────────────────────────────────────────────────────

describe("geographyService.searchPublicSchools", () => {
  it("returns [] without hitting the DB when search is 1 character", async () => {
    const result = await geographyService.searchPublicSchools("a");

    expect(result).toEqual([]);
    expect(repo.searchPublicSchools).not.toHaveBeenCalled();
  });

  it("returns [] without hitting the DB when search is whitespace-only", async () => {
    const result = await geographyService.searchPublicSchools("   ");

    expect(result).toEqual([]);
    expect(repo.searchPublicSchools).not.toHaveBeenCalled();
  });

  it("queries the DB and returns results when search is 2+ characters", async () => {
    const fakeSchools = [{ id: 1, name: "ABC School", board: { id: 1, name: "CBSE" }, district: { id: 10, name: "Ernakulam" } }];
    repo.searchPublicSchools.mockResolvedValueOnce(fakeSchools);

    const result = await geographyService.searchPublicSchools("AB");

    expect(repo.searchPublicSchools).toHaveBeenCalledWith("AB", 20);
    expect(result).toHaveLength(1);
  });
});
