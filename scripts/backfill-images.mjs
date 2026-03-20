/**
 * backfill-images.mjs
 *
 * For every question that has no image_url, fetches relevant images from Pexels
 * using the show's niche — one API call per show (not per question).
 *
 * Usage:  PEXELS_API_KEY=xxx node scripts/backfill-images.mjs
 */

const PEXELS_KEY = process.env.PEXELS_API_KEY;
if (!PEXELS_KEY) { console.error("Set PEXELS_API_KEY env var"); process.exit(1); }

const API = process.env.API_URL ?? "https://api.openschools.space";
const DELAY = 500; // ms between shows (1 Pexels call per show)

const log = (msg) => console.log(`[${new Date().toISOString()}] ${msg}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function pexelsBatch(query, count) {
  const res = await fetch(
    `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=${count}&page=1`,
    { headers: { Authorization: PEXELS_KEY } }
  );
  if (!res.ok) { log(`Pexels error ${res.status} for "${query}"`); return []; }
  const data = await res.json();
  return data.photos.map((p) => p.src.large);
}

async function main() {
  log("Fetching all shows…");
  const shows = await fetch(`${API}/quiz/shows`).then((r) => r.json());

  let totalUpdated = 0, totalSkipped = 0;

  for (const show of shows) {
    if (!show.niche) { totalSkipped++; continue; }

    const full = await fetch(`${API}/quiz/shows/${show.id}`).then((r) => r.json());
    const missing = full.questions.filter((q) => !q.image_url);
    if (missing.length === 0) continue;

    log(`Show ${show.id} "${show.title}" (${show.niche}) — ${missing.length} questions need images`);

    const images = await pexelsBatch(show.niche, missing.length);
    if (images.length === 0) { log(`  No images returned, skipping`); await sleep(DELAY); continue; }

    for (let i = 0; i < missing.length; i++) {
      const imageUrl = images[i];
      if (!imageUrl) continue;
      const r = await fetch(`${API}/quiz/shows/${show.id}/questions/${missing[i].id}/image`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image_url: imageUrl }),
      });
      if (r.ok) { totalUpdated++; log(`  Q${missing[i].order_index + 1} ✓`); }
      else { log(`  Q${missing[i].order_index + 1} failed: ${await r.text()}`); }
    }

    await sleep(DELAY);
  }

  log(`\nDone — ${totalUpdated} images set, ${totalSkipped} shows skipped (no niche)`);
}

main().catch((e) => { console.error(e); process.exit(1); });
