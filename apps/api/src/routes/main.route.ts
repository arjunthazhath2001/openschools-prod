import { Router, type Request, type Response, type NextFunction } from "express";
import { cacheDel } from "../config/redis.js";
import geographyRoutes          from "../modules/geography/geography.routes.js";
import institutionsRoutes       from "../modules/institutions/institutions.routes.js";
import higherEducationRoutes    from "../modules/higher-education/higher-education.routes.js";
import competitiveExamsRoutes   from "../modules/competitive-exams/competitive-exams.routes.js";
import academicRoutes           from "../modules/academic/academic.routes.js";
import questionsRoutes          from "../modules/questions/questions.routes.js";
import documentsRoutes          from "../modules/documents/documents.routes.js";
import blogRoutes               from "../modules/blog/blog.routes.js";
import questionGeneratorRoutes  from "../modules/question-generator/question-generator.routes.js";
import practiceRoutes           from "../modules/practice/practice.routes.js";
import authRoutes               from "../modules/auth/auth.routes.js";
import languagesRoutes          from "../modules/languages/languages.routes.js";
import subscriptionsRoutes      from "../modules/subscriptions/subscriptions.routes.js";
import filterInitRoutes         from "../modules/filter-init/filter-init.routes.js";
import papersRoutes             from "../modules/papers/papers.routes.js";
// import quizRoutes               from "../modules/quiz/quiz.routes.js"; // DISABLED — Live Quiz Show Module
import interestsRoutes          from "../modules/interests/interests.routes.js";

const router = Router();

// ─── Filter-init cache busting ────────────────────────────────────────────────
//
// /filter-init returns a single cached payload that populates every dropdown on
// the practice filter page (country, institution, board, grade, etc.).  Whenever
// any of those reference tables are mutated, the stale cache must be evicted so
// the next request fetches fresh data from the database.
//
// Strategy: wrap res.json so the bust fires *after* a successful response is
// sent.  This means errors (non-2xx paths where res.json still called with an
// error body) will also bust the cache — acceptable, because a failed write
// leaves the DB unchanged so the subsequent filter-init fetch just re-caches
// the same data harmlessly.
const bustFilterCache = (_req: Request, res: Response, next: NextFunction) => {
  const origJson = res.json.bind(res);
  // Override res.json: delete the Redis key then delegate to the real res.json.
  // cacheDel errors are silently swallowed — a stale cache is better than a
  // 500 caused by a Redis hiccup on an otherwise successful write.
  res.json = (body) => { cacheDel("filter:init").catch(() => {}); return origJson(body); };
  next();
};

// Only attach bustFilterCache to state-mutating HTTP methods.
// GET/HEAD/OPTIONS never change data so there is nothing to bust.
const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const onWrites = (handler: typeof bustFilterCache) =>
  (req: Request, res: Response, next: NextFunction) =>
    WRITE_METHODS.has(req.method) ? handler(req, res, next) : next();

// ─── Route groups ─────────────────────────────────────────────────────────────
//
// Routes marked with onWrites(bustFilterCache) feed data that appears in the
// /filter-init response (countries, states, institutions, boards, grades …).
// Routes without it (questions, documents, blog …) are not referenced by the
// filter dropdowns, so no cache busting is needed there.

// Reference data — affects filter dropdowns → bust cache on writes
router.use("/geography",          onWrites(bustFilterCache), geographyRoutes);
router.use("/institutions",       onWrites(bustFilterCache), institutionsRoutes);
router.use("/higher-education",   onWrites(bustFilterCache), higherEducationRoutes);
router.use("/competitive-exams",  onWrites(bustFilterCache), competitiveExamsRoutes);
router.use("/academic",           onWrites(bustFilterCache), academicRoutes);

// Content / user-facing data — not referenced by filter dropdowns
router.use("/questions",          questionsRoutes);
router.use("/documents",          documentsRoutes);
router.use("/blog",               blogRoutes);
router.use("/question-generator", questionGeneratorRoutes);
router.use("/practice",           practiceRoutes);
router.use("/auth",               authRoutes);
router.use("/languages",          languagesRoutes);
router.use("/subscriptions",      subscriptionsRoutes);
router.use("/filter-init",        filterInitRoutes);
router.use("/papers",             papersRoutes);
// router.use("/quiz",               quizRoutes); // DISABLED — Live Quiz Show Module
router.use("/interests",          interestsRoutes);

export const mainRouter = router;