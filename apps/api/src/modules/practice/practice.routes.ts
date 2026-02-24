import { Router } from "express";
import { practiceController } from "./practice.controller.js";

const router = Router();

router.get("/questions/:questionId/likes/count",    practiceController.getLikeCount);
router.get("/questions/:questionId/comments",       practiceController.getComments);
router.get("/questions/:questionId/comments/count", practiceController.getCommentCount);
router.post("/questions/:questionId/comments",      practiceController.addComment);
router.post("/questions/:questionId/report",        practiceController.reportQuestion);

export default router;
