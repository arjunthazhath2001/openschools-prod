/**
 * bulk-fix.mjs
 *
 * Phase 1 (DB): For each show with 10 questions, move the extra 5 to an empty show.
 *               Copy hook + hook_audio_url + niche so the empty show becomes "Part 2".
 *               Reset order_index on moved questions to 0-4.
 *
 * Phase 2 (Audio): Generate audio for the 22 new "Part 2" shows that received
 *                  moved questions (order_index changed, so audio must be redone).
 *
 * Phase 3 (Generate + Audio): For remaining empty shows, generate 5 fresh questions,
 *                              activate them, then generate audio.
 *
 * ElevenLabs failure → STOPS immediately with clear instructions to resume.
 *
 * Resume after giving new API key:
 *   SKIP_AUDIO_SHOW_IDS=45,46 node scripts/bulk-fix.mjs
 *   (comma-separated IDs of shows whose audio is already done)
 *
 * Usage:  node scripts/bulk-fix.mjs
 */

import { createRequire } from "module";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load DATABASE_URL from apps/api/.env
const envPath = resolve(__dirname, "../apps/api/.env");
const envVars = Object.fromEntries(
  readFileSync(envPath, "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => {
      const [k, ...v] = l.split("=");
      return [k.trim(), v.join("=").trim().replace(/^"|"$/g, "")];
    })
);

const DATABASE_URL = envVars.DATABASE_URL;
if (!DATABASE_URL) throw new Error("DATABASE_URL not found in apps/api/.env");

// pg lives in packages/database — load it from there
const require = createRequire(resolve(__dirname, "../packages/database/package.json"));
const pg = require("pg");

const API   = process.env.API_URL ?? "https://api.openschools.space";
const COUNT = 5;
const DELAY = 2000;

// Shows whose audio is already done (pass as SKIP_AUDIO_SHOW_IDS=1,2,3)
const skipAudioIds = new Set(
  (process.env.SKIP_AUDIO_SHOW_IDS ?? "").split(",").filter(Boolean).map(Number)
);

import { NICHES } from "./niches.mjs";

const log   = (msg) => console.log(`[${new Date().toISOString()}] ${msg}`);
const sleep = (ms)  => new Promise((r) => setTimeout(r, ms));

// ── HTTP helper ───────────────────────────────────────────────────────────────
async function api(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`${method} ${path} → ${res.status}: ${err.error ?? res.statusText}`);
  }
  return res.json();
}

