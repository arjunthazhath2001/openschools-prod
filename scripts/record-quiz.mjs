/**
 * record-quiz.mjs — Records a quiz reel via OBS Studio Browser Source.
 *
 * ── One-time OBS setup ────────────────────────────────────────────────────────
 *  1. Sources → + → Browser → name it exactly: Quiz Browser
 *     URL: https://openschools.space  (script updates this automatically)
 *     Width: 480   Height: 920
 *     ✅ Control audio via OBS
 *  2. Settings → Video → Base & Output Resolution: 1080×1920
 *  3. Settings → Output → Recording → Format: MP4
 *  4. Tools → WebSocket Server Settings → Enable, password: openschools
 * ─────────────────────────────────────────────────────────────────────────────
 * Usage:  node scripts/record-quiz.mjs <showId>
 */

import { chromium } from "playwright";
import OBSWebSocket from "obs-websocket-js";

const SHOW_ID       = process.argv[2] ?? "1";
const QUIZ_URL      = `https://openschools.space/quiz/${SHOW_ID}/autoplay?autostart=1`;
const NEUTRAL_URL   = "https://openschools.space";
const OBS_HOST      = "ws://127.0.0.1:4455";
const OBS_PASSWORD  = process.env.OBS_PASSWORD ?? "openschools";
const SOURCE_NAME   = "Quiz Browser";
const MAX_WAIT_MS   = 10 * 60 * 1000; // 10 min hard cap

const log = (msg) => console.log(`[${new Date().toISOString()}] ${msg}`);

// ── Shared cleanup state ──────────────────────────────────────────────────────
let obsGlobal          = null;
let mutedInputsGlobal  = [];
let cleanupDone        = false;

async function cleanup(reason) {
  if (cleanupDone) return;
  cleanupDone = true;
  log(`🛑  Cleanup triggered: ${reason}`);
  if (!obsGlobal) { log("   (no OBS connection to clean up)"); return; }
  try {
    // Stop recording (ignore if already stopped)
    await obsGlobal.call("StopRecord").catch((e) => log(`   StopRecord skipped: ${e.message}`));
    log("   OBS recording stopped.");

    // Restore muted inputs
    for (const name of mutedInputsGlobal) {
      await obsGlobal.call("SetInputMute", { inputName: name, inputMuted: false }).catch(() => {});
    }
    if (mutedInputsGlobal.length) log(`   Unmuted: ${mutedInputsGlobal.join(", ")}`);

    // Reset browser source to neutral so OBS doesn't auto-play quiz on next open
    await obsGlobal.call("SetInputSettings", {
      inputName: SOURCE_NAME,
      inputSettings: { url: NEUTRAL_URL },
    }).catch((e) => log(`   URL reset skipped: ${e.message}`));
    log(`   Browser Source URL reset to ${NEUTRAL_URL}`);

    await obsGlobal.disconnect().catch(() => {});
    log("   OBS disconnected.");
  } catch (e) {
    log(`   Cleanup error: ${e.message}`);
  }
  obsGlobal = null;
}

