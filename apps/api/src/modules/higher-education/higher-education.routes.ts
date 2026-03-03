import { Router } from "express";
import multer from "multer";
import { higherEducationController } from "./higher-education.controller.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// ADMIN – Universities
router.get("/universities",       higherEducationController.getAdminUniversities);
router.post("/universities",      higherEducationController.createUniversity);
router.patch("/universities/:id", higherEducationController.updateUniversity);

// ADMIN – Programs
router.get("/programs",       higherEducationController.getAdminPrograms);
router.post("/programs",      higherEducationController.createProgram);
router.patch("/programs/:id", higherEducationController.updateProgram);

// ADMIN – Specializations
router.get("/specializations",       higherEducationController.getAdminSpecializations);
router.post("/specializations",      higherEducationController.createSpecialization);
router.patch("/specializations/:id", higherEducationController.updateSpecialization);

// ADMIN – Semesters
router.get("/semesters",       higherEducationController.getAdminSemesters);
router.post("/semesters",      higherEducationController.createSemester);
router.patch("/semesters/:id", higherEducationController.updateSemester);

// ADMIN – Bulk upload (universities)
router.post("/universities/bulk-upload", upload.single("file"), higherEducationController.bulkUploadUniversities);

// ADMIN – Bulk upload (programs + specializations)
router.post("/bulk-upload", upload.single("file"), higherEducationController.bulkUpload);

// PUBLIC
router.get("/public/universities",    higherEducationController.getPublicUniversities);
router.get("/public/programs",        higherEducationController.getPublicPrograms);
router.get("/public/specializations", higherEducationController.getPublicSpecializations);
router.get("/public/semesters",       higherEducationController.getPublicSemesters);

export default router;
