/**
 * fill-months.mjs
 *
 * Fills Month 1 and Month 2 to 90 shows each (3 videos/day × 30 days).
 * - Reads existing shows and their niches per month to avoid repeats.
 * - Picks unused niches from NICHES for new shows.
 * - Creates the shows, sets month_group in DB, generates 5 questions + audio.
 *
 * Usage:  node scripts/fill-months.mjs
 */

import { createRequire } from "module";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { NICHES } from "./niches.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const envVars = Object.fromEntries(
  readFileSync(resolve(__dirname, "../apps/api/.env"), "utf8")
    .split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
    .map(l => { const [k,...v] = l.split("="); return [k.trim(), v.join("=").trim().replace(/^"|"$/g,"")]; })
);

const req = createRequire(resolve(__dirname, "../packages/database/package.json"));
const pg  = req("pg");

const API          = process.env.API_URL ?? "https://api.openschools.space";
const SHOWS_PER_MONTH = 90;
const TARGET_MONTHS   = process.env.MONTHS ? process.env.MONTHS.split(",").map(Number) : [1, 2];
const COUNT        = 5;
const DELAY        = 1500;

const log   = msg => console.log(`[${new Date().toISOString()}] ${msg}`);
const sleep = ms  => new Promise(r => setTimeout(r, ms));

async function apiCall(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method, headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(`${method} ${path} → ${res.status}: ${e.error ?? res.statusText}`);
  }
  return res.json();
}

async function main() {
  const pool = new pg.Pool({ connectionString: envVars.DATABASE_URL, ssl: { rejectUnauthorized: false } });

  // Load all existing shows with their niche + month_group
  const { rows: existing } = await pool.query(
    "SELECT id, niche, month_group FROM quiz_shows ORDER BY id ASC"
  );

  // Build a set of used niches per month
  const usedPerMonth = {};
  for (const s of existing) {
    const m = s.month_group;
    (usedPerMonth[m] ??= new Set()).add(s.niche);
  }

  // Count shows per month
  const countPerMonth = {};
  for (const s of existing) countPerMonth[s.month_group] = (countPerMonth[s.month_group] ?? 0) + 1;

  log("Current month distribution:");
  for (const [m, c] of Object.entries(countPerMonth).sort((a,b)=>Number(a[0])-Number(b[0])))
    log(`  Month ${m}: ${c} shows`);

  // Build a pool of unused niches (not used in ANY month yet)
  const allUsedNiches = new Set(existing.map(s => s.niche).filter(Boolean));
  const unusedNiches  = NICHES.filter(n => !allUsedNiches.has(n));
  log(`\nTotal niches: ${NICHES.length}  |  Already used: ${allUsedNiches.size}  |  Available: ${unusedNiches.length}`);

  let nichePointer = 0;

  for (const month of TARGET_MONTHS) {
    const current = countPerMonth[month] ?? 0;
    const needed  = SHOWS_PER_MONTH - current;
    log(`\n── Month ${month}: ${current} shows, need ${needed} more ──`);
    if (needed <= 0) { log("  Already full — skipping."); continue; }

    for (let i = 0; i < needed; i++) {
      // Find next unused niche not already in this month
      let niche = null;
      while (nichePointer < unusedNiches.length) {
        const candidate = unusedNiches[nichePointer++];
        if (!(usedPerMonth[month]?.has(candidate))) { niche = candidate; break; }
      }
      if (!niche) { log("  ⚠️  Ran out of unique niches — stopping."); break; }
      (usedPerMonth[month] ??= new Set()).add(niche);

      log(`\n  [${i + 1}/${needed}] Month ${month} · niche: ${niche}`);

      // 1. Create show
      let show;
      try {
        show = await apiCall("POST", "/quiz/shows", { title: `Show ${niche}` });
      } catch (e) { log(`  ❌ Create failed: ${e.message}`); break; }

      // 2. Set month_group in DB
      await pool.query("UPDATE quiz_shows SET month_group = $1 WHERE id = $2", [month, show.id]);

      // 3. Generate questions
      let result;
      try {
        result = await apiCall("POST", `/quiz/shows/${show.id}/questions/generate`, {
          count: COUNT, niche, is_image_based: true,
        });
      } catch (e) { log(`  ❌ Generate failed: ${e.message} (check AI credits)`); break; }
      log(`  ✅ ${result.questions?.length ?? 0} questions generated`);

      // 4. Activate questions
      for (const q of result.questions ?? []) {
        await apiCall("POST", `/quiz/shows/${show.id}/questions/${q.id}/activate`).catch(() => {});
      }

      // 5. Generate audio
      log("  Generating audio…");
      const audioRes = await apiCall("POST", `/quiz/shows/${show.id}/generate-audio`);
      const missing  = (audioRes.questions ?? []).filter(q => !q.audio_url);
      if (missing.length > 0) {
        log(`  🚨 STOPPED — ElevenLabs failed on show ${show.id} (${missing.length} questions missing audio).`);
        log("     Update ELEVENLABS keys and re-run.");
        await pool.end(); process.exit(1);
      }
      log(`  ✅ Audio ready`);

      if (i < needed - 1) await sleep(DELAY);
    }
  }

  await pool.end();
  log("\n✅ All done!");
}

main().catch(e => { console.error("Fatal:", e.message); process.exit(1); });
