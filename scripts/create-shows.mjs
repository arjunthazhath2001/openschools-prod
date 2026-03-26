/**
 * create-shows.mjs
 * Creates N new empty shows.
 * Usage:  node scripts/create-shows.mjs
 * Optional env:  COUNT=100  API_URL=https://api.openschools.space
 */

const API        = process.env.API_URL ?? "https://api.openschools.space";
const TARGET_TOTAL = Number(process.env.TARGET_TOTAL ?? 100);

const log = (msg) => console.log(`[${new Date().toISOString()}] ${msg}`);

async function main() {
  const existing = await fetch(`${API}/quiz/shows`).then(r => r.json());
  const currentCount = existing.length;
  const toCreate = TARGET_TOTAL - currentCount;

  log(`Current shows: ${currentCount}  |  Target: ${TARGET_TOTAL}  |  Need to create: ${toCreate}`);

  if (toCreate <= 0) {
    log(`Already at or above ${TARGET_TOTAL} shows — nothing to create.`);
    return;
  }

  let created = 0;
  for (let i = 1; i <= toCreate; i++) {
    const res = await fetch(`${API}/quiz/shows`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: `Show ${currentCount + i}` }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      log(`  ❌ Failed at show ${i}: ${err.error ?? res.statusText}`);
      break;
    }
    const show = await res.json();
    created++;
    log(`  Created show ${i}/${toCreate} (ID: ${show.id})`);
  }
  log(`✅ Done. Created ${created} shows. Total is now ${currentCount + created}.`);
}

main().catch((e) => { console.error("Fatal:", e.message); process.exit(1); });
