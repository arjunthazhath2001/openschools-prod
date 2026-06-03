import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../modules/auth/auth.repository.js", () => ({
  authRepository: {
    listUsers:                 vi.fn(),
    listStudents:              vi.fn(),
    listTeachers:              vi.fn(),
    checkSession:              vi.fn(),
    updateUser:                vi.fn(),
    getUserByClerkId:          vi.fn(),
    deleteUser:                vi.fn(),
    getDefaultAvatarId:        vi.fn(),
    upsertUser:                vi.fn(),
    completeStudentOnboarding: vi.fn(),
    completeTeacherOnboarding: vi.fn(),
  },
}));

import { authService } from "../../modules/auth/auth.service.js";
import { authRepository } from "../../modules/auth/auth.repository.js";

const repo = vi.mocked(authRepository);

beforeEach(() => vi.clearAllMocks());

// ─────────────────────────────────────────────────────────────────────────────
// syncUser — username generation
// ─────────────────────────────────────────────────────────────────────────────

describe("authService.syncUser", () => {
  it("derives username from the email local part, lowercased and non-alphanumeric replaced with _", async () => {
    repo.getDefaultAvatarId.mockResolvedValueOnce(1);
    repo.upsertUser.mockResolvedValueOnce({ id: 1, email: "arjun@test.com" });

    await authService.syncUser({ clerk_user_id: "clerk_1", name: "Arjun", email: "arjun@test.com" });

    const { username } = repo.upsertUser.mock.calls[0]![0] as { username: string };
    // base = "arjun", suffix = base36 timestamp
    expect(username).toMatch(/^arjun_[a-z0-9]+$/);
  });

  it("replaces dots, plus signs, and other special chars in the email local part with underscores", async () => {
    repo.getDefaultAvatarId.mockResolvedValueOnce(1);
    repo.upsertUser.mockResolvedValueOnce({ id: 2 });

    await authService.syncUser({ clerk_user_id: "clerk_2", name: "Test", email: "john.doe+tag@example.com" });

    const { username } = repo.upsertUser.mock.calls[0]![0] as { username: string };
    expect(username).toMatch(/^john_doe_tag_[a-z0-9]+$/);
  });

  it("passes clerk_user_id, name, email, and avatar_id through to upsertUser", async () => {
    repo.getDefaultAvatarId.mockResolvedValueOnce(5);
    repo.upsertUser.mockResolvedValueOnce({ id: 3 });

    await authService.syncUser({ clerk_user_id: "clerk_3", name: "Jane", email: "jane@test.com" });

    const call = repo.upsertUser.mock.calls[0]![0] as Record<string, unknown>;
    expect(call.clerk_user_id).toBe("clerk_3");
    expect(call.name).toBe("Jane");
    expect(call.email).toBe("jane@test.com");
    expect(call.avatar_id).toBe(5);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// completeOnboarding — STUDENT path
// ─────────────────────────────────────────────────────────────────────────────

describe("authService.completeOnboarding — STUDENT", () => {
  it("throws when school_id is missing", async () => {
    await expect(
      authService.completeOnboarding({ user_id: 1, role: "STUDENT", grade_id: 2 }),
    ).rejects.toThrow("school_id and grade_id required for student");
    expect(repo.completeStudentOnboarding).not.toHaveBeenCalled();
  });

  it("throws when grade_id is missing", async () => {
    await expect(
      authService.completeOnboarding({ user_id: 1, role: "STUDENT", school_id: 10 }),
    ).rejects.toThrow("school_id and grade_id required for student");
  });

  it("delegates to completeStudentOnboarding with the correct payload", async () => {
    repo.completeStudentOnboarding.mockResolvedValueOnce({ ok: true });

    await authService.completeOnboarding({
      user_id: 1, role: "STUDENT", school_id: 10, grade_id: 2, subject_ids: [3, 4],
    });

    expect(repo.completeStudentOnboarding).toHaveBeenCalledWith({
      user_id: 1, school_id: 10, grade_id: 2, subject_ids: [3, 4], medium_language_id: undefined,
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// completeOnboarding — TEACHER path
// ─────────────────────────────────────────────────────────────────────────────

describe("authService.completeOnboarding — TEACHER", () => {
  it("throws when school_grade_subjects is not provided", async () => {
    await expect(
      authService.completeOnboarding({ user_id: 1, role: "TEACHER" }),
    ).rejects.toThrow("school_grade_subjects required for teacher");
  });

  it("throws when school_grade_subjects is an empty array", async () => {
    await expect(
      authService.completeOnboarding({ user_id: 1, role: "TEACHER", school_grade_subjects: [] }),
    ).rejects.toThrow("school_grade_subjects required for teacher");
  });

  it("delegates to completeTeacherOnboarding with the correct payload", async () => {
    repo.completeTeacherOnboarding.mockResolvedValueOnce({ ok: true });
    const sgs = [{ school_id: 10, grade_id: 2, subject_ids: [3] }];

    await authService.completeOnboarding({ user_id: 1, role: "TEACHER", school_grade_subjects: sgs });

    expect(repo.completeTeacherOnboarding).toHaveBeenCalledWith({
      user_id: 1, school_grade_subjects: sgs, medium_language_id: undefined,
    });
  });
});
