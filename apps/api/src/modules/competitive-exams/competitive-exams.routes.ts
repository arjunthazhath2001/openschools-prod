import { Router } from "express";
import multer from "multer";
import { competitiveExamsController } from "./competitive-exams.controller.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// ADMIN
router.get("/",           competitiveExamsController.getAdminExams);
router.post("/",          competitiveExamsController.createExam);
router.patch("/:id",      competitiveExamsController.updateExam);
router.post("/bulk-upload", upload.single("file"), competitiveExamsController.bulkUpload);

// PUBLIC
router.get("/public", competitiveExamsController.getPublicExams);

export default router;
