import { describe, it, expect, vi, beforeEach } from "vitest";

// Set env vars before any module is imported so the service picks them up
process.env.RAZORPAY_KEY_SECRET = "test_secret";
process.env.RAZORPAY_KEY_ID     = "rzp_test_key";

// ── mock the repository ───────────────────────────────────────────────────────
vi.mock("../../modules/subscriptions/subscriptions.repository.js", () => ({
  subscriptionsRepository: {
    getStatus:                vi.fn(),
    createOrder:              vi.fn(),
    createSubscription:       vi.fn(),
    createBundleSubscriptions: vi.fn(),
    recordView:               vi.fn(),
  },
}));

// ── mock crypto so we can control the HMAC result ────────────────────────────
vi.mock("crypto", async () => {
  const actual = await vi.importActual<typeof import("crypto")>("crypto");
  return { ...actual, default: actual };
});

import { subscriptionsService } from "../../modules/subscriptions/subscriptions.service.js";
import { subscriptionsRepository } from "../../modules/subscriptions/subscriptions.repository.js";
import crypto from "crypto";

const repo = subscriptionsRepository as {
  getStatus:                 ReturnType<typeof vi.fn>;
  createOrder:               ReturnType<typeof vi.fn>;
  createSubscription:        ReturnType<typeof vi.fn>;
  createBundleSubscriptions: ReturnType<typeof vi.fn>;
  recordView:                ReturnType<typeof vi.fn>;
};

// Helper: generate a valid HMAC signature the same way the service does
function validSig(orderId: string, paymentId: string) {
  return crypto
    .createHmac("sha256", "test_secret")
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
}

beforeEach(() => vi.clearAllMocks());

// ─────────────────────────────────────────────────────────────────────────────
describe("subscriptionsService.createOrder", () => {
  it("delegates to the repository unchanged", async () => {
    repo.createOrder.mockResolvedValue({ order_id: "ord_1", amount: 10000, currency: "INR", key_id: "rzp_test" });

    const result = await subscriptionsService.createOrder({
      user_id: 1, plan_type: "SINGLE", syllabus_id: 5,
    });

    expect(repo.createOrder).toHaveBeenCalledWith({ user_id: 1, plan_type: "SINGLE", syllabus_id: 5 });
    expect(result.order_id).toBe("ord_1");
  });

  it("passes syllabus_ids through for BUNDLE", async () => {
    repo.createOrder.mockResolvedValue({ order_id: "ord_2", amount: 30000, currency: "INR", key_id: "rzp_test" });

    await subscriptionsService.createOrder({
      user_id: 1, plan_type: "BUNDLE", syllabus_id: null, syllabus_ids: [1, 2, 3],
    });

    expect(repo.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({ plan_type: "BUNDLE", syllabus_ids: [1, 2, 3] })
    );
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe("subscriptionsService.verify — SINGLE plan", () => {
  const BASE = {
    user_id:             1,
    razorpay_order_id:   "ord_abc",
    razorpay_payment_id: "pay_xyz",
    plan_type:           "SINGLE" as const,
    syllabus_id:         7,
  };

  it("creates one subscription when signature is valid", async () => {
    const mockSub = { id: 99, expiry_date: new Date() };
    repo.createSubscription.mockResolvedValue(mockSub);

    const subs = await subscriptionsService.verify({
      ...BASE,
      razorpay_signature: validSig(BASE.razorpay_order_id, BASE.razorpay_payment_id),
    });

    expect(repo.createSubscription).toHaveBeenCalledTimes(1);
    expect(repo.createBundleSubscriptions).not.toHaveBeenCalled();
    expect(subs).toHaveLength(1);
    expect(subs[0]).toBe(mockSub);
  });

  it("throws when signature is invalid", async () => {
    await expect(
      subscriptionsService.verify({ ...BASE, razorpay_signature: "bad_sig" })
    ).rejects.toThrow("Invalid payment signature");

    expect(repo.createSubscription).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe("subscriptionsService.verify — BUNDLE plan", () => {
  const BASE = {
    user_id:             1,
    razorpay_order_id:   "ord_bundle",
    razorpay_payment_id: "pay_bundle",
    plan_type:           "BUNDLE" as const,
    syllabus_id:         null,
    syllabus_ids:        [10, 20, 30],
  };

  it("creates bundle subscriptions when signature is valid", async () => {
    const mockSubs = [
      { id: 1, expiry_date: new Date() },
      { id: 2, expiry_date: new Date() },
      { id: 3, expiry_date: new Date() },
    ];
    repo.createBundleSubscriptions.mockResolvedValue(mockSubs);

    const subs = await subscriptionsService.verify({
      ...BASE,
      razorpay_signature: validSig(BASE.razorpay_order_id, BASE.razorpay_payment_id),
    });

    expect(repo.createBundleSubscriptions).toHaveBeenCalledWith({
      user_id:             1,
      syllabus_ids:        [10, 20, 30],
      razorpay_order_id:   "ord_bundle",
      razorpay_payment_id: "pay_bundle",
    });
    expect(repo.createSubscription).not.toHaveBeenCalled();
    expect(subs).toHaveLength(3);
  });

  it("throws on invalid signature even for BUNDLE", async () => {
    await expect(
      subscriptionsService.verify({ ...BASE, razorpay_signature: "wrong" })
    ).rejects.toThrow("Invalid payment signature");
  });

  it("falls back to createSubscription when syllabus_ids is empty", async () => {
    const mockSub = { id: 5, expiry_date: new Date() };
    repo.createSubscription.mockResolvedValue(mockSub);

    await subscriptionsService.verify({
      ...BASE,
      syllabus_ids:        [],
      razorpay_signature: validSig(BASE.razorpay_order_id, BASE.razorpay_payment_id),
    });

    // Empty syllabus_ids → falls through to single createSubscription
    expect(repo.createSubscription).toHaveBeenCalledTimes(1);
    expect(repo.createBundleSubscriptions).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe("subscriptionsService.recordView", () => {
  it("delegates to repository", async () => {
    repo.recordView.mockResolvedValue({ allowed: true, questions_used: 3 });

    const result = await subscriptionsService.recordView(1, 5);

    expect(repo.recordView).toHaveBeenCalledWith(1, 5);
    expect(result.allowed).toBe(true);
  });
});
