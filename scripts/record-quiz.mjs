/**
 * record-quiz.mjs
 * Records a quiz reel via OBS Studio Browser Source.
 *
 * OBS handles video + audio (Browser Source captures both natively).
 * A headless Playwright browser runs the quiz in parallel to detect
 * when it ends — no mixed-content HTTP requests needed.
 *
 * ── One-time OBS setup ────────────────────────────────────────────────────────
 *  1. Sources → + → Browser → name it exactly: Quiz Browser
 *     URL: https://openschools.space  (updated automatically)
 *     Width: 480   Height: 920
 *     ✅ Control audio via OBS
 *  2. Settings → Video → Base & Output Resolution: 1080×1920
 *  3. Settings → Output → Recording → Format: MP4
 *  4. Tools → WebSocket Server Settings → Enable, password: openschools
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Usage:
 *   node scripts/record-quiz.mjs <showId>
 */

import { chromium } from "playwright";
import OBSWebSocket from "obs-websocket-js";

const SHOW_ID      = process.argv[2] ?? "1";
const QUIZ_URL     = `https://openschools.space/quiz/${SHOW_ID}/autoplay?autostart=1`;
const OBS_HOST     = "ws://127.0.0.1:4455";
const OBS_PASSWORD = process.env.OBS_PASSWORD ?? "openschools";
const SOURCE_NAME  = "Quiz Browser";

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

  // 2. Immediately reset to neutral so any leftover quiz session stops
  await obs.call("SetInputSettings", {
    inputName: SOURCE_NAME,
    inputSettings: { url: "about:blank" },
  });
  await new Promise((r) => setTimeout(r, 500));

  // 3. Point the Browser Source at the correct quiz URL (480×920)
  await obs.call("SetInputSettings", {
    inputName: SOURCE_NAME,
    inputSettings: { url: QUIZ_URL, width: 480, height: 920 },
  });
  console.log(`🌐  Browser Source → ${QUIZ_URL}`);

  // 3. Scale source to fill the 1080×1920 canvas via OBS transform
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

  // 4. Give the browser source time to load before recording starts
  await new Promise((r) => setTimeout(r, 2000));

  // 5. Start OBS recording
  await obs.call("StartRecord");
  console.log("🎬  OBS recording started\n");

  // 6. Open quiz in headless Playwright — just for end detection.
  //    OBS Browser Source can't signal localhost from an HTTPS page (mixed
  //    content), so Playwright watches document.title for "QUIZ-DONE" instead.
  console.log("⏳  Quiz running…\n");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page    = await context.newPage();
  await page.goto(QUIZ_URL);

  await page.waitForFunction(
    () => document.title === "QUIZ-DONE",
    { timeout: 300_000 }
  );
  console.log("✋  End detected — stopping OBS…");

  await browser.close();

  // Brief pause so the last frame isn't cut off
  await new Promise((r) => setTimeout(r, 1000));

  // 7. Stop OBS recording — returns the saved file path
  const { outputPath } = await obs.call("StopRecord");

  // 8. Reset Browser Source to neutral URL so OBS doesn't auto-play
  //    the quiz the next time it opens
  await obs.call("SetInputSettings", {
    inputName: SOURCE_NAME,
    inputSettings: { url: "https://openschools.space" },
  });

  await obs.disconnect();

  console.log(`\n🎬  Saved: ${outputPath}`);
  console.log(`SAVED_TO:${outputPath}\n`);
}

main().catch((err) => {
  console.error("\n❌ ", err.message);
  process.exit(1);
});
