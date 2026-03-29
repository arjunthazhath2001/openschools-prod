import { Router } from "express";
import multer from "multer";
import { questionsController } from "./questions.controller.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// ─── Question Modes ───────────────────────────────────────────────────────────
router.get("/modes",        questionsController.getModes);
router.post("/modes",       questionsController.createMode);
router.patch("/modes/:id",  questionsController.updateMode);

// ─── Question Types (bulk-upload before /:id) ─────────────────────────────────
router.post("/types/bulk-upload",   upload.single("file"), questionsController.bulkUploadTypes);
router.get("/types/available",      questionsController.getAvailableTypes);
router.get("/types",                questionsController.getTypes);
router.post("/types",               questionsController.createType);
router.patch("/types/:id",          questionsController.updateType);
router.delete("/types/:id",         questionsController.deleteType);

// ─── Available Marks ──────────────────────────────────────────────────────────
router.get("/marks/available",      questionsController.getAvailableMarks);

// ─── Generation Batches ───────────────────────────────────────────────────────
router.get("/batches",          questionsController.getBatches);
router.patch("/batches/:id",    questionsController.updateBatch);
router.delete("/batches/:id",   questionsController.deleteBatch);

// ─── Questions ────────────────────────────────────────────────────────────────
router.get("/stats",    questionsController.getSyllabusStats);
router.get("/",         questionsController.getQuestions);
router.get("/:id",      questionsController.getQuestion);
router.patch("/:id",    questionsController.updateQuestion);
router.delete("/:id",   questionsController.deleteQuestion);

export default router;
