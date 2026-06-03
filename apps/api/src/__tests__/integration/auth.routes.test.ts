/**
 * Integration tests for /auth routes.
 *
 * Strategy: spin up a minimal Express app with just the auth router.
 * The auth SERVICE is mocked so no database connection is needed.
 * We test routing, manual validation in the controller, status codes,
 * and response shapes.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import request from "supertest";

vi.mock("../../modules/auth/auth.service.js", () => ({
  authService: {
    listUsers:          vi.fn(),
    listStudents:       vi.fn(),
    listTeachers:       vi.fn(),
    checkSession:       vi.fn(),
    updateUser:         vi.fn(),
    getUserByClerkId:   vi.fn(),
    deleteUser:         vi.fn(),
    syncUser:           vi.fn(),
    completeOnboarding: vi.fn(),
  },
}));

import { authService } from "../../modules/auth/auth.service.js";
import authRoutes from "../../modules/auth/auth.routes.js";

const svc = vi.mocked(authService);

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use("/auth", authRoutes);
  app.use((err: any, _req: any, res: any, _next: any) => {
    res.status(500).json({ error: err?.message ?? "Internal server error" });
  });
  return app;
}

const app = buildApp();

beforeEach(() => vi.clearAllMocks());

// ─────────────────────────────────────────────────────────────────────────────
// POST /auth/sync
// ─────────────────────────────────────────────────────────────────────────────

describe("POST /auth/sync", () => {
  it("returns 400 when clerk_user_id is missing", async () => {
    const res = await request(app).post("/auth/sync").send({ email: "a@b.com" });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 400 when email is missing", async () => {
    const res = await request(app).post("/auth/sync").send({ clerk_user_id: "clerk_1" });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("returns 200 with the synced user on a valid request", async () => {
    svc.syncUser.mockResolvedValueOnce({ id: 1, email: "test@example.com" } as any);

    const res = await request(app)
      .post("/auth/sync")
      .send({ clerk_user_id: "clerk_1", email: "test@example.com", name: "Test User" });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("email", "test@example.com");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /auth/role/:clerk_user_id
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /auth/role/:clerk_user_id", () => {
  it("returns 404 with role: null when the user is not found", async () => {
    svc.getUserByClerkId.mockResolvedValueOnce(null);
    const res = await request(app).get("/auth/role/clerk_unknown");
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty("role", null);
  });

  it("returns 200 with the user's role when found", async () => {
    svc.getUserByClerkId.mockResolvedValueOnce({ id: 1, role: "TEACHER" } as any);
    const res = await request(app).get("/auth/role/clerk_abc");
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("role", "TEACHER");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /auth/users
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /auth/users", () => {
  it("returns 200 with an array of users", async () => {
    svc.listUsers.mockResolvedValueOnce([{ id: 1 }, { id: 2 }] as any);
    const res = await request(app).get("/auth/users");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(2);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /auth/users/:id
// ─────────────────────────────────────────────────────────────────────────────

describe("PATCH /auth/users/:id", () => {
  it("returns 400 for a non-numeric id", async () => {
    const res = await request(app).patch("/auth/users/abc").send({ name: "Test" });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error", "Invalid user id");
  });

  it("returns 400 when the role value is not one of STUDENT | TEACHER | ADMIN", async () => {
    const res = await request(app).patch("/auth/users/1").send({ role: "SUPERUSER" });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error", "Invalid role");
  });

  it("returns 200 with the updated user on a valid request", async () => {
    svc.updateUser.mockResolvedValueOnce({ id: 1, role: "TEACHER" } as any);

    const res = await request(app).patch("/auth/users/1").send({ role: "TEACHER" });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("role", "TEACHER");
  });

  it("accepts a name-only update (no role change)", async () => {
    svc.updateUser.mockResolvedValueOnce({ id: 1, name: "Arjun" } as any);

    const res = await request(app).patch("/auth/users/1").send({ name: "Arjun" });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("name", "Arjun");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /auth/users/:id
// ─────────────────────────────────────────────────────────────────────────────

describe("DELETE /auth/users/:id", () => {
  it("returns 400 for a non-numeric id", async () => {
    const res = await request(app).delete("/auth/users/xyz");
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error", "Invalid user id");
  });

  it("returns 200 with the deleted id on success", async () => {
    svc.deleteUser.mockResolvedValueOnce(undefined as any);
    const res = await request(app).delete("/auth/users/5");
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("deleted", 5);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /auth/session-check
// ─────────────────────────────────────────────────────────────────────────────

describe("GET /auth/session-check", () => {
  it("returns 400 when user_id or session_id is missing", async () => {
    const res = await request(app).get("/auth/session-check");
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("valid", false);
  });

  it("returns the session result when both params are present", async () => {
    svc.checkSession.mockResolvedValueOnce({ valid: true } as any);
    const res = await request(app).get("/auth/session-check?user_id=1&session_id=abc123");
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("valid", true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /auth/onboarding
// ─────────────────────────────────────────────────────────────────────────────

describe("POST /auth/onboarding", () => {
  it("returns 400 when user_id is missing", async () => {
    const res = await request(app).post("/auth/onboarding").send({ role: "STUDENT" });
    expect(res.status).toBe(400);
  });

  it("returns 400 for an invalid role", async () => {
    const res = await request(app).post("/auth/onboarding").send({ user_id: 1, role: "GUEST" });
    expect(res.status).toBe(400);
  });

  it("returns 400 when student subject_ids is not an array", async () => {
    const res = await request(app)
      .post("/auth/onboarding")
      .send({ user_id: 1, role: "STUDENT", subject_ids: "3,4" });
    expect(res.status).toBe(400);
  });

  it("returns 400 when teacher school_grade_subjects is not an array", async () => {
    const res = await request(app)
      .post("/auth/onboarding")
      .send({ user_id: 1, role: "TEACHER", school_grade_subjects: "bad" });
    expect(res.status).toBe(400);
  });

  it("returns 200 for a valid STUDENT onboarding payload", async () => {
    svc.completeOnboarding.mockResolvedValueOnce({ ok: true } as any);

    const res = await request(app).post("/auth/onboarding").send({
      user_id: 1, role: "STUDENT", school_id: 10, grade_id: 2, subject_ids: [3, 4],
    });

    expect(res.status).toBe(200);
  });

  it("returns 200 for a valid TEACHER onboarding payload", async () => {
    svc.completeOnboarding.mockResolvedValueOnce({ ok: true } as any);

    const res = await request(app).post("/auth/onboarding").send({
      user_id: 1,
      role: "TEACHER",
      school_grade_subjects: [{ school_id: 10, grade_id: 2, subject_ids: [3] }],
    });

    expect(res.status).toBe(200);
  });
});
