// Must be the very first import so env vars are available to all other modules.
// pm2 sets cwd = apps/api, so dotenv/config finds apps/api/.env automatically.
import "dotenv/config";

import app from "./app.js";
import { prisma } from "@repo/database";

const PORT = 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);

  // Keep NeonDB awake — ping every 4 minutes to prevent auto-suspend cold starts
  setInterval(async () => {
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch (e) {
      console.warn("[keep-alive] DB ping failed:", e);
    }
  }, 4 * 60 * 1000);
});