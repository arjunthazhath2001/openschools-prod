import { Router } from "express";
import { languagesController } from "./languages.controller.js";

const router = Router();

router.get("/",          languagesController.getActive);   // public — onboarding dropdown
router.get("/all",       languagesController.getAll);      // admin
router.post("/",         languagesController.create);      // admin
router.patch("/:id",     languagesController.update);      // admin

export default router;
