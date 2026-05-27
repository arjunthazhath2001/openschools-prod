// Must be the very first import so env vars are available to all other modules.
// pm2 sets cwd = apps/api, so dotenv/config finds apps/api/.env automatically.
import "dotenv/config";

import { createServer } from "http";
import { Server as SocketIoServer } from "socket.io";
import app from "./app.js";
import { prisma } from "@repo/database";
import { setIo } from "./ws/socket.js";
import { attachQuizWs } from "./ws/quiz.ws.js";

// Prevent PM2 from restarting the process when Nginx closes an upstream
// connection mid-request (ECONNRESET / EPIPE). This happens when the
// proxy_read_timeout fires during long AI generation calls — the socket
// dies but the DB write can still complete safely in the background.
process.on("uncaughtException", (err: any) => {
  if (err?.code === "ECONNRESET" || err?.code === "EPIPE" || err?.message?.includes("write after end")) {
    console.warn("[server] Client disconnected (ignored):", err.message);
  } else {
    console.error("[server] Uncaught exception — exiting:", err);
    process.exit(1);
  }
});

process.on("unhandledRejection", (reason: any) => {
  const msg = reason?.message ?? String(reason);
  if (reason?.code === "ECONNRESET" || reason?.code === "EPIPE" || msg.includes("write after end")) {
    console.warn("[server] Unhandled rejection (client disconnected):", msg);
  } else {
    console.error("[server] Unhandled rejection:", reason);
  }
});

const PORT = parseInt(process.env.PORT ?? "5001", 10);

const httpServer = createServer(app);

const io = new SocketIoServer(httpServer, {
  cors: {
    origin: [
      "http://localhost:3000",
      "https://openschools.space",
      "https://www.openschools.space",
    ],
    methods: ["GET", "POST"],
    credentials: true,
  },
});

setIo(io);
attachQuizWs(io);

httpServer.listen(PORT, () => {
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
