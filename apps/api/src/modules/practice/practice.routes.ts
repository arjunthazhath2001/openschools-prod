import { Router } from "express";
import { practiceController } from "./practice.controller.js";

const router = Router();

// SESSION TRACKING DISABLED — commented out to reduce DB CPU load.
// router.get("/sessions/active-count",              practiceController.getActiveSessionCount);
// router.post("/sessions/start",                    practiceController.startSession);
// router.post("/sessions/:sessionId/heartbeat",     practiceController.heartbeatSession);
// router.post("/sessions/:sessionId/end",           practiceController.endSession);
router.get("/stats",                                 practiceController.getUserStats);
router.get("/liked-questions",                       practiceController.getLikedQuestions);
router.get("/my-comments",                           practiceController.getMyComments);
router.get("/viewed-ids",                            practiceController.getViewedIds);
router.post("/questions/:questionId/view",           practiceController.recordView);
router.get("/questions/:questionId/likes/count",    practiceController.getLikeCount);
router.get("/questions/:questionId/likes/status",   practiceController.getQuestionLikeStatus);
router.post("/questions/:questionId/like",          practiceController.toggleQuestionLike);
router.get("/questions/:questionId/comments",       practiceController.getComments);
router.get("/questions/:questionId/comments/count", practiceController.getCommentCount);
router.post("/questions/:questionId/comments",      practiceController.addComment);
router.delete("/comments/:commentId",               practiceController.deleteComment);
router.post("/comments/:commentId/like",            practiceController.likeComment);
router.post("/questions/:questionId/report",        practiceController.reportQuestion);

export default router;
