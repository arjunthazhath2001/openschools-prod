/**
 * backfill-images.mjs
 *
 * For every question that has no image_url, fetches images using:
 *   1. Wikipedia (brands, celebs, historical topics) — free, no key
 *   2. Pexels fallback (generic topics like "Dog Lovers", "Coffee")
 *
 * Usage:  PEXELS_API_KEY=xxx node scripts/backfill-images.mjs
 */

const PEXELS_KEY = process.env.PEXELS_API_KEY ?? "";
const API = process.env.API_URL ?? "https://api.openschools.space";
const DELAY = 300;

const log = (msg) => console.log(`[${new Date().toISOString()}] ${msg}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchWikipediaImage(query) {
  try {
    const title = query.trim().replace(/ /g, "_");
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
      { headers: { "User-Agent": "OpenSchools-Quiz/1.0" } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data.thumbnail?.source ?? null;
  } catch {
    return null;
  }
}

async function fetchPexelsImages(query, count) {
  if (!PEXELS_KEY) return [];
  try {
    const res = await fetch(
      `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=${count}&page=1`,
      { headers: { Authorization: PEXELS_KEY } }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return data.photos.map((p) => p.src.large);
  } catch {
    return [];
  }
}

async function fetchImagesForNiche(niche, count) {
  const wikiImage = await fetchWikipediaImage(niche);
  if (wikiImage) {
    log(`  Wikipedia ✓ for "${niche}"`);
    return Array(count).fill(wikiImage);
  }
  const pexels = await fetchPexelsImages(niche, count);
  if (pexels.length > 0) log(`  Pexels ✓ for "${niche}" (${pexels.length} photos)`);
  else log(`  No images found for "${niche}"`);
  return pexels;
}

async function main() {
  log("Fetching all shows…");
  const shows = await fetch(`${API}/quiz/shows`).then((r) => r.json());

  let totalUpdated = 0, totalSkipped = 0;

  for (const show of shows) {
    if (!show.niche) { totalSkipped++; continue; }

    const full = await fetch(`${API}/quiz/shows/${show.id}`).then((r) => r.json());
    const missing = full.questions; // overwrite all — replace bad images too
    if (missing.length === 0) continue;

    log(`Show ${show.id} "${show.title}" (${show.niche}) — ${missing.length} questions need images`);

    const images = await fetchImagesForNiche(show.niche, missing.length);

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
