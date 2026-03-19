/**
 * record-quiz.mjs
 * Records a quiz reel via OBS Studio Browser Source.
 *
 * ── One-time OBS setup ────────────────────────────────────────────────────────
 *  1. Sources → + → Browser → name it exactly: Quiz Browser
 *     URL: https://openschools.space  (placeholder, updated automatically)
 *     Width: 1080   Height: 1920
 *     ✅ Control audio via OBS
 *  2. Settings → Video → Base & Output Resolution: 1080×1920
 *  3. Settings → Output → Recording → Format: MP4
 *  4. Tools → WebSocket Server Settings → Enable, password: openschools
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Usage:
 *   node scripts/record-quiz.mjs <showId>
 */

import OBSWebSocket from "obs-websocket-js";
import http from "http";

const SHOW_ID      = process.argv[2] ?? "1";
const QUIZ_URL     = `https://openschools.space/quiz/${SHOW_ID}/autoplay?autostart=1`;
const OBS_HOST     = "ws://127.0.0.1:4455";
const OBS_PASSWORD = process.env.OBS_PASSWORD ?? "openschools";
const SOURCE_NAME  = "Quiz Browser";
const DONE_PORT    = 4546;

// Small HTTP server that resolves when the quiz page signals completion
function waitForDoneSignal() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
      if (req.method === "OPTIONS") { res.writeHead(200); res.end(); return; }
      res.writeHead(200);
      res.end(JSON.stringify({ ok: true }));
      server.close();
      resolve();
    });
    server.listen(DONE_PORT, "127.0.0.1", () => {
      console.log(`    (waiting for quiz to finish on port ${DONE_PORT})`);
    });
  });
}

async function main() {
  // 1. Connect to OBS
  const obs = new OBSWebSocket();
  try {
    await obs.connect(OBS_HOST, OBS_PASSWORD);
  } catch {
    console.error("❌  Cannot connect to OBS.");
    console.error("    • Make sure OBS Studio is open.");
    console.error("    • Tools → WebSocket Server Settings → Enable");
    console.error(`    • Password should be: ${OBS_PASSWORD}`);
    process.exit(1);
  }
  console.log("✅  Connected to OBS");

  // 2. Point the Browser Source at the correct quiz URL, at 480×920
  await obs.call("SetInputSettings", {
    inputName: SOURCE_NAME,
    inputSettings: { url: QUIZ_URL, width: 480, height: 920 },
  });
  console.log(`🌐  Browser Source → ${QUIZ_URL}`);

  // 3. Scale the source to fill the 1080×1920 canvas via transform
  const { currentProgramSceneName } = await obs.call("GetCurrentProgramScene");
  const { sceneItems } = await obs.call("GetSceneItemList", {
    sceneName: currentProgramSceneName,
  });
  const item = sceneItems.find((i) => i.sourceName === SOURCE_NAME);
  if (!item) {
    console.error(`❌  Source "${SOURCE_NAME}" not found in scene "${currentProgramSceneName}".`);
    await obs.disconnect();
    process.exit(1);
  }
  await obs.call("SetSceneItemTransform", {
    sceneName: currentProgramSceneName,
    sceneItemId: item.sceneItemId,
    sceneItemTransform: {
      positionX: 0,
      positionY: 0,
      boundsType: "OBS_BOUNDS_STRETCH",
      boundsAlignment: 0,
      boundsWidth: 1080,
      boundsHeight: 1920,
    },
  });
  console.log("📐  Transform set: 480×920 → 1080×1920");

  // Give the browser source a moment to load before recording starts
  await new Promise((r) => setTimeout(r, 2000));

  // 3. Start OBS recording
  await obs.call("StartRecord");
  console.log("🎬  OBS recording started\n");

  // 4. Wait for the quiz page to signal completion (fetch to localhost:4546/done)
  console.log("⏳  Quiz running…\n");
  await waitForDoneSignal();
  console.log("\n✋  End detected — stopping OBS…");

  // Let the end screen stay visible for a moment before cutting
  await new Promise((r) => setTimeout(r, 1500));

  // 5. Stop OBS recording — returns the saved file path
  const { outputPath } = await obs.call("StopRecord");
  await obs.disconnect();

  console.log(`\n🎬  Saved: ${outputPath}`);
  console.log(`SAVED_TO:${outputPath}\n`);
}

main().catch((err) => {
  console.error("\n❌ ", err.message);
  process.exit(1);
});
