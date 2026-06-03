/**
 * Integration tests for /blog routes.
 *
 * Strategy: spin up a minimal Express app with the blog router.
 * The blog SERVICE is mocked so no DB is needed.
 * We test routing, Zod validation, 404 handling, and response shapes.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import request from "supertest";

vi.mock("../../modules/blog/blog.service.js", () => ({
  blogService: {
    getPosts:          vi.fn(),
    getPublishedPosts: vi.fn(),
    getPost:           vi.fn(),
    getPostBySlug:     vi.fn(),
    createPost:        vi.fn(),
    updatePost:        vi.fn(),
  },
}));

import { blogService } from "../../modules/blog/blog.service.js";
import blogRoutes from "../../modules/blog/blog.routes.js";

const svc = vi.mocked(blogService);

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use("/blog", blogRoutes);
  app.use((err: any, _req: any, res: any, _next: any) => {
    res.status(500).json({ error: err?.message ?? "Internal server error" });
  });
  return app;
}

const app = buildApp();

beforeEach(() => vi.clearAllMocks());

// ─────────────────────────────────────────────────────────────────────────────
// GET /blog
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /blog", () => {
  it("returns all posts (published + drafts) by default", async () => {
    svc.getPosts.mockResolvedValueOnce([{ id: 1 }, { id: 2 }] as any);

    const res = await request(app).get("/blog");

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(svc.getPosts).toHaveBeenCalled();
    expect(svc.getPublishedPosts).not.toHaveBeenCalled();
  });

  it("returns only published posts when ?published=true", async () => {
    svc.getPublishedPosts.mockResolvedValueOnce([{ id: 2, title: "Published" }] as any);

    const res = await request(app).get("/blog?published=true");

    expect(res.status).toBe(200);
    expect(svc.getPublishedPosts).toHaveBeenCalled();
    expect(svc.getPosts).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /blog
// ─────────────────────────────────────────────────────────────────────────────

describe("POST /blog", () => {
  const validPost = {
    title:           "Hello World",
    slug:            "hello-world",
    content:         "Full post content",
    metaTitle:       "Hello Meta",
    metaDescription: "Meta description for SEO",
    excerpt:         "Short excerpt",
  };

  it("returns 201 with the created post for a valid payload", async () => {
    svc.createPost.mockResolvedValueOnce({ id: 3, ...validPost } as any);

    const res = await request(app).post("/blog").send(validPost);

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("title", "Hello World");
  });

  it("returns 400 when required fields are missing", async () => {
    const res = await request(app).post("/blog").send({ title: "Only title" });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("message");
  });

  it("returns 400 for an empty body", async () => {
    const res = await request(app).post("/blog").send({});
    expect(res.status).toBe(400);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /blog/:id
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /blog/:id", () => {
  it("returns 404 when the post is not found", async () => {
    svc.getPost.mockResolvedValueOnce(null);
    const res = await request(app).get("/blog/999");
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty("message", "Post not found");
  });

  it("returns 200 with the post when found", async () => {
    svc.getPost.mockResolvedValueOnce({ id: 1, title: "Found Post" } as any);
    const res = await request(app).get("/blog/1");
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("title", "Found Post");
  });

  it("returns 500 when the id is not a number (Zod coercion fails)", async () => {
    const res = await request(app).get("/blog/not-a-number");
    expect(res.status).toBe(500);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /blog/slug/:slug
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /blog/slug/:slug", () => {
  it("returns 404 when no post matches the slug", async () => {
    svc.getPostBySlug.mockResolvedValueOnce(null);
    const res = await request(app).get("/blog/slug/missing-post");
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty("message", "Post not found");
  });

  it("returns 200 with the post when the slug matches", async () => {
    svc.getPostBySlug.mockResolvedValueOnce({ id: 5, slug: "my-post", title: "My Post" } as any);
    const res = await request(app).get("/blog/slug/my-post");
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("slug", "my-post");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /blog/:id
// ─────────────────────────────────────────────────────────────────────────────

describe("PATCH /blog/:id", () => {
  it("returns 200 with the updated post for a valid request", async () => {
    svc.updatePost.mockResolvedValueOnce({ id: 1, title: "Updated Title" } as any);

    const res = await request(app).patch("/blog/1").send({ title: "Updated Title" });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("title", "Updated Title");
  });

  it("returns 400 when the id param is not numeric (Zod coercion fails)", async () => {
    const res = await request(app).patch("/blog/not-a-number").send({ title: "Test" });
    expect(res.status).toBe(400);
  });
});
