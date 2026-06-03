import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../modules/practice/practice.repository.js", () => ({
  practiceRepository: {
    getLikeCount:          vi.fn(),
    getQuestionLikeStatus: vi.fn(),
    toggleQuestionLike:    vi.fn(),
    getComments:           vi.fn(),
    getCommentCount:       vi.fn(),
    createComment:         vi.fn(),
    deleteComment:         vi.fn(),
    likeComment:           vi.fn(),
    getUserStats:          vi.fn(),
    getLikedQuestions:     vi.fn(),
    getUserComments:       vi.fn(),
    getViewedIds:          vi.fn(),
    recordView:            vi.fn(),
    createReport:          vi.fn(),
  },
}));

import { practiceService } from "../../modules/practice/practice.service.js";
import { practiceRepository } from "../../modules/practice/practice.repository.js";

const repo = vi.mocked(practiceRepository);

beforeEach(() => vi.clearAllMocks());

// ─────────────────────────────────────────────────────────────────────────────
// deleteComment — authorisation guard
// ─────────────────────────────────────────────────────────────────────────────

describe("practiceService.deleteComment", () => {
  it("throws 'Comment not found or not authorised' when the DB deletes 0 rows", async () => {
    repo.deleteComment.mockResolvedValueOnce({ count: 0 });
    await expect(practiceService.deleteComment(99, "Alice")).rejects.toThrow(
      "Comment not found or not authorised",
    );
  });

  it("returns { success: true } when exactly one comment is deleted", async () => {
    repo.deleteComment.mockResolvedValueOnce({ count: 1 });
    const result = await practiceService.deleteComment(1, "Alice");
    expect(result).toEqual({ success: true });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// getLikedQuestions — response shape
// ─────────────────────────────────────────────────────────────────────────────

describe("practiceService.getLikedQuestions", () => {
  it("spreads question fields and renames created_at to liked_at", async () => {
    const likedAt = new Date("2024-06-01");
    repo.getLikedQuestions.mockResolvedValueOnce([
      { question: { id: 10, text: "What is gravity?" }, created_at: likedAt },
    ]);

    const result = await practiceService.getLikedQuestions(1);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: 10, text: "What is gravity?", liked_at: likedAt });
  });

  it("returns an empty array when the user has no liked questions", async () => {
    repo.getLikedQuestions.mockResolvedValueOnce([]);
    const result = await practiceService.getLikedQuestions(1);
    expect(result).toEqual([]);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// getUserComments — response shape
// ─────────────────────────────────────────────────────────────────────────────

describe("practiceService.getUserComments", () => {
  it("reshapes each row into a flat object with question fields + comment metadata", async () => {
    const commentedAt = new Date("2024-07-15");
    repo.getUserComments.mockResolvedValueOnce([
      {
        question:     { id: 5, text: "What is voltage?" },
        id:           42,
        comment_text: "Great question!",
        image_url:    null,
        like_count:   3,
        created_at:   commentedAt,
      },
    ]);

    const result = await practiceService.getUserComments(1);

    expect(result[0]).toMatchObject({
      id:                5,
      text:              "What is voltage?",
      comment_id:        42,
      comment_text:      "Great question!",
      comment_image_url: null,
      like_count:        3,
      commented_at:      commentedAt,
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// recordView
// ─────────────────────────────────────────────────────────────────────────────

describe("practiceService.recordView", () => {
  it("returns { ok: true } and delegates to the repository", async () => {
    repo.recordView.mockResolvedValueOnce(undefined);
    const result = await practiceService.recordView(1, 10);
    expect(result).toEqual({ ok: true });
    expect(repo.recordView).toHaveBeenCalledWith(1, 10);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// getLikeCount — wraps count in an object
// ─────────────────────────────────────────────────────────────────────────────

describe("practiceService.getLikeCount", () => {
  it("returns the count wrapped in an object", async () => {
    repo.getLikeCount.mockResolvedValueOnce(7);
    const result = await practiceService.getLikeCount(10);
    expect(result).toEqual({ count: 7 });
  });
});
