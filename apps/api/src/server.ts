// Must be the very first import so env vars are available to all other modules.
// pm2 sets cwd = apps/api, so dotenv/config finds apps/api/.env automatically.
import "dotenv/config";

import { createServer } from "http";
import { Server as SocketIoServer } from "socket.io";
import app from "./app.js";
import { prisma } from "@repo/database";
import { setIo } from "./ws/socket.js";
// import { attachQuizWs } from "./ws/quiz.ws.js"; // DISABLED — Live Quiz Show Module

// ─── Global error handlers ────────────────────────────────────────────────────
//
// Prevent PM2 from restarting the process when Nginx closes an upstream
// connection mid-request (ECONNRESET / EPIPE). This happens when the
// proxy_read_timeout fires during long AI generation calls — Nginx gives up
// and tears down the TCP socket, but the DB write can still complete safely
// in the background. Without these handlers Node would crash with exit code 1,
// causing PM2 to restart and kill the in-flight AI job.
process.on("uncaughtException", (err: any) => {
  // These error codes indicate the remote socket was closed — safe to ignore.
  if (err?.code === "ECONNRESET" || err?.code === "EPIPE" || err?.message?.includes("write after end")) {
    console.warn("[server] Client disconnected (ignored):", err.message);
  } else {
    // Anything else is a genuine bug — log and exit so PM2 can restart cleanly.
    console.error("[server] Uncaught exception — exiting:", err);
    process.exit(1);
  }
});

// Same filtering logic for Promise rejections (e.g. socket write after the
// client disconnected inside an async function).
process.on("unhandledRejection", (reason: any) => {
  const msg = reason?.message ?? String(reason);
  if (reason?.code === "ECONNRESET" || reason?.code === "EPIPE" || msg.includes("write after end")) {
    console.warn("[server] Unhandled rejection (client disconnected):", msg);
  } else {
    console.error("[server] Unhandled rejection:", reason);
  }
});

// Default to 5001 so the API and the Next.js dev server (3000) don't collide
// when running locally. The EC2 deploy sets PORT=5001 explicitly in pm2.config.
const PORT = parseInt(process.env.PORT ?? "5001", 10);

// Wrap the Express app in a raw http.Server so Socket.IO can share the same
// port — Socket.IO attaches its own upgrade handler to the http.Server directly.
const httpServer = createServer(app);

// ─── Socket.IO setup ──────────────────────────────────────────────────────────
//
// Allow connections from the local dev server and both www / non-www production
// origins.  credentials:true is required because the browser sends cookies on
// WebSocket upgrade requests when the front-end and API are on different origins.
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

// Store the io instance in a module-level singleton so any route handler can
// emit events without importing server.ts (which would create a circular dep).
setIo(io);
// attachQuizWs(io); // DISABLED — Live Quiz Show Module

httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);

  // ─── NeonDB keep-alive ──────────────────────────────────────────────────
  // Neon's free tier suspends the compute after 5 minutes of inactivity,
  // causing a ~500ms cold-start delay on the next query.  Pinging every 4
  // minutes keeps the compute warm without exceeding Neon's rate limits.
  // The interval is intentionally below 5 minutes — 4 min gives a safety margin.
  setInterval(async () => {
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch (e) {
      // Log but don't crash — a failed keep-alive is recoverable; the next
      // real request will simply pay the cold-start penalty.
      console.warn("[keep-alive] DB ping failed:", e);
    }
  }, 4 * 60 * 1000);
});
