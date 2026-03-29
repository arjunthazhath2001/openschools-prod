import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import path from "path";
import { mainRouter } from "./routes/main.route.js";
import {
  generalLimiter,
  authLimiter,
  questionGeneratorLimiter,
} from "./middleware/rate-limit.js";

const app = express();
app.set("trust proxy", 1);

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

app.use(cors(corsOptions));
app.use(express.json());
app.use("/audio", express.static(path.join(process.cwd(), "public", "audio")));
app.use("/images", express.static(path.join(process.cwd(), "public", "images")));

// Rate limiting — applied before any route handlers
app.use(generalLimiter);
app.use("/auth", authLimiter);
app.use("/question-generator", questionGeneratorLimiter);

app.use("/", mainRouter);

// Global error handler — catches unhandled async throws from controllers
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[error]", err?.message ?? err);
  res.status(500).json({ error: err?.message ?? "Internal server error" });
});

export default app;