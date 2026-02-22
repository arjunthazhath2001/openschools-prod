import { Router } from "express";
import { geographyController } from "./geography.controller.js";

const router = Router();

// ADMIN
router.get("/countries", geographyController.getAdminCountries);
router.post("/countries", geographyController.createCountry);
router.patch("/countries/:id", geographyController.updateCountry);

// PUBLIC
router.get("/public/countries", geographyController.getPublicCountries);

export default router;