// ── Generate audio — STOPS THE SCRIPT if ElevenLabs fails ────────────────────
async function generateAudioOrStop(showId) {
  if (skipAudioIds.has(showId)) {
    log(`  ⏭  Show ${showId} audio already done (in SKIP_AUDIO_SHOW_IDS) — skipping`);
    return;
  }

  log("  Generating audio (ElevenLabs)…");
  let result;
  try {
    result = await api("POST", `/quiz/shows/${showId}/generate-audio`);
  } catch (e) {
    // Network / server error
    log(`\n🚨 STOPPED — Audio API call failed for show ${showId}: ${e.message}`);
    log("   Fix the issue, then resume with:");
    log(`   SKIP_AUDIO_SHOW_IDS=<already-done-ids> node scripts/bulk-fix.mjs`);
    process.exit(1);
  }

  // The API swallows ElevenLabs errors internally and returns the show with null audio_url.
  // Detect this by checking whether any question still has no audio.
  const questions = result.questions ?? [];
  const failed = questions.filter((q) => !q.audio_url);
  if (failed.length > 0) {
    log(`\n🚨 STOPPED — ElevenLabs failed for show ${showId}: ${failed.length} question(s) have no audio.`);
    log("   This usually means ElevenLabs credits are exhausted.");
    log("   1. Get a new ElevenLabs API key.");
    log("   2. Update ELEVENLABS_API_KEY in apps/api/.env");
    log("   3. Restart the API server so it picks up the new key.");
    log("   4. Resume this script (shows already done won't be re-run):");
    log(`      SKIP_AUDIO_SHOW_IDS=${showId} node scripts/bulk-fix.mjs`);
    log("      (add any other show IDs that already succeeded, comma-separated)");
    process.exit(1);
  }

  log(`  ✅ Audio generated for show ${showId}`);
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  // ── Phase 1: DB migration — move extra questions ──────────────────────────
  log("Connecting to database…");
  const pool = new pg.Pool({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } });

  const { rows: allShows } = await pool.query(`
    SELECT s.id, s.title, s.hook, s.hook_audio_url, s.niche,
           COUNT(q.id)::int AS question_count
    FROM   quiz_shows  s
    LEFT JOIN quiz_questions q ON q.show_id = s.id
    GROUP  BY s.id
    ORDER  BY s.id
  `);

  const showsWith10 = allShows.filter((s) => s.question_count === 10);
  const emptyShows  = allShows.filter((s) => s.question_count === 0);

  log(`Shows with 10 questions: ${showsWith10.length}`);
  log(`Shows with 0 questions:  ${emptyShows.length}`);

  // Pair each 10-question show with an empty show
  const emptyQueue = [...emptyShows]; // we'll shift() from this
  const part2Shows = []; // shows that received moved questions — need audio

  if (showsWith10.length > 0) {
    log(`\n── Phase 1: Moving extra 5 questions to empty shows ──`);

    for (const source of showsWith10) {
      if (emptyQueue.length === 0) {
        log(`⚠️  No more empty shows to receive questions from show ${source.id} — skipping`);
        continue;
      }

      // Get questions for this show, sorted by id (creation order)
      const { rows: qs } = await pool.query(
        `SELECT id FROM quiz_questions WHERE show_id = $1 ORDER BY id ASC`,
        [source.id]
      );

      const keep  = qs.slice(0, COUNT);          // first 5 — stay in source show
      const extra = qs.slice(COUNT);             // last 5 — move to target show

      const target = emptyQueue.shift();

      log(`\nShow ${source.id} "${source.title}" → Part 2 will be show ${target.id} "${target.title}"`);
      log(`  Moving question IDs: ${extra.map((q) => q.id).join(", ")}`);

      // Move questions and reset order_index
      for (let i = 0; i < extra.length; i++) {
        await pool.query(
          `UPDATE quiz_questions SET show_id = $1, order_index = $2 WHERE id = $3`,
          [target.id, i, extra[i].id]
        );
      }

      // Fix order_index on the kept questions too (ensure they are 0-4)
      for (let i = 0; i < keep.length; i++) {
        await pool.query(
          `UPDATE quiz_questions SET order_index = $1 WHERE id = $2`,
          [i, keep[i].id]
        );
      }

      // Copy hook, hook_audio_url, niche to target show
      await pool.query(
        `UPDATE quiz_shows SET hook = $1, hook_audio_url = $2, niche = $3 WHERE id = $4`,
        [source.hook, source.hook_audio_url, source.niche, target.id]
      );

      log(`  ✅ Moved. Target show hook set to: "${source.hook ?? "(none)"}"`);
      part2Shows.push(target.id);
    }

    log(`\n── Phase 1 complete. ${part2Shows.length} Part 2 shows created. ──`);
  }

  await pool.end();

  // ── Phase 2: Generate audio for Part 2 shows ─────────────────────────────
  if (part2Shows.length > 0) {
    log(`\n── Phase 2: Generating audio for ${part2Shows.length} Part 2 shows ──`);
    for (let i = 0; i < part2Shows.length; i++) {
      const showId = part2Shows[i];
      log(`\n[${i + 1}/${part2Shows.length}] Show ${showId}`);
      await generateAudioOrStop(showId);
      if (i < part2Shows.length - 1) await sleep(DELAY);
    }
    log(`\n── Phase 2 complete. ──`);
  }

  // ── Phase 3: Generate questions for remaining empty shows ─────────────────
  // Re-fetch shows to get updated counts after Phase 1
  log(`\nFetching updated show list for Phase 3…`);
  const shows = await api("GET", "/quiz/shows");
  const stillEmpty = shows.filter((s) => (s._count?.questions ?? 0) === 0);

  if (stillEmpty.length === 0) {
    log("No empty shows remaining — nothing to generate.");
  } else {
    log(`\n── Phase 3: Generating questions for ${stillEmpty.length} remaining empty shows ──`);
    let nicheIndex = 0;

    for (let i = 0; i < stillEmpty.length; i++) {
      const show  = stillEmpty[i];
      const niche = NICHES[nicheIndex % NICHES.length];
      nicheIndex++;

      log(`\n[${i + 1}/${stillEmpty.length}] Show ${show.id} "${show.title}" → niche: ${niche}`);

      // 1. Generate questions
      log("  Generating questions…");
      let result;
      try {
        result = await api("POST", `/quiz/shows/${show.id}/questions/generate`, { count: COUNT, niche, is_image_based: true });
      } catch (e) {
        log(`  ❌ Question generation failed: ${e.message}`);
        log("  This may mean AI/Supermemory credits are exhausted. Stopping.");
        log(`  Resume by re-running — shows with questions already won't be touched.`);
        process.exit(1);
      }
      const questions = result.questions ?? [];
      log(`  ✅ ${questions.length} questions generated`);

      // 2. Activate all questions
      log("  Activating questions…");
      for (const q of questions) {
        try {
          await api("POST", `/quiz/shows/${show.id}/questions/${q.id}/activate`);
        } catch (e) {
          log(`  ⚠️  Activate Q${q.id} failed: ${e.message}`);
        }
      }
      log("  ✅ All questions activated");

      // 3. Generate audio — stops if ElevenLabs runs out
      await generateAudioOrStop(show.id);

      if (i < stillEmpty.length - 1) await sleep(DELAY);
    }
    log(`\n── Phase 3 complete. ──`);
  }

  log("\n✅ All done!");
}

main().catch((e) => { console.error("Fatal:", e.message); process.exit(1); });
