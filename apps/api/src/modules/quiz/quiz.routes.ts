import { Router } from "express";
import { quizController } from "./quiz.controller.js";

const router = Router();

// Shows
router.get("/shows",                                         quizController.listShows);
router.post("/shows",                                        quizController.createShow);
router.get("/shows/:showId",                                 quizController.getShow);
router.delete("/shows/:showId",                              quizController.deleteShow);
router.post("/shows/:showId/replace-all",                    quizController.replaceAllQuestions);
router.patch("/shows/:showId/month",                         quizController.moveShowToMonth);
router.post("/shows/:showId/end",                            quizController.endShow);

// Contestants
router.post("/shows/:showId/contestants",                           quizController.createContestant);
router.patch("/shows/:showId/contestants/:contestantId",            quizController.updateContestant);
router.post("/shows/:showId/login",                                 quizController.loginContestant);

// Questions
router.post("/shows/:showId/questions/generate",             quizController.generateQuestions);
router.post("/shows/:showId/generate-audio",                 quizController.generateAudio);
router.post("/shows/:showId/recording-go",                   quizController.setRecordingGo);
router.get("/shows/:showId/recording-go",                    quizController.getRecordingGo);
router.patch("/shows/:showId/video-path",                    quizController.saveVideoPath);
router.patch("/shows/:showId/title",                         quizController.updateTitle);
router.patch("/shows/:showId/hook",                          quizController.updateHook);
router.delete("/shows/:showId/questions/:questionId",        quizController.deleteQuestion);
router.post("/shows/:showId/questions/:questionId/replace",  quizController.replaceQuestion);
router.patch("/shows/:showId/questions/:questionId/image",   quizController.updateQuestionImage);

// Game flow (host-only)
router.post("/shows/:showId/questions/:questionId/activate", quizController.activateQuestion);
router.post("/shows/:showId/questions/:questionId/reveal",   quizController.revealQuestion);
router.post("/shows/:showId/questions/:questionId/unreveal", quizController.unrevealQuestion);
router.post("/shows/:showId/questions/:questionId/mark",     quizController.markResultByQuestion);
router.post("/shows/:showId/buzzes/:buzzId/result",          quizController.markResult);
router.post("/shows/:showId/questions/:questionId/second-chance", quizController.markSecondChanceResult);

export default router;
