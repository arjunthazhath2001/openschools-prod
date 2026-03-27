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
import quizRoutes               from "../modules/quiz/quiz.routes.js";
import interestsRoutes          from "../modules/interests/interests.routes.js";

const router = Router();

// Bust the /filter-init cache after any write to routes whose data appears in
// the filter dropdowns. Runs on the response so it fires only on success paths.
const bustFilterCache = (_req: Request, res: Response, next: NextFunction) => {
  const origJson = res.json.bind(res);
  res.json = (body) => { cacheDel("filter:init").catch(() => {}); return origJson(body); };
  next();
};
const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const onWrites = (handler: typeof bustFilterCache) =>
  (req: Request, res: Response, next: NextFunction) =>
    WRITE_METHODS.has(req.method) ? handler(req, res, next) : next();

router.use("/geography",          onWrites(bustFilterCache), geographyRoutes);
router.use("/institutions",       onWrites(bustFilterCache), institutionsRoutes);
router.use("/higher-education",   onWrites(bustFilterCache), higherEducationRoutes);
router.use("/competitive-exams",  onWrites(bustFilterCache), competitiveExamsRoutes);
router.use("/academic",           onWrites(bustFilterCache), academicRoutes);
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
router.use("/quiz",               quizRoutes);
router.use("/interests",          interestsRoutes);

export const mainRouter = router;