import { prisma } from "@repo/database";

const SUPERMEMORY_BASE = "https://api.supermemory.ai/v3";

// Resolve the Supermemory API key for a given container slug.
// Uses the per-syllabus key if set, falls back to the global env var.
async function getApiKey(containerSlug: string): Promise<string> {
  const syllabus = await prisma.syllabus.findFirst({
    where: { container_slug: containerSlug },
    select: { supermemory_api_key: true },
  });
  const key = syllabus?.supermemory_api_key ?? process.env.SUPERMEMORY_API_KEY;
  if (!key) throw new Error("SUPERMEMORY_API_KEY is not configured");
  return key;
}

export const documentsService = {
  // Persist an upload record to the DB
  saveUpload: (supermemory_id: string, filename: string, file_type: string, container_slug: string) =>
    prisma.documentUpload.create({ data: { supermemory_id, filename, file_type, container_slug } }),

  // Retrieve all upload records for a container
  getUploads: (container_slug: string) =>
    prisma.documentUpload.findMany({
      where:   { container_slug },
      orderBy: { uploaded_at: "desc" },
    }),

  // Delete a document from Supermemory → DELETE /v3/documents/:id
  async deleteDocument(id: string): Promise<void> {
    // Look up the container slug from the upload log to resolve the correct key
    const upload = await prisma.documentUpload.findFirst({
      where: { supermemory_id: id },
      select: { container_slug: true },
    });
    const apiKey = upload?.container_slug
      ? await getApiKey(upload.container_slug)
      : (process.env.SUPERMEMORY_API_KEY ?? (() => { throw new Error("SUPERMEMORY_API_KEY is not configured"); })());

    const res = await fetch(`${SUPERMEMORY_BASE}/documents/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { "Authorization": `Bearer ${apiKey}` },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as any).error ?? `Supermemory API error: ${res.status}`);
    }
  },

  // List documents in a container → POST /v3/documents/list
  async listDocuments(containerTag: string, page = 1): Promise<{
    memories: Array<{ id: string; title: string; status: string; type: string; createdAt: string; containerTags: string[] }>;
    pagination: { currentPage: number; totalPages: number; totalItems: number; limit: number };
  }> {
    const apiKey = await getApiKey(containerTag);

    const res = await fetch(`${SUPERMEMORY_BASE}/documents/list`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ containerTags: [containerTag], limit: 100, page }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as any).error ?? `Supermemory API error: ${res.status}`);
    }

    return res.json();
  },

  // Binary file (PDF / DOCX / JPG) → POST /v3/documents/file  (multipart)
  async addFile(
    buffer:       Buffer,
    filename:     string,
    mimeType:     string,
    containerTag: string,
  ): Promise<{ id: string; status: string }> {
    const apiKey = await getApiKey(containerTag);

    const form = new FormData();
    form.append("file", new Blob([buffer as BlobPart], { type: mimeType }), filename);
    form.append("containerTags", containerTag);

    const res = await fetch(`${SUPERMEMORY_BASE}/documents/file`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}` },
      body: form,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as any).error ?? `Supermemory API error: ${res.status}`);
    }

    return res.json() as Promise<{ id: string; status: string }>;
  },
};
