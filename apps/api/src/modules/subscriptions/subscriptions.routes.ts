import { Router } from "express";
import { subscriptionsController } from "./subscriptions.controller.js";

const router = Router();

router.get("/admin/all",        subscriptionsController.adminGetAll);
router.get("/status",           subscriptionsController.getStatus);
router.get("/user-syllabi",     subscriptionsController.getUserSyllabi);
router.post("/order",           subscriptionsController.createOrder);
router.post("/verify",          subscriptionsController.verify);
router.post("/questions/:questionId/record-view", subscriptionsController.recordView);

export default router;
