import rateLimit from "express-rate-limit";

const json429 = (_req: any, res: any) =>
  res.status(429).json({
    error: "Too many requests. Please slow down and try again shortly.",
  });

/** General limiter — all routes: 100 requests / minute per IP */
export const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 100,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: json429,
});

/** Auth limiter — /auth/*: 20 requests / minute per IP */
export const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: json429,
});

/** Question-generator limiter — expensive AI route: 30 requests / minute per IP */
export const questionGeneratorLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: json429,
});
