import { Router } from "express";
import multer from "multer";
import { geographyController } from "./geography.controller.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// ADMIN – Countries
router.get("/countries", geographyController.getAdminCountries);
router.post("/countries", geographyController.createCountry);
router.patch("/countries/:id", geographyController.updateCountry);

// ADMIN – States
router.get("/states", geographyController.getAdminStates);
router.post("/states", geographyController.createState);
router.patch("/states/:id", geographyController.updateState);

// ADMIN – Districts
router.get("/districts", geographyController.getAdminDistricts);
router.post("/districts", geographyController.createDistrict);
router.patch("/districts/:id", geographyController.updateDistrict);

// ADMIN – Bulk upload (Excel)
router.post("/bulk-upload", upload.single("file"), geographyController.bulkUpload);

// PUBLIC
router.get("/public/countries", geographyController.getPublicCountries);
router.get("/public/states", geographyController.getPublicStates);
router.get("/public/districts", geographyController.getPublicDistricts);
router.get("/public/schools", geographyController.searchPublicSchools);

export default router;