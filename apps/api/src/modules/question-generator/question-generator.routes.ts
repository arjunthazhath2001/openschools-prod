import { Router } from "express";
import { questionGeneratorController } from "./question-generator.controller.js";

const router = Router();

// POST /question-generator/generate
router.post("/generate", questionGeneratorController.generate);

// GET  /question-generator/pending?batch_id=<id>
router.get("/pending", questionGeneratorController.getPendingQuestions);

// PATCH /question-generator/approve/:id
router.patch("/approve/:id", questionGeneratorController.approveQuestion);

// PATCH /question-generator/reject/:id
router.patch("/reject/:id", questionGeneratorController.rejectQuestion);

export default router;
