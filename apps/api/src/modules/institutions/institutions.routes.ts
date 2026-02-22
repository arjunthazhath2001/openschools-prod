import { Router } from "express";
import multer from "multer";
import { institutionsController } from "./institutions.controller.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// ADMIN – Institutions
router.get("/institutions",     institutionsController.getAdminInstitutions);
router.post("/institutions",    institutionsController.createInstitution);
router.patch("/institutions/:id", institutionsController.updateInstitution);

// ADMIN – Boards
router.get("/boards",           institutionsController.getAdminBoards);
router.post("/boards",          institutionsController.createBoard);
router.patch("/boards/:id",     institutionsController.updateBoard);

// ADMIN – Grades
router.get("/grades",           institutionsController.getAdminGrades);
router.post("/grades",          institutionsController.createGrade);
router.patch("/grades/:id",     institutionsController.updateGrade);

// ADMIN – Schools (bulk-upload must come before parameterized routes)
router.post("/schools/bulk-upload", upload.single("file"), institutionsController.bulkUploadSchools);
router.get("/schools",          institutionsController.getAdminSchools);
router.post("/schools",         institutionsController.createSchool);
router.patch("/schools/:id",    institutionsController.updateSchool);

// PUBLIC
router.get("/public/institutions", institutionsController.getPublicInstitutions);
router.get("/public/boards",       institutionsController.getPublicBoards);
router.get("/public/grades",       institutionsController.getPublicGrades);
router.get("/public/schools",      institutionsController.getPublicSchools);

export default router;
