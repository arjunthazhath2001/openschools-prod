/**
 * fix-hooks.mjs
 *
 * Finds shows with generic hooks (don't mention the niche name)
 * and regenerates them with niche-specific text + new audio.
 *
 * Usage:  node scripts/fix-hooks.mjs
 */

import { createRequire } from "module";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const envVars = Object.fromEntries(
  readFileSync(resolve(__dirname, "../apps/api/.env"), "utf8")
    .split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
    .map(l => { const [k,...v] = l.split("="); return [k.trim(), v.join("=").trim().replace(/^"|"$/g,"")]; })
);

const req = createRequire(resolve(__dirname, "../packages/database/package.json"));
const pg  = req("pg");

const API           = process.env.API_URL ?? "https://api.openschools.space";
const ANTHROPIC_KEY = envVars.ANTHROPIC_API_KEY;
const DELAY         = 1200;

const log   = msg => console.log(`[${new Date().toISOString()}] ${msg}`);
const sleep = ms  => new Promise(r => setTimeout(r, ms));

// Words that don't count as "niche identifiers"
const STOP_WORDS = new Set([
  "and","the","of","in","a","an","for","to","with","on","at","by","&",
  "quiz","show","fans","true","real","all","five","get","know","ace","this",
  "only","lets","let","see","how","well","you","do","can","india","indian",
]);

function nicheKeywords(niche) {
  return niche.toLowerCase()
    .split(/[\s\-&\/]+/)
    .filter(w => w.length > 2 && !STOP_WORDS.has(w));
}

function isGenericHook(hook, niche) {
  if (!hook || !niche) return false;
  const hookLower = hook.toLowerCase();
  const keywords  = nicheKeywords(niche);
  // If none of the niche keywords appear in the hook, it's generic
  return keywords.length > 0 && !keywords.some(kw => hookLower.includes(kw));
}

async function generateHook(niche) {
  const resp = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": ANTHROPIC_KEY,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 60,
      messages: [{
        role: "user",
        content: `Write a SHORT punchy quiz hook (max 8 words) for a quiz about "${niche}".
RULES:
- MUST include the actual name from the topic (e.g. "Kohli", "Cadbury", "Cricket", "NASA")
- Exciting, challenge-style phrasing
- No quotes, no punctuation at end
- Examples: "Real Kohli fans ace this", "Only Cadbury lovers get all five", "True Cricket fans know this", "Can you ace this NASA quiz"
Output ONLY the hook text, nothing else.`,
      }],
    }),
  });
  if (!resp.ok) throw new Error(`Anthropic ${resp.status}: ${await resp.text()}`);
  const data = await resp.json();
  return data.content[0].text.trim().replace(/^["']|["']$/g, "");
}

async function patchHook(showId, hook) {
  const res = await fetch(`${API}/quiz/shows/${showId}/hook`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ hook }),
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(`PATCH hook → ${res.status}: ${e.error ?? res.statusText}`);
  }
  return res.json();
}

async function main() {
  const pool = new pg.Pool({ connectionString: envVars.DATABASE_URL, ssl: { rejectUnauthorized: false } });

  const { rows: shows } = await pool.query(
    "SELECT id, title, niche, hook FROM quiz_shows WHERE hook IS NOT NULL AND niche IS NOT NULL ORDER BY id ASC"
  );

  const generic = shows.filter(s => isGenericHook(s.hook, s.niche));
  log(`Total shows with hooks: ${shows.length}`);
  log(`Generic hooks found: ${generic.length}`);

  if (generic.length === 0) { log("Nothing to fix!"); await pool.end(); return; }

  for (let i = 0; i < generic.length; i++) {
    const s = generic[i];
    log(`\n  [${i+1}/${generic.length}] Show ${s.id} · niche: ${s.niche}`);
    log(`    Old hook: "${s.hook}"`);

    let newHook;
    try {
      newHook = await generateHook(s.niche);
    } catch (e) {
      log(`    ❌ AI failed: ${e.message}`);
      continue;
    }
    log(`    New hook: "${newHook}"`);

    try {
      await patchHook(s.id, newHook);
      log(`    ✅ Updated + audio generated`);
    } catch (e) {
      log(`    ❌ Patch failed: ${e.message}`);
    }

    if (i < generic.length - 1) await sleep(DELAY);
  }

  await pool.end();
  log("\n✅ All done!");
}

main().catch(e => { console.error("Fatal:", e.message); process.exit(1); });
