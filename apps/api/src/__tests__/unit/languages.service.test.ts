import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../modules/languages/languages.repository.js", () => ({
  languagesRepository: {
    getAll:    vi.fn(),
    getActive: vi.fn(),
    create:    vi.fn(),
    update:    vi.fn(),
  },
}));

import { languagesService } from "../../modules/languages/languages.service.js";
import { languagesRepository } from "../../modules/languages/languages.repository.js";

const repo = vi.mocked(languagesRepository);

beforeEach(() => vi.clearAllMocks());

// ─────────────────────────────────────────────────────────────────────────────
// create — all three fields are required
// ─────────────────────────────────────────────────────────────────────────────

describe("languagesService.create — validation", () => {
  it("throws when name is empty", () => {
    expect(() => languagesService.create("", "தமிழ்", "ta")).toThrow(
      "name, native_name, and code are required",
    );
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("throws when name is whitespace-only", () => {
    expect(() => languagesService.create("   ", "தமிழ்", "ta")).toThrow(
      "name, native_name, and code are required",
    );
  });

  it("throws when native_name is empty", () => {
    expect(() => languagesService.create("Tamil", "", "ta")).toThrow(
      "name, native_name, and code are required",
    );
  });

  it("throws when code is empty", () => {
    expect(() => languagesService.create("Tamil", "தமிழ்", "")).toThrow(
      "name, native_name, and code are required",
    );
  });

  it("throws when code is whitespace-only", () => {
    expect(() => languagesService.create("Tamil", "தமிழ்", "   ")).toThrow(
      "name, native_name, and code are required",
    );
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// create — transformations applied before saving
// ─────────────────────────────────────────────────────────────────────────────

describe("languagesService.create — field transformations", () => {
  it("lowercases the language code", () => {
    repo.create.mockReturnValueOnce({ id: 1, name: "Tamil", native_name: "தமிழ்", code: "ta" });
    languagesService.create("Tamil", "தமிழ்", "TA");
    const { code } = repo.create.mock.calls[0]![0] as { code: string };
    expect(code).toBe("ta");
  });

  it("trims leading and trailing whitespace from all three fields", () => {
    repo.create.mockReturnValueOnce({ id: 2 });
    languagesService.create("  Hindi  ", "  हिन्दी  ", "  HI  ");
    const call = repo.create.mock.calls[0]![0] as { name: string; native_name: string; code: string };
    expect(call.name).toBe("Hindi");
    expect(call.native_name).toBe("हिन्दी");
    expect(call.code).toBe("hi");
  });

  it("both trims and lowercases the code in one pass", () => {
    repo.create.mockReturnValueOnce({ id: 3 });
    languagesService.create("Malayalam", "മലയാളം", "  ML  ");
    const { code } = repo.create.mock.calls[0]![0] as { code: string };
    expect(code).toBe("ml");
  });
});
