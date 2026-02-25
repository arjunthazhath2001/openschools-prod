import { Router } from "express";
import { authController } from "./auth.controller.js";

const router = Router();

router.post("/sync",       authController.sync);
router.post("/onboarding", authController.onboarding);

export default router;
