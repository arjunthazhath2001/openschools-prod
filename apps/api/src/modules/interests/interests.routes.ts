import { Router } from "express";
import { interestsController } from "./interests.controller.js";

const router = Router();

router.get("/admin/all",             interestsController.adminGetAll);
router.get("/:syllabusId/status",    interestsController.getStatus);
router.post("/register",             interestsController.register);
router.post("/remove",               interestsController.remove);

export default router;
