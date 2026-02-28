import { config } from "dotenv";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client.js";
import pg from "pg";

// Load DATABASE_URL from this package's own .env using an absolute path —
// independent of process.cwd() so it works regardless of who imports us.
const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, "../.env"), override: false });

// Use pg connection pool (TCP) instead of Neon WebSocket adapter.
// WebSocket adapter is for serverless (new connection per request).
// On a persistent VPS process, the WebSocket drops on Neon auto-suspend
// and the entire Prisma instance dies — pg pool auto-reconnects.
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });


export { prisma };
