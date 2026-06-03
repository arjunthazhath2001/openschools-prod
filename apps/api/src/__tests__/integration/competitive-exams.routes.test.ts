/**
 * Integration tests for /competitive-exams routes.
 *
 * Strategy: spin up a minimal Express app with the competitive-exams router.
 * The service is mocked; no DB or file system is needed.
 * Bulk-upload routes (multipart file upload) are excluded — they are
 * covered by the service-layer unit tests for bulkUpload/bulkUploadLevels.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import request from "supertest";

vi.mock("../../modules/competitive-exams/competitive-exams.service.js", () => ({
  competitiveExamsService: {
    getAdminExams:    vi.fn(),
    getPublicExams:   vi.fn(),
    createExam:       vi.fn(),
    updateExam:       vi.fn(),
    bulkUpload:       vi.fn(),
    getAdminLevels:   vi.fn(),
    getPublicLevels:  vi.fn(),
    createLevel:      vi.fn(),
    updateLevel:      vi.fn(),
    bulkUploadLevels: vi.fn(),
    getAdminPapers:   vi.fn(),
    getPublicPapers:  vi.fn(),
    createPaper:      vi.fn(),
    updatePaper:      vi.fn(),
    bulkUploadPapers: vi.fn(),
  },
}));

import { competitiveExamsService } from "../../modules/competitive-exams/competitive-exams.service.js";
import competitiveExamsRoutes from "../../modules/competitive-exams/competitive-exams.routes.js";

const svc = vi.mocked(competitiveExamsService);

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use("/competitive-exams", competitiveExamsRoutes);
  app.use((err: any, _req: any, res: any, _next: any) => {
    res.status(500).json({ error: err?.message ?? "Internal server error" });
  });
  return app;
}

const app = buildApp();

beforeEach(() => vi.clearAllMocks());

// ─────────────────────────────────────────────────────────────────────────────
// GET /competitive-exams   (admin)
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /competitive-exams", () => {
  it("returns 200 and all exams for admin", async () => {
    svc.getAdminExams.mockResolvedValueOnce([{ id: 1, name: "JEE" }, { id: 2, name: "NEET" }] as any);

    const res = await request(app).get("/competitive-exams");

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(2);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /competitive-exams/public
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /competitive-exams/public", () => {
  it("returns 200 and only active exams", async () => {
    svc.getPublicExams.mockResolvedValueOnce([{ id: 1, name: "JEE" }] as any);

    const res = await request(app).get("/competitive-exams/public");

    expect(res.status).toBe(200);
    expect(res.body[0]).toHaveProperty("name", "JEE");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /competitive-exams   (create exam)
// ─────────────────────────────────────────────────────────────────────────────

describe("POST /competitive-exams", () => {
  it("returns 201 for a valid exam name", async () => {
    svc.createExam.mockResolvedValueOnce({ id: 3, name: "GATE" } as any);

    const res = await request(app).post("/competitive-exams").send({ name: "GATE" });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("name", "GATE");
  });

  it("returns 500 when name is missing (Zod throws, propagates to error handler)", async () => {
    const res = await request(app).post("/competitive-exams").send({});
    expect(res.status).toBe(500);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /competitive-exams/:id
// ─────────────────────────────────────────────────────────────────────────────

describe("PATCH /competitive-exams/:id", () => {
  it("returns 200 on a valid update", async () => {
    svc.updateExam.mockResolvedValueOnce({ id: 1, name: "JEE Advanced", is_active: true } as any);

    const res = await request(app).patch("/competitive-exams/1").send({ is_active: true });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("name", "JEE Advanced");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /competitive-exams/levels   (admin)
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /competitive-exams/levels", () => {
  it("returns 200 and all levels for admin", async () => {
    svc.getAdminLevels.mockResolvedValueOnce([{ id: 1, name: "Mains" }] as any);

    const res = await request(app).get("/competitive-exams/levels");

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /competitive-exams/public/levels
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /competitive-exams/public/levels", () => {
  it("returns 400 when exam_id query param is missing", async () => {
    const res = await request(app).get("/competitive-exams/public/levels");
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("message", "exam_id required");
  });

  it("returns 400 when exam_id is not a number", async () => {
    const res = await request(app).get("/competitive-exams/public/levels?exam_id=abc");
    expect(res.status).toBe(400);
  });

  it("returns 200 with levels for a valid exam_id", async () => {
    svc.getPublicLevels.mockResolvedValueOnce([{ id: 1, name: "Mains" }, { id: 2, name: "Advanced" }] as any);

    const res = await request(app).get("/competitive-exams/public/levels?exam_id=1");

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /competitive-exams/levels
// ─────────────────────────────────────────────────────────────────────────────

describe("POST /competitive-exams/levels", () => {
  it("returns 201 for a valid level payload", async () => {
    svc.createLevel.mockResolvedValueOnce({ id: 1, name: "Prelims" } as any);

    const res = await request(app)
      .post("/competitive-exams/levels")
      .send({ competitive_exam_id: 1, name: "Prelims" });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("name", "Prelims");
  });

  it("returns 500 when competitive_exam_id is missing (Zod validation)", async () => {
    const res = await request(app).post("/competitive-exams/levels").send({ name: "Prelims" });
    expect(res.status).toBe(500);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /competitive-exams/public/papers
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /competitive-exams/public/papers", () => {
  it("returns 200 and an array of papers", async () => {
    svc.getPublicPapers.mockResolvedValueOnce([{ id: 1, name: "2024 Paper 1" }] as any);

    const res = await request(app).get("/competitive-exams/public/papers?exam_id=1");

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /competitive-exams/papers
// ─────────────────────────────────────────────────────────────────────────────

describe("POST /competitive-exams/papers", () => {
  it("returns 201 for a valid paper payload", async () => {
    svc.createPaper.mockResolvedValueOnce({ id: 1, name: "2024 Paper 1" } as any);

    const res = await request(app)
      .post("/competitive-exams/papers")
      .send({ competitive_exam_id: 1, name: "2024 Paper 1" });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("name", "2024 Paper 1");
  });

  it("returns 500 when name is missing (Zod validation)", async () => {
    const res = await request(app)
      .post("/competitive-exams/papers")
      .send({ competitive_exam_id: 1 });
    expect(res.status).toBe(500);
  });
});
