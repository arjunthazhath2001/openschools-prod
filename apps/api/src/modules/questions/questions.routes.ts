import { Router } from "express";
import { questionsController } from "./questions.controller.js";

const router = Router();

// ─── Question Modes ───────────────────────────────────────────────────────────
router.get("/modes",        questionsController.getModes);
router.post("/modes",       questionsController.createMode);
router.patch("/modes/:id",  questionsController.updateMode);

// ─── Generation Batches ───────────────────────────────────────────────────────
router.get("/batches",        questionsController.getBatches);
router.patch("/batches/:id",  questionsController.updateBatch);

// ─── Questions ────────────────────────────────────────────────────────────────
router.get("/",       questionsController.getQuestions);
router.patch("/:id",  questionsController.updateQuestion);

export default router;
