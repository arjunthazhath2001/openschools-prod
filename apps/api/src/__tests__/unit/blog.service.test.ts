import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../modules/blog/blog.repository.js", () => ({
  blogRepository: {
    findAll:      vi.fn(),
    findPublished: vi.fn(),
    findById:     vi.fn(),
    findBySlug:   vi.fn(),
    create:       vi.fn(),
    update:       vi.fn(),
  },
}));

import { blogService } from "../../modules/blog/blog.service.js";
import { blogRepository } from "../../modules/blog/blog.repository.js";

const repo = vi.mocked(blogRepository);

beforeEach(() => vi.clearAllMocks());

// ─────────────────────────────────────────────────────────────────────────────
// updatePost — publishedAt auto-set logic
// ─────────────────────────────────────────────────────────────────────────────

describe("blogService.updatePost — publishedAt", () => {
  it("sets publishedAt when publishing a post that has never been published before", async () => {
    repo.findById.mockResolvedValueOnce({ id: 1, title: "Draft", published: false, publishedAt: null });
    repo.update.mockResolvedValueOnce({ id: 1, published: true });

    await blogService.updatePost(1, { published: true });

    const updatePayload = repo.update.mock.calls[0]![1] as Record<string, unknown>;
    expect(updatePayload.publishedAt).toBeInstanceOf(Date);
  });

  it("does NOT overwrite publishedAt when the post was already published before", async () => {
    const existingDate = new Date("2024-01-15");
    repo.findById.mockResolvedValueOnce({ id: 1, published: true, publishedAt: existingDate });
    repo.update.mockResolvedValueOnce({ id: 1 });

    await blogService.updatePost(1, { published: true });

    const updatePayload = repo.update.mock.calls[0]![1] as Record<string, unknown>;
    expect(updatePayload.publishedAt).toBeUndefined();
  });

  it("does NOT set publishedAt when the update payload does not include 'published'", async () => {
    repo.update.mockResolvedValueOnce({ id: 1, title: "New Title" });

    await blogService.updatePost(1, { title: "New Title" });

    // findById should not be called — no need to inspect previous state
    expect(repo.findById).not.toHaveBeenCalled();
    const updatePayload = repo.update.mock.calls[0]![1] as Record<string, unknown>;
    expect(updatePayload.publishedAt).toBeUndefined();
  });

  it("does NOT set publishedAt when published is explicitly set to false", async () => {
    repo.update.mockResolvedValueOnce({ id: 1, published: false });

    await blogService.updatePost(1, { published: false });

    const updatePayload = repo.update.mock.calls[0]![1] as Record<string, unknown>;
    expect(updatePayload.publishedAt).toBeUndefined();
  });

  it("passes all other update fields through unchanged", async () => {
    repo.findById.mockResolvedValueOnce({ id: 1, published: false, publishedAt: null });
    repo.update.mockResolvedValueOnce({ id: 1 });

    await blogService.updatePost(1, { published: true, title: "My Title", excerpt: "Short" });

    const updatePayload = repo.update.mock.calls[0]![1] as Record<string, unknown>;
    expect(updatePayload.title).toBe("My Title");
    expect(updatePayload.excerpt).toBe("Short");
  });
});
