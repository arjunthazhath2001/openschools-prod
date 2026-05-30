/**
 * Integration tests for /institutions routes.
 *
 * Same strategy as geography: minimal Express app, mocked service, real
 * Zod validation and routing.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import request from "supertest";

vi.mock("../../modules/institutions/institutions.service.js", () => ({
  institutionsService: {
    getAdminInstitutions:  vi.fn(),
    getPublicInstitutions: vi.fn(),
    createInstitution:     vi.fn(),
    updateInstitution:     vi.fn(),
    getAdminBoards:        vi.fn(),
    getPublicBoards:       vi.fn(),
    createBoard:           vi.fn(),
    updateBoard:           vi.fn(),
    getAdminGrades:        vi.fn(),
    getPublicGrades:       vi.fn(),
    createGrade:           vi.fn(),
    updateGrade:           vi.fn(),
    getAdminSchools:       vi.fn(),
    getPublicSchools:      vi.fn(),
    createSchool:          vi.fn(),
    updateSchool:          vi.fn(),
    suggestSchool:         vi.fn(),
    getPendingSchools:     vi.fn(),
    approveSchool:         vi.fn(),
    bulkUploadSchools:     vi.fn(),
  },
}));

import { institutionsService } from "../../modules/institutions/institutions.service.js";
import institutionsRoutes from "../../modules/institutions/institutions.routes.js";

const svc = vi.mocked(institutionsService);

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use("/institutions", institutionsRoutes);
  app.use((err: any, _req: any, res: any, _next: any) => {
    res.status(500).json({ error: err?.message ?? "Internal server error" });
  });
  return app;
}

const app = buildApp();

beforeEach(() => vi.clearAllMocks());

// ─────────────────────────────────────────────────────────────────────────────
// Boards
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /institutions/boards", () => {
  it("returns 200 and an array of boards", async () => {
    svc.getAdminBoards.mockResolvedValueOnce([
      { id: 1, name: "CBSE", is_active: true },
      { id: 2, name: "ICSE", is_active: true },
    ]);

    const res = await request(app).get("/institutions/boards");

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });
});

describe("POST /institutions/boards", () => {
  it("returns 201 and the created board for a valid name", async () => {
    svc.createBoard.mockResolvedValueOnce({ id: 3, name: "IB" });

    const res = await request(app)
      .post("/institutions/boards")
      .send({ name: "IB" });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("name", "IB");
  });

  it("returns 500 when name is missing (Zod validation fails)", async () => {
    const res = await request(app)
      .post("/institutions/boards")
      .send({});

    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty("error");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Grades
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /institutions/grades", () => {
  it("returns 200 and an array of grades", async () => {
    svc.getAdminGrades.mockResolvedValueOnce([{ id: 1, name: "Grade 10" }]);

    const res = await request(app).get("/institutions/grades");

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe("POST /institutions/grades", () => {
  it("returns 201 for a valid grade name", async () => {
    svc.createGrade.mockResolvedValueOnce({ id: 1, name: "Grade 12" });

    const res = await request(app)
      .post("/institutions/grades")
      .send({ name: "Grade 12" });

    expect(res.status).toBe(201);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Schools — pending & approve
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /institutions/schools/pending", () => {
  it("returns 200 and the list of pending schools", async () => {
    svc.getPendingSchools.mockResolvedValueOnce([
      { id: 50, name: "New School", is_verified: false },
    ]);

    const res = await request(app).get("/institutions/schools/pending");

    expect(res.status).toBe(200);
    expect(res.body[0]).toHaveProperty("is_verified", false);
  });
});

describe("PATCH /institutions/schools/:id/approve", () => {
  it("returns 200 for a valid numeric id", async () => {
    svc.approveSchool.mockResolvedValueOnce({ id: 50, name: "New School", is_verified: true });

    const res = await request(app).patch("/institutions/schools/50/approve");

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("is_verified", true);
  });

  it("returns 400 when id is 0 or non-numeric", async () => {
    const res = await request(app).patch("/institutions/schools/0/approve");

    // The controller checks: if (!id) → 400
    expect(res.status).toBe(400);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Public school suggestion
// ─────────────────────────────────────────────────────────────────────────────

describe("POST /institutions/public/schools/suggest", () => {
  it("returns 201 for a valid suggestion payload", async () => {
    svc.suggestSchool.mockResolvedValueOnce({ id: 99, name: "My School", is_verified: false });

    const res = await request(app)
      .post("/institutions/public/schools/suggest")
      .send({ name: "My School", board_id: 1, district_id: 10 });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("name", "My School");
  });

  it("returns 400 when name is missing", async () => {
    const res = await request(app)
      .post("/institutions/public/schools/suggest")
      .send({ board_id: 1, district_id: 10 });

    // The controller has its own manual check: if (!name?.trim() || !board_id || !district_id) → 400
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("message");
  });

  it("returns 400 when board_id is missing", async () => {
    const res = await request(app)
      .post("/institutions/public/schools/suggest")
      .send({ name: "My School", district_id: 10 });

    expect(res.status).toBe(400);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Public boards & schools
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /institutions/public/boards", () => {
  it("returns 200 and only active boards", async () => {
    svc.getPublicBoards.mockResolvedValueOnce([{ id: 1, name: "CBSE" }]);

    const res = await request(app).get("/institutions/public/boards");

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });
});

describe("GET /institutions/public/schools", () => {
  it("returns 200 and an array of schools", async () => {
    svc.getPublicSchools.mockResolvedValueOnce([]);

    const res = await request(app).get("/institutions/public/schools");

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
