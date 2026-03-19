/**
 * record-quiz.mjs
 * Records a quiz reel using OBS Studio (handles video + audio sync natively).
 *
 * ── One-time OBS setup ────────────────────────────────────────────────────────
 *  1. Install OBS Studio: https://obsproject.com
 *  2. Settings → Video → Canvas Resolution & Output Resolution: 1080×1920
 *  3. Settings → Output → Recording → Format: MP4
 *  4. Add a Scene with source: Window Capture → select "Chromium"
 *     Right-click source → Transform → Fit to Screen
 *  5. Tools → WebSocket Server Settings → Enable WebSocket server
 *     Set a password, leave port at 4455
 *  6. Set OBS_PASSWORD below (or export OBS_PASSWORD=... in your shell)
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Usage:
 *   node scripts/record-quiz.mjs <showId>
 */

import { chromium } from "playwright";
import OBSWebSocket from "obs-websocket-js";
import path from "path";
import os from "os";

const SHOW_ID  = process.argv[2] ?? "1";
const QUIZ_URL = `https://openschools.space/quiz/${SHOW_ID}/autoplay?autostart=1`;

const OBS_HOST     = "ws://127.0.0.1:4455";
const OBS_PASSWORD = process.env.OBS_PASSWORD ?? "openschools";

async function main() {
  // 1. Connect to OBS WebSocket
  const obs = new OBSWebSocket();
  try {
    await obs.connect(OBS_HOST, OBS_PASSWORD);
  } catch {
    console.error("❌  Cannot connect to OBS.");
    console.error("    • Make sure OBS Studio is open.");
    console.error("    • Tools → WebSocket Server Settings → Enable");
    console.error("    • Check OBS_PASSWORD matches.");
    process.exit(1);
  }
  console.log("✅  Connected to OBS");

  // 2. Start OBS recording
  await obs.call("StartRecord");
  console.log("🎬  OBS recording started\n");

  // 3. Open the quiz in Playwright — visible window so OBS can capture it
  const browser = await chromium.launch({
    headless: false,
    args: ["--window-size=480,920", "--window-position=0,0"],
  });
  const context = await browser.newContext({ viewport: { width: 480, height: 920 } });
  const page    = await context.newPage();
  await page.goto(QUIZ_URL);

  console.log("⏳  Quiz running…\n");

  // 4. Wait for the end screen
  await page.waitForSelector("text=That's a wrap", { timeout: 300_000 });
  console.log("✋  End detected — stopping OBS…");

  // Give OBS a moment to capture the end screen
  await new Promise((r) => setTimeout(r, 1500));

  // 5. Stop OBS recording — returns the saved file path
  const { outputPath } = await obs.call("StopRecord");
  await obs.disconnect();

  // 6. Close browser
  await context.close();
  await browser.close();

  console.log(`\n🎬  Saved: ${outputPath}`);
  console.log(`SAVED_TO:${outputPath}\n`);
}

main().catch((err) => {
  console.error("\n❌ ", err.message);
  process.exit(1);
});