// Register signal handlers so cleanup ALWAYS runs on Ctrl+C, crash, or kill
process.on("SIGINT",  async () => { await cleanup("SIGINT");  process.exit(0); });
process.on("SIGTERM", async () => { await cleanup("SIGTERM"); process.exit(0); });
process.on("uncaughtException", async (e) => {
  log(`💥  Uncaught: ${e.message}`);
  await cleanup("uncaughtException");
  process.exit(1);
});

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  log(`▶  Starting recording for show ${SHOW_ID}`);
  log(`   Quiz URL : ${QUIZ_URL}`);
  log(`   OBS host : ${OBS_HOST}`);

  // 1. Connect to OBS
  log("🔌  Connecting to OBS WebSocket…");
  const obs = new OBSWebSocket();
  obsGlobal = obs;
  try {
    await obs.connect(OBS_HOST, OBS_PASSWORD);
  } catch (e) {
    log(`❌  OBS connection failed: ${e.message}`);
    log("    • Is OBS Studio open?");
    log("    • Tools → WebSocket Server Settings → Enable");
    log(`    • Password must be: ${OBS_PASSWORD}`);
    process.exit(1);
  }
  log("✅  Connected to OBS");

  // Log current OBS version for diagnostics
  const { obsVersion, obsWebSocketVersion } = await obs.call("GetVersion").catch(() => ({}));
  log(`   OBS ${obsVersion}  ws-plugin ${obsWebSocketVersion}`);

  // 2. Kill any leftover quiz session immediately
  log("🔄  Resetting Browser Source to blank…");
  await obs.call("SetInputSettings", {
    inputName: SOURCE_NAME,
    inputSettings: { url: "about:blank" },
  });
  await new Promise((r) => setTimeout(r, 600));
  log("   Done.");

  // 3. Set the quiz URL (480×920 — OBS will scale it to 1080×1920)
  log(`🌐  Setting Browser Source → ${QUIZ_URL}`);
  await obs.call("SetInputSettings", {
    inputName: SOURCE_NAME,
    inputSettings: { url: QUIZ_URL, width: 480, height: 920 },
  });

  // 4. Scale source to fill 1080×1920 canvas
  log("📐  Applying scale transform 480×920 → 1080×1920…");
  const { currentProgramSceneName } = await obs.call("GetCurrentProgramScene");
  log(`   Active scene: "${currentProgramSceneName}"`);
  const { sceneItems } = await obs.call("GetSceneItemList", { sceneName: currentProgramSceneName });
  log(`   Scene items: ${sceneItems.map((i) => i.sourceName).join(", ")}`);
  const item = sceneItems.find((i) => i.sourceName === SOURCE_NAME);
  if (!item) {
    log(`❌  Source "${SOURCE_NAME}" not found! Available: ${sceneItems.map((i) => i.sourceName).join(", ")}`);
    await cleanup("source not found");
    process.exit(1);
  }
  await obs.call("SetSceneItemTransform", {
    sceneName: currentProgramSceneName,
    sceneItemId: item.sceneItemId,
    sceneItemTransform: {
      positionX: 0, positionY: 0,
      boundsType: "OBS_BOUNDS_STRETCH",
      boundsAlignment: 0,
      boundsWidth: 1080, boundsHeight: 1920,
    },
  });
  log("   Transform applied.");

  // 5. Mute mic / desktop audio so room noise never enters the recording
  log("🔇  Auditing audio inputs…");
  const { inputs } = await obs.call("GetInputList").catch(() => ({ inputs: [] }));
  log(`   All inputs: ${inputs.map((i) => `${i.inputName}(${i.inputKind})`).join(", ")}`);
  const toMute = inputs.filter((inp) =>
    /mic|aux|desktop|wasapi|dshow|directsound|capture/i.test(inp.inputKind ?? "") &&
    inp.inputName !== SOURCE_NAME
  );
  mutedInputsGlobal = [];
  for (const inp of toMute) {
    const { inputMuted } = await obs.call("GetInputMute", { inputName: inp.inputName }).catch(() => ({ inputMuted: false }));
    if (!inputMuted) {
      await obs.call("SetInputMute", { inputName: inp.inputName, inputMuted: true }).catch(() => {});
      mutedInputsGlobal.push(inp.inputName);
      log(`   🔇 Muted "${inp.inputName}" (${inp.inputKind})`);
    } else {
      log(`   ✓ Already muted: "${inp.inputName}"`);
    }
  }
  if (toMute.length === 0) log("   No inputs to mute.");

  // 6. Launch Playwright at the SAME TIME as the browser source loads.
  //    Both browsers start the quiz in sync → they finish at the same time →
  //    no blue-screen gap between OBS ending and Playwright detecting done.
  // 6. Launch Playwright at the SAME TIME as the browser source loads.
  //    Wait for QUIZ-READY (data loaded, quiz starting) before recording —
  //    this eliminates the blank loading screen from the recorded video.
  log(`🤖  Launching headless Playwright browser…`);
  const browser = await chromium.launch({ headless: true });
  const page    = await (await browser.newContext()).newPage();

  page.on("console", (msg) => log(`   [browser] ${msg.type()}: ${msg.text()}`));
  page.on("pageerror", (err) => log(`   [browser] PAGE ERROR: ${err.message}`));

  log(`   Navigating to ${QUIZ_URL}`);
  await page.goto(QUIZ_URL, { waitUntil: "domcontentloaded" });

  // Wait until the quiz data has loaded and the quiz is about to start
  log("⏳  Waiting for QUIZ-READY (data loaded, first question ready)…");
  const readyStart = Date.now();
  while (true) {
    const title = await page.title().catch(() => "");
    if (title === "QUIZ-READY" || title === "QUIZ-DONE") break;
    if (Date.now() - readyStart > 30_000) {
      log("⚠️  QUIZ-READY not detected after 30s — starting anyway.");
      break;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  log(`   QUIZ-READY detected (${Math.round((Date.now() - readyStart) / 100) / 10}s)`);

  log("🎬  Starting OBS recording…");
  await obs.call("StartRecord");
  log("✅  OBS recording started");

  // Wait 400ms for OBS to stabilise, then tell the page to show UI + start audio
  await new Promise((r) => setTimeout(r, 400));
  const API_URL = process.env.API_URL ?? "https://api.openschools.space";
  await fetch(`${API_URL}/quiz/shows/${SHOW_ID}/recording-go`, { method: "POST" })
    .then(() => log("✅  Recording-go signal sent — quiz starting now"))
    .catch((e) => log(`⚠️  Could not send recording-go: ${e.message}`));
  log("   Polling for QUIZ-DONE title…");

  let pollCount = 0;
  const start   = Date.now();
  while (true) {
    const title   = await page.title().catch(() => "");
    const elapsed = Math.round((Date.now() - start) / 1000);
    pollCount++;
    if (pollCount % 60 === 0) log(`   Still waiting… ${elapsed}s elapsed, title="${title}"`);
    if (title === "QUIZ-DONE") { log(`   ✅ QUIZ-DONE detected at ${elapsed}s`); break; }
    if (Date.now() - start > MAX_WAIT_MS) {
      log(`⚠️  10 min cap reached (${elapsed}s) — stopping anyway.`);
      break;
    }
    await new Promise((r) => setTimeout(r, 50));
  }

  await browser.close();
  log("   Playwright browser closed.");

  log("⏹  Stopping OBS recording…");
  const { outputPath } = await obs.call("StopRecord");
  log(`✅  OBS recording stopped. File: ${outputPath}`);

  // 9. Restore muted inputs + reset browser source URL
  for (const name of mutedInputsGlobal) {
    await obs.call("SetInputMute", { inputName: name, inputMuted: false }).catch(() => {});
    log(`   🔊 Unmuted "${name}"`);
  }
  await obs.call("SetInputSettings", {
    inputName: SOURCE_NAME,
    inputSettings: { url: NEUTRAL_URL },
  });
  log(`   Browser Source URL reset to ${NEUTRAL_URL}`);

  await obs.disconnect();
  obsGlobal = null;
  cleanupDone = true;

  console.log(`\n🎬  Saved: ${outputPath}`);
  console.log(`SAVED_TO:${outputPath}\n`);
}

main().catch(async (err) => {
  log(`❌  Fatal error: ${err.message}`);
  log(err.stack ?? "");
  await cleanup("fatal error");
  process.exit(1);
});
