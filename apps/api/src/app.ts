import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import { mainRouter } from "./routes/main.route.js";

const app = express();

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    const allowed = [
      "http://localhost:3002",
      "https://openschools.space",
      "https://www.openschools.space",
    ];
    if (!origin || allowed.includes(origin)) callback(null, true);
    else callback(new Error(`CORS: origin ${origin} not allowed`));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
};

app.options("*", cors(corsOptions)); // handle preflight before everything
app.use(cors(corsOptions));
app.use(express.json());

app.use("/", mainRouter);

// Global error handler — catches unhandled async throws from controllers
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[error]", err?.message ?? err);
  res.status(500).json({ error: err?.message ?? "Internal server error" });
});

export default app;