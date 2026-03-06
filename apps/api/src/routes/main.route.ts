import { Router } from "express";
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

const router = Router();

router.use("/geography",          geographyRoutes);
router.use("/institutions",       institutionsRoutes);
router.use("/higher-education",   higherEducationRoutes);
router.use("/competitive-exams",  competitiveExamsRoutes);
router.use("/academic",           academicRoutes);
router.use("/questions",          questionsRoutes);
router.use("/documents",          documentsRoutes);
router.use("/blog",               blogRoutes);
router.use("/question-generator", questionGeneratorRoutes);
router.use("/practice",           practiceRoutes);
router.use("/auth",               authRoutes);
router.use("/languages",          languagesRoutes);
router.use("/subscriptions",      subscriptionsRoutes);
router.use("/filter-init",        filterInitRoutes);

export const mainRouter = router;