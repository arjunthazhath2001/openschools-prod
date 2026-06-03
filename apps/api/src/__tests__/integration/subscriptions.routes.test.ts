import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import request from "supertest";

vi.mock("../../modules/subscriptions/subscriptions.service.js", () => ({
  subscriptionsService: {
    getStatus:      vi.fn(),
    getUserSyllabi: vi.fn(),
    createOrder:    vi.fn(),
    verify:         vi.fn(),
    recordView:     vi.fn(),
  },
}));

vi.mock("../../modules/subscriptions/subscriptions.repository.js", () => ({
  subscriptionsRepository: {
    adminGetAll: vi.fn(),
  },
}));

import { subscriptionsService } from "../../modules/subscriptions/subscriptions.service.js";
import { subscriptionsRepository } from "../../modules/subscriptions/subscriptions.repository.js";
import subscriptionsRoutes from "../../modules/subscriptions/subscriptions.routes.js";

const svc  = subscriptionsService as Record<string, ReturnType<typeof vi.fn>>;
const repo = subscriptionsRepository as Record<string, ReturnType<typeof vi.fn>>;

const app = express();
app.use(express.json());
app.use("/subscriptions", subscriptionsRoutes);

beforeEach(() => vi.clearAllMocks());

// ─────────────────────────────────────────────────────────────────────────────
describe("GET /subscriptions/status", () => {
  it("returns 400 when user_id is missing", async () => {
    const res = await request(app).get("/subscriptions/status");
    expect(res.status).toBe(400);
  });

  it("returns subscription status for a valid user", async () => {
    svc.getStatus.mockResolvedValue({ has_active_subscription: true, plan_type: "SINGLE", syllabus_id: 3 });
    const res = await request(app).get("/subscriptions/status?user_id=1");
    expect(res.status).toBe(200);
    expect(res.body.has_active_subscription).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe("POST /subscriptions/order", () => {
  it("returns 400 when user_id is missing", async () => {
    const res = await request(app).post("/subscriptions/order").send({ plan_type: "SINGLE" });
    expect(res.status).toBe(400);
  });

  it("returns 400 when plan_type is missing", async () => {
    const res = await request(app).post("/subscriptions/order").send({ user_id: 1 });
    expect(res.status).toBe(400);
  });

  it("returns 400 for BUNDLE without syllabus_ids", async () => {
    const res = await request(app)
      .post("/subscriptions/order")
      .send({ user_id: 1, plan_type: "BUNDLE" });
    expect(res.status).toBe(400);
  });

  it("creates a SINGLE order successfully", async () => {
    svc.createOrder.mockResolvedValue({ order_id: "ord_1", amount: 10000, currency: "INR", key_id: "rzp_test" });
    const res = await request(app)
      .post("/subscriptions/order")
      .send({ user_id: 1, plan_type: "SINGLE", syllabus_id: 5 });
    expect(res.status).toBe(200);
    expect(res.body.order_id).toBe("ord_1");
    expect(svc.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({ user_id: 1, plan_type: "SINGLE", syllabus_id: 5 })
    );
  });

  it("creates a BUNDLE order with syllabus_ids", async () => {
    svc.createOrder.mockResolvedValue({ order_id: "ord_2", amount: 30000, currency: "INR", key_id: "rzp_test" });
    const res = await request(app)
      .post("/subscriptions/order")
      .send({ user_id: 1, plan_type: "BUNDLE", syllabus_ids: [1, 2, 3] });
    expect(res.status).toBe(200);
    expect(res.body.order_id).toBe("ord_2");
    expect(svc.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({ plan_type: "BUNDLE", syllabus_ids: [1, 2, 3] })
    );
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe("POST /subscriptions/verify", () => {
  const VALID_BODY = {
    user_id:             1,
    razorpay_order_id:   "ord_abc",
    razorpay_payment_id: "pay_xyz",
    razorpay_signature:  "sig_abc",
    plan_type:           "SINGLE",
    syllabus_id:         7,
  };

  it("returns 400 when required fields are missing", async () => {
    const res = await request(app).post("/subscriptions/verify").send({ user_id: 1 });
    expect(res.status).toBe(400);
  });

  it("returns 500 when signature is invalid (service throws)", async () => {
    svc.verify.mockRejectedValue(new Error("Invalid payment signature"));
    const res = await request(app).post("/subscriptions/verify").send(VALID_BODY);
    expect(res.status).toBe(500);
  });

  it("returns success with count for SINGLE plan", async () => {
    const mockSubs = [{ id: 10, expiry_date: new Date("2027-01-01") }];
    svc.verify.mockResolvedValue(mockSubs);
    const res = await request(app).post("/subscriptions/verify").send(VALID_BODY);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.count).toBe(1);
  });

  it("returns success with count=3 for BUNDLE plan", async () => {
    const mockSubs = [
      { id: 1, expiry_date: new Date("2027-01-01") },
      { id: 2, expiry_date: new Date("2027-01-01") },
      { id: 3, expiry_date: new Date("2027-01-01") },
    ];
    svc.verify.mockResolvedValue(mockSubs);
    const res = await request(app)
      .post("/subscriptions/verify")
      .send({ ...VALID_BODY, plan_type: "BUNDLE", syllabus_ids: [10, 20, 30] });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.count).toBe(3);
    expect(svc.verify).toHaveBeenCalledWith(
      expect.objectContaining({ plan_type: "BUNDLE", syllabus_ids: [10, 20, 30] })
    );
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe("POST /subscriptions/questions/:questionId/record-view", () => {
  it("returns 400 when user_id is missing", async () => {
    const res = await request(app)
      .post("/subscriptions/questions/42/record-view")
      .send({ syllabus_id: 5 });
    expect(res.status).toBe(400);
  });

  it("returns allowed:true when view is permitted", async () => {
    svc.recordView.mockResolvedValue({ allowed: true, questions_used: 3 });
    const res = await request(app)
      .post("/subscriptions/questions/42/record-view")
      .send({ user_id: 1, syllabus_id: 5 });
    expect(res.status).toBe(200);
    expect(res.body.allowed).toBe(true);
    expect(svc.recordView).toHaveBeenCalledWith(1, 5);
  });

  it("returns allowed:false when free limit is exceeded and no subscription", async () => {
    svc.recordView.mockResolvedValue({ allowed: false, questions_used: 10 });
    const res = await request(app)
      .post("/subscriptions/questions/42/record-view")
      .send({ user_id: 1, syllabus_id: 5 });
    expect(res.status).toBe(200);
    expect(res.body.allowed).toBe(false);
    expect(res.body.questions_used).toBe(10);
  });
});
