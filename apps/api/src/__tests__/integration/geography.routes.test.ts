/**
 * Integration tests for /geography routes.
 *
 * Strategy: spin up a minimal Express app with just the geography router and
 * an error handler.  The geography SERVICE is mocked so no database or Redis
 * connection is needed.  We test the full HTTP layer — routing, Zod validation,
 * status codes, and response shapes — without touching the real outside world.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import request from "supertest";

// ── Mock the service before any route/controller modules are imported ──────

vi.mock("../../modules/geography/geography.service.js", () => ({
  geographyService: {
    getAdminCountries:   vi.fn(),
    getPublicCountries:  vi.fn(),
    createCountry:       vi.fn(),
    updateCountry:       vi.fn(),
    getAdminStates:      vi.fn(),
    getPublicStates:     vi.fn(),
    createState:         vi.fn(),
    updateState:         vi.fn(),
    getAdminDistricts:   vi.fn(),
    getPublicDistricts:  vi.fn(),
    createDistrict:      vi.fn(),
    updateDistrict:      vi.fn(),
    searchPublicSchools: vi.fn(),
    bulkUploadGeography: vi.fn(),
  },
}));

import { geographyService } from "../../modules/geography/geography.service.js";
import geographyRoutes from "../../modules/geography/geography.routes.js";

const svc = vi.mocked(geographyService);

// ── Test app factory ───────────────────────────────────────────────────────
// We recreate this once; Supertest handles starting/stopping internally.

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use("/geography", geographyRoutes);
  // Mirror the real app's global error handler so Zod / service errors return 500
  app.use((err: any, _req: any, res: any, _next: any) => {
    res.status(500).json({ error: err?.message ?? "Internal server error" });
  });
  return app;
}

const app = buildApp();

beforeEach(() => vi.clearAllMocks());

// ─────────────────────────────────────────────────────────────────────────────
// GET /geography/countries
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /geography/countries", () => {
  it("returns 200 and an array", async () => {
    svc.getAdminCountries.mockResolvedValueOnce([
      { id: 1, name: "India", is_active: true },
      { id: 2, name: "USA",   is_active: true },
    ]);

    const res = await request(app).get("/geography/countries");

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(2);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /geography/public/countries
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /geography/public/countries", () => {
  it("returns 200 and an array of active countries", async () => {
    svc.getPublicCountries.mockResolvedValueOnce([{ id: 1, name: "India" }]);

    const res = await request(app).get("/geography/public/countries");

    expect(res.status).toBe(200);
    expect(res.body[0]).toHaveProperty("name", "India");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /geography/countries
// ─────────────────────────────────────────────────────────────────────────────

describe("POST /geography/countries", () => {
  it("returns 201 and the created country for a valid request", async () => {
    svc.createCountry.mockResolvedValueOnce({ id: 3, name: "Germany" });

    const res = await request(app)
      .post("/geography/countries")
      .send({ name: "Germany" });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("name", "Germany");
  });

  it("returns 500 when name is missing from the body (Zod validation)", async () => {
    const res = await request(app)
      .post("/geography/countries")
      .send({});

    // Zod throws for a missing required field; Express 5 forwards it to the
    // error handler which responds with 500.  There is no dedicated 400 Zod
    // middleware in this app — this test documents the current behaviour.
    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 500 when name is shorter than 2 characters (Zod min(2))", async () => {
    const res = await request(app)
      .post("/geography/countries")
      .send({ name: "A" });

    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty("error");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /geography/countries/:id
// ─────────────────────────────────────────────────────────────────────────────

describe("PATCH /geography/countries/:id", () => {
  it("returns 200 for a valid numeric id and body", async () => {
    svc.updateCountry.mockResolvedValueOnce({ id: 1, name: "Bharat", is_active: true });

    const res = await request(app)
      .patch("/geography/countries/1")
      .send({ name: "Bharat" });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("name", "Bharat");
  });

  it("returns 500 when the id param cannot be coerced to a number", async () => {
    const res = await request(app)
      .patch("/geography/countries/abc")
      .send({ name: "Test" });

    // Zod coerces params to numbers; 'abc' → NaN which fails .int().positive()
    expect(res.status).toBe(500);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /geography/states
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /geography/states", () => {
  it("returns 200 with all states when no query param is given", async () => {
    svc.getAdminStates.mockResolvedValueOnce([{ id: 5, name: "Kerala" }]);

    const res = await request(app).get("/geography/states");

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  it("returns 500 when country_id query param is not a number", async () => {
    const res = await request(app).get("/geography/states?country_id=abc");

    expect(res.status).toBe(500);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /geography/public/schools  (school search)
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /geography/public/schools", () => {
  it("returns 200 and an empty array for a very short search term", async () => {
    svc.searchPublicSchools.mockResolvedValueOnce([]);

    const res = await request(app).get("/geography/public/schools?search=a");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("returns 200 and matching schools for a valid search term", async () => {
    const fakeSchools = [{ id: 1, name: "ABC School", board: { name: "CBSE" }, district: { name: "Ernakulam" } }];
    svc.searchPublicSchools.mockResolvedValueOnce(fakeSchools);

    const res = await request(app).get("/geography/public/schools?search=ABC");

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toHaveProperty("name", "ABC School");
  });
});
