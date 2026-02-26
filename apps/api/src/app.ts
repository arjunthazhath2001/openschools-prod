import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import { mainRouter } from "./routes/main.route.js";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/", mainRouter);

// Global error handler — catches unhandled async throws from controllers
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[error]", err?.message ?? err);
  res.status(500).json({ error: err?.message ?? "Internal server error" });
});

export default app;