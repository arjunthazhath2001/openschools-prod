import { Router } from "express";
import geographyRoutes from "../modules/geography/geography.routes";

const router = Router();

router.use("/geography", geographyRoutes);

export const mainRouter = router;