import { Router } from "express";
import multer from "multer";
import { documentsController } from "./documents.controller.js";

const router = Router();

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx
  "image/jpeg",
  "image/jpg",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB (Supermemory limit)
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, DOCX, and JPG files are allowed"));
    }
  },
});

// GET  /documents?slug=<slug>      — list Supermemory docs for a container
router.get("/", documentsController.listDocuments);

// GET  /documents/log?slug=<slug>  — persisted upload records from DB
router.get("/log", documentsController.getUploadLog);

// DELETE /documents/:id            — delete a document from Supermemory
router.delete("/:id", documentsController.deleteDocument);

// POST /documents/upload           — multipart/form-data: { file, slug }
router.post("/upload", upload.single("file"), documentsController.uploadDocument);

export default router;
