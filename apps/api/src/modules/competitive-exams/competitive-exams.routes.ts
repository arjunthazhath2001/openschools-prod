import { Router } from "express";
import multer from "multer";
import { competitiveExamsController } from "./competitive-exams.controller.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// ── PUBLIC ────────────────────────────────────────────────────────────────────
router.get("/public",              competitiveExamsController.getPublicExams);
router.get("/public/levels",       competitiveExamsController.getPublicLevels);
router.get("/public/papers",       competitiveExamsController.getPublicPapers);

// ── ADMIN — Exams ─────────────────────────────────────────────────────────────
router.get("/",                    competitiveExamsController.getAdminExams);
router.post("/",                   competitiveExamsController.createExam);
router.patch("/:id",               competitiveExamsController.updateExam);
router.post("/bulk-upload",        upload.single("file"), competitiveExamsController.bulkUpload);

// ── ADMIN — Levels ────────────────────────────────────────────────────────────
router.get("/levels",              competitiveExamsController.getAdminLevels);
router.post("/levels",             competitiveExamsController.createLevel);
router.patch("/levels/:id",        competitiveExamsController.updateLevel);
router.post("/levels/bulk-upload", upload.single("file"), competitiveExamsController.bulkUploadLevels);

// ── ADMIN — Papers ────────────────────────────────────────────────────────────
router.get("/papers",              competitiveExamsController.getAdminPapers);
router.post("/papers",             competitiveExamsController.createPaper);
router.patch("/papers/:id",        competitiveExamsController.updatePaper);
router.post("/papers/bulk-upload", upload.single("file"), competitiveExamsController.bulkUploadPapers);

export default router;
