import rateLimit from "express-rate-limit";

// Three separate limiters because different routes have different cost and abuse profiles.
// All use an in-memory counter per IP — fine for a single server. If we ever run multiple
// servers, swap the store for `rate-limit-redis` so all instances share the same counter.

const json429 = (_req: any, res: any) =>
  res.status(429).json({
    error: "Too many requests. Please slow down and try again shortly.",
  });

/** General limiter — all routes: 300 requests / minute per IP */
export const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: json429,
});

// Auth routes are the highest-value target for bots (credential stuffing, fake account
// creation). Limit is 60 not 20 — we had a production incident where multi-tab users
// hit 20/min on session-check alone (1 check per 2 min × many tabs) and were falsely
// signed out. 60 comfortably covers ~30 simultaneous tabs while still blocking bots.
/** Auth limiter — /auth/*: 60 requests / minute per IP */
export const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: json429,
});

// Each generation call streams up to 32k output tokens from Claude + fires multiple
// Supermemory queries. Low limit protects API cost and prevents RAM exhaustion from
// concurrent large response buffers. The singleton lock (_generationInProgress) is a
// second line of defence at the service layer.
/** Question-generator limiter — expensive AI route: 30 requests / minute per IP */
export const questionGeneratorLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: json429,
});
