import { Router } from "express";
import multer from "multer";
import { academicController } from "./academic.controller.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// ─── Subjects ────────────────────────────────────────────────────────────────
router.get("/subjects/public",             academicController.getPublicSubjects);
router.post("/subjects/bulk-upload",       upload.single("file"), academicController.bulkUploadSubjects);
router.get("/subjects",                    academicController.getAdminSubjects);
router.post("/subjects",                   academicController.createSubject);
router.patch("/subjects/:id",              academicController.updateSubject);

// ─── Difficulty Levels ───────────────────────────────────────────────────────
router.get("/difficulty-levels",           academicController.getDifficultyLevels);
router.post("/difficulty-levels",          academicController.createDifficulty);
router.patch("/difficulty-levels/:id",     academicController.updateDifficulty);

// ─── Master Marks ────────────────────────────────────────────────────────────
router.get("/master-marks/public",         academicController.getPublicMarks);
router.get("/master-marks",                academicController.getAdminMarks);
router.post("/master-marks",               academicController.createMark);
router.patch("/master-marks/:id",          academicController.updateMark);

// ─── Syllabi ─────────────────────────────────────────────────────────────────
router.post("/syllabi/bulk-upload",        upload.single("file"), academicController.bulkUploadSyllabi);
router.get("/syllabi",                     academicController.getSyllabi);
router.get("/syllabi/:id",                 academicController.getSyllabusById);
router.post("/syllabi",                    academicController.createSyllabus);
router.patch("/syllabi/:id",               academicController.updateSyllabus);

// ─── Syllabus Allowed Marks ──────────────────────────────────────────────────
router.post("/syllabus-allowed-marks/bulk-upload", upload.single("file"), academicController.bulkUploadAllowedMarks);
router.get("/syllabus-allowed-marks",              academicController.getAllowedMarks);
router.post("/syllabus-allowed-marks",             academicController.createAllowedMark);
router.patch("/syllabus-allowed-marks/:id",        academicController.updateAllowedMark);

// ─── Units (also handles bulk content upload) ────────────────────────────────
router.post("/units/bulk-upload",          upload.single("file"), academicController.bulkUploadContent);
router.get("/units",                       academicController.getUnits);
router.post("/units",                      academicController.createUnit);
router.patch("/units/:id",                 academicController.updateUnit);

// ─── Chapters ────────────────────────────────────────────────────────────────
router.get("/chapters",                    academicController.getChapters);
router.post("/chapters",                   academicController.createChapter);
router.patch("/chapters/:id",              academicController.updateChapter);

// ─── Subtopics ───────────────────────────────────────────────────────────────
router.get("/subtopics",                   academicController.getSubtopics);
router.post("/subtopics",                  academicController.createSubtopic);
router.patch("/subtopics/:id",             academicController.updateSubtopic);

export default router;
