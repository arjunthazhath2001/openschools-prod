import type { Request, Response } from "express";
import { documentsService } from "./documents.service.js";

type MulterFile = {
  buffer:       Buffer;
  originalname: string;
  mimetype:     string;
};

// Derive a short file_type label from MIME type
function mimeToLabel(mime: string): string {
  if (mime === "application/pdf") return "PDF";
  if (mime.includes("wordprocessingml")) return "DOCX";
  if (mime.startsWith("image/")) return "JPG";
  return mime;
}

export const documentsController = {
  async listDocuments(req: Request, res: Response) {
    try {
      const slug = String(req.query?.slug ?? "").trim();
      const page = Number(req.query?.page ?? 1);
      if (!slug) { res.status(400).json({ message: "slug is required" }); return; }
      const data = await documentsService.listDocuments(slug, page);
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ message: err?.message ?? "Failed to list documents" });
    }
  },

  async deleteDocument(req: Request, res: Response) {
    try {
      const id = String(req.params?.id ?? "").trim();
      if (!id) { res.status(400).json({ message: "id is required" }); return; }
      await documentsService.deleteDocument(id);
      res.json({ message: "Deleted" });
    } catch (err: any) {
      res.status(500).json({ message: err?.message ?? "Delete failed" });
    }
  },

  async getUploadLog(req: Request, res: Response) {
    try {
      const slug = String(req.query?.slug ?? "").trim();
      if (!slug) { res.status(400).json({ message: "slug is required" }); return; }
      const data = await documentsService.getUploads(slug);
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ message: err?.message ?? "Failed to get upload log" });
    }
  },

  async uploadDocument(req: Request, res: Response) {
    try {
      const slug = String(req.body?.slug ?? "").trim();
      if (!slug) { res.status(400).json({ message: "slug is required" }); return; }

      const file = (req as any).file as MulterFile | undefined;
      if (!file) { res.status(400).json({ message: "A PDF, DOCX, or JPG file is required" }); return; }

      const result = await documentsService.addFile(file.buffer, file.originalname, file.mimetype, slug);

      // Persist the upload record (fire-and-forget, don't fail the upload if logging fails)
      documentsService.saveUpload(result.id, file.originalname, mimeToLabel(file.mimetype), slug).catch(() => {});

      res.json(result);
    } catch (err: any) {
      res.status(500).json({ message: err?.message ?? "Upload failed" });
    }
  },
};
