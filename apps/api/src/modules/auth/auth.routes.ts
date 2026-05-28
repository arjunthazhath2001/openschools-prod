import { Router } from "express";
import { authController } from "./auth.controller.js";

const router = Router();

router.get("/role/:clerk_user_id", authController.getRole);
router.get("/users",               authController.listUsers);
router.get("/students",            authController.listStudents);
router.get("/teachers",            authController.listTeachers);
router.patch("/users/:id",  authController.updateUser);
router.delete("/users/:id", authController.deleteUser);
router.post("/sync",           authController.sync);
router.post("/onboarding",     authController.onboarding);
router.get("/session-check",   authController.sessionCheck);

export default router;
