// One-time migration: move all documents from old container tag to new one in Supermemory.
// No file re-uploads — only updates the containerTags metadata on each document.
// Usage: node scripts/rename-supermemory-container.mjs

const OLD_TAG = "school-cbse-india-12-accountancy";
const NEW_TAG  = "school-cbse-india-class12-accountancy";
const API_KEY  = "sm_b8GZN3ckXbB8PA5iHcPb9J_hyzgkNDCGdJrQVdjmKyFhGAmPewnHGnxXSTRpblxuamvIUzozsKCUrDrhbZqaxSp";
const BASE     = "https://api.supermemory.ai/v3";

const headers = {
  Authorization: `Bearer ${API_KEY}`,
  "Content-Type": "application/json",
};

async function listAllDocuments() {
  const ids = [];
  let page = 1;

  while (true) {
    const res = await fetch(`${BASE}/documents/list`, {
      method: "POST",
      headers,
      body: JSON.stringify({ containerTags: [OLD_TAG], limit: 100, page }),
    });
    const data = await res.json();
    const memories = data.memories ?? [];
    ids.push(...memories.map((m) => m.id));
    console.log(`  Page ${page}: ${memories.length} documents (total so far: ${ids.length})`);
    if (page >= data.pagination.totalPages || memories.length === 0) break;
    page++;
  }

  return ids;
}

async function updateContainerTag(id) {
  const res = await fetch(`${BASE}/documents/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ containerTags: [NEW_TAG] }),
  });
  return res.status;
}

async function run() {
  console.log(`Listing documents in "${OLD_TAG}"...`);
  const ids = await listAllDocuments();
  console.log(`\nFound ${ids.length} documents. Re-tagging to "${NEW_TAG}"...\n`);

  let ok = 0, failed = 0;
  for (const id of ids) {
    const status = await updateContainerTag(id);
    if (status >= 200 && status < 300) {
      ok++;
      process.stdout.write(`\r  Progress: ${ok + failed}/${ids.length} (${ok} ok, ${failed} failed)`);
    } else {
      failed++;
      console.log(`\n  ✗ Failed to update ${id} — HTTP ${status}`);
    }
  }

  console.log(`\n\nDone. ${ok} succeeded, ${failed} failed.`);
}

run().catch(console.error);
