import { Router } from "express";
import { papersController } from "./papers.controller.js";

const router = Router();

router.get("/questions",          papersController.getQuestions);
router.get("/pricing",            papersController.getPricing);
router.post("/admin/generate",    papersController.adminGenerate);
router.post("/teacher/order",     papersController.teacherOrder);
router.post("/teacher/generate",  papersController.teacherGenerate);
router.get("/teacher/history",    papersController.teacherHistory);

export default router;
