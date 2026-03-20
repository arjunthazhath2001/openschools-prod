/**
 * backfill-images.mjs
 *
 * For every question that has no image_url, fetches a relevant image from Pexels
 * using the show's niche as the search term.
 *
 * Usage:  PEXELS_API_KEY=xxx node scripts/backfill-images.mjs
 */

const PEXELS_KEY = process.env.PEXELS_API_KEY;
if (!PEXELS_KEY) { console.error("Set PEXELS_API_KEY env var"); process.exit(1); }

const API = process.env.API_URL ?? "https://api.openschools.space";
const DELAY = 300; // ms between Pexels requests

const log = (msg) => console.log(`[${new Date().toISOString()}] ${msg}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function pexels(query, page) {
  const res = await fetch(
    `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=1&page=${page}`,
    { headers: { Authorization: PEXELS_KEY } }
  );
  if (!res.ok) { log(`Pexels error ${res.status} for "${query}"`); return null; }
  const data = await res.json();
  return data.photos[0]?.src?.large ?? null;
}

async function main() {
  log("Fetching all shows…");
  const shows = await fetch(`${API}/quiz/shows`).then((r) => r.json());

  let total = 0, updated = 0, skipped = 0;

  for (const show of shows) {
    if (!show.niche) { skipped++; continue; }

    // Fetch full show to get questions
    const full = await fetch(`${API}/quiz/shows/${show.id}`).then((r) => r.json());
    const missing = full.questions.filter((q) => !q.image_url);
    if (missing.length === 0) continue;

    log(`Show ${show.id} "${show.title}" (${show.niche}) — ${missing.length} questions need images`);

    for (let i = 0; i < missing.length; i++) {
      const q = missing[i];
      total++;
      const imageUrl = await pexels(show.niche, i + 1);
      if (!imageUrl) { log(`  Q${q.order_index + 1} — no image found`); continue; }

      await fetch(`${API}/quiz/shows/${show.id}/questions/${q.id}/image`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image_url: imageUrl }),
      }).then(async (r) => {
        if (r.ok) { updated++; log(`  Q${q.order_index + 1} ✓`); }
        else { log(`  Q${q.order_index + 1} failed: ${await r.text()}`); }
      });

      await sleep(DELAY);
    }
  }

  log(`\nDone — ${updated}/${total} images set, ${skipped} shows skipped (no niche)`);
}

main().catch((e) => { console.error(e); process.exit(1); });
