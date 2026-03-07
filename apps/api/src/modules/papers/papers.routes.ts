import { Router } from "express";
import { papersController } from "./papers.controller.js";

const router = Router();

router.get("/questions",                      papersController.getQuestions);
router.get("/pricing",                        papersController.getPricing);
router.post("/admin/generate",                papersController.adminGenerate);
router.post("/teacher/order",                 papersController.teacherOrder);
router.post("/teacher/generate",              papersController.teacherGenerate);
router.get("/teacher/history",                papersController.teacherHistory);
router.get("/teacher/download/:paper_id",     papersController.teacherDownload);
router.get("/practice-questions",             papersController.getPracticeQuestions);
router.get("/auto/counts",                    papersController.getAutoCounts);
router.get("/teacher/used-ids",               papersController.getTeacherUsedIds);
router.post("/admin/auto-generate",           papersController.adminAutoGenerate);
router.post("/teacher/auto-order",            papersController.teacherAutoOrder);
router.post("/teacher/auto-generate",         papersController.teacherAutoGenerate);
router.get("/marketing/list",                 papersController.listMarketingPapers);
router.post("/marketing/generate",            papersController.marketingGenerate);
router.get("/marketing/:token/pdf",           papersController.downloadMarketingPdf);
router.get("/marketing/:token",               papersController.getMarketingPaper);
router.post("/admin/marketing/generate-by-mark", papersController.adminMarketingGenerateByMark);
router.post("/teacher/free-generate",         papersController.teacherFreeGenerate);
router.post("/teacher/auto-free-generate",    papersController.teacherAutoFreeGenerate);

export default router;
