import { Router } from "express";
import multer from "multer";
import { academicController } from "./academic.controller.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

// ─── Subjects ────────────────────────────────────────────────────────────────
router.get("/subjects/public",             academicController.getPublicSubjects);
router.post("/subjects/bulk-upload",       upload.single("file"), academicController.bulkUploadSubjects);
router.get("/subjects",                    academicController.getAdminSubjects);
router.post("/subjects",                   academicController.createSubject);
router.patch("/subjects/:id",              academicController.updateSubject);

// ─── Difficulty Levels ───────────────────────────────────────────────────────
router.get("/difficulty-levels",           academicController.getDifficultyLevels);
router.post("/difficulty-levels",          academicController.createDifficulty);
router.patch("/difficulty-levels/:id",     academicController.updateDifficulty);

// ─── Master Marks ────────────────────────────────────────────────────────────
router.get("/master-marks/public",         academicController.getPublicMarks);
router.get("/master-marks",                academicController.getAdminMarks);
router.post("/master-marks",               academicController.createMark);
router.patch("/master-marks/:id",          academicController.updateMark);

// ─── Grades (public) ─────────────────────────────────────────────────────────
router.get("/grades/public",               academicController.getPublicGrades);

// ─── Public school browsing (no auth) ────────────────────────────────────────
router.get("/school/boards",                                                     academicController.getSchoolBoards);
router.get("/school/boards/:boardSlug/grades",                                   academicController.getSchoolBoardGrades);
router.get("/school/boards/:boardSlug/grades/:gradeSlug/subjects",               academicController.getSchoolBoardGradeSubjects);
router.get("/school/boards/:boardSlug/grades/:gradeSlug/subjects/:subjectSlug",  academicController.getSchoolSubjectSyllabus);

// ─── Syllabi ─────────────────────────────────────────────────────────────────
router.post("/syllabi/bulk-upload",        upload.single("file"), academicController.bulkUploadSyllabi);
router.get("/syllabi",                     academicController.getSyllabi);
router.get("/syllabi/:id",                 academicController.getSyllabusById);
router.post("/syllabi",                    academicController.createSyllabus);
router.patch("/syllabi/:id",               academicController.updateSyllabus);
router.delete("/syllabi/:id",              academicController.deleteSyllabus);

// ─── Syllabus Allowed Marks ──────────────────────────────────────────────────
router.post("/syllabus-allowed-marks/bulk-upload", upload.single("file"), academicController.bulkUploadAllowedMarks);
router.get("/syllabus-allowed-marks",              academicController.getAllowedMarks);
router.post("/syllabus-allowed-marks",             academicController.createAllowedMark);
router.patch("/syllabus-allowed-marks/:id",        academicController.updateAllowedMark);

// ─── Units (also handles bulk content upload) ────────────────────────────────
router.post("/units/bulk-upload",          upload.single("file"), academicController.bulkUploadContent);
router.get("/units/content-counts",        academicController.getContentCounts);
router.get("/units",                       academicController.getUnits);
router.post("/units",                      academicController.createUnit);
router.patch("/units/:id",                 academicController.updateUnit);
router.delete("/units",                    academicController.deleteAllUnits);
router.delete("/units/:id",               academicController.deleteUnit);

// ─── Chapters ────────────────────────────────────────────────────────────────
router.get("/chapters",                    academicController.getChapters);
router.post("/chapters",                   academicController.createChapter);
router.patch("/chapters/:id",              academicController.updateChapter);

// ─── Subtopics ───────────────────────────────────────────────────────────────
router.get("/subtopics",                   academicController.getSubtopics);
router.post("/subtopics",                  academicController.createSubtopic);
router.patch("/subtopics/:id",             academicController.updateSubtopic);

// ─── Syllabus Prompts ────────────────────────────────────────────────────────
router.get("/syllabus-prompts",            academicController.getSyllabusPrompts);
router.post("/syllabus-prompts",           academicController.createSyllabusPrompt);
router.patch("/syllabus-prompts/:id",      academicController.updateSyllabusPrompt);

// ─── Syllabus Config ─────────────────────────────────────────────────────────
router.get("/syllabus-config",             academicController.getSyllabusConfig);
router.post("/syllabus-config",            academicController.createSyllabusConfig);
router.patch("/syllabus-config/:id",       academicController.updateSyllabusConfig);
router.delete("/syllabus-config/:id",      academicController.deleteSyllabusConfig);

// ─── SEO landing pages (public, no auth) ─────────────────────────────────────
router.get("/seo/syllabi",                 academicController.getSeoSyllabusList);
router.get("/seo/sub-pages/sitemap",       academicController.getAllSubPageSlugsForSitemap);
router.get("/seo/:slug",                   academicController.getSyllabusLandingBySlug);

// ─── Yearly papers ───────────────────────────────────────────────────────────
router.get("/syllabi/:id/yearly-papers",   academicController.getYearlyPapers);
router.post("/syllabi/:id/yearly-papers",  academicController.createYearlyPaper);
router.patch("/yearly-papers/:id",         academicController.updateYearlyPaper);
router.delete("/yearly-papers/:id",        academicController.deleteYearlyPaper);

// ─── FAQs ─────────────────────────────────────────────────────────────────────
router.get("/syllabi/:id/faqs",   academicController.getFaqs);
router.post("/syllabi/:id/faqs",  academicController.createFaq);
router.patch("/faqs/:id",         academicController.updateFaq);
router.delete("/faqs/:id",        academicController.deleteFaq);

// ─── Sub-pages (admin CRUD) ───────────────────────────────────────────────────
router.get("/syllabi/:id/sub-pages",     academicController.getSubPages);
router.post("/syllabi/:id/sub-pages",    academicController.createSubPage);
router.patch("/sub-pages/:id",           academicController.updateSubPage);
router.delete("/sub-pages/:id",          academicController.deleteSubPage);

// ─── Sub-page FAQs (admin CRUD) ───────────────────────────────────────────────
router.get("/sub-pages/:id/faqs",        academicController.getSubPageFaqs);
router.post("/sub-pages/:id/faqs",       academicController.createSubPageFaq);
router.patch("/sub-page-faqs/:id",       academicController.updateSubPageFaq);
router.delete("/sub-page-faqs/:id",      academicController.deleteSubPageFaq);

// ─── Sub-pages (public) ───────────────────────────────────────────────────────
router.get(
  "/school/boards/:boardSlug/grades/:gradeSlug/subjects/:subjectSlug/sub-pages",
  academicController.listSubPageSlugs,
);
router.get(
  "/school/boards/:boardSlug/grades/:gradeSlug/subjects/:subjectSlug/sub-pages/:pageSlug",
  academicController.getSubPagePublic,
);

// ─── Questions (admin CRUD) ───────────────────────────────────────────────────
router.get("/sub-pages/:id/questions",   academicController.getQuestions);
router.post("/sub-pages/:id/questions",  academicController.createQuestion);
router.patch("/questions/:id",           academicController.updateQuestion);
router.delete("/questions/:id",          academicController.deleteQuestion);

// ─── Questions (public) ───────────────────────────────────────────────────────
router.get(
  "/school/boards/:boardSlug/grades/:gradeSlug/subjects/:subjectSlug/sub-pages/:pageSlug/questions/:questionSlug",
  academicController.getQuestionPublic,
);
router.get("/seo/questions/sitemap", academicController.getAllQuestionSlugsForSitemap);

// ─── Books (admin CRUD) ───────────────────────────────────────────────────────
router.get("/syllabi/:id/books",   academicController.getBooks);
router.post("/syllabi/:id/books",  academicController.createBook);
router.patch("/books/:id",         academicController.updateBook);
router.delete("/books/:id",        academicController.deleteBook);

// ─── Book Chapters (admin CRUD) ───────────────────────────────────────────────
router.get("/books/:id/chapters",      academicController.getBookChapters);
router.post("/books/:id/chapters",     academicController.createBookChapter);
router.patch("/book-chapters/:id",     academicController.updateBookChapter);
router.delete("/book-chapters/:id",    academicController.deleteBookChapter);

// ─── Book Questions (admin CRUD) ──────────────────────────────────────────────
router.get("/book-chapters/:id/questions",  academicController.getBookQuestions);
router.post("/book-chapters/:id/questions", academicController.createBookQuestion);
router.patch("/book-questions/:id",         academicController.updateBookQuestion);
router.delete("/book-questions/:id",        academicController.deleteBookQuestion);

// ─── Books / Chapters / Questions (public) ────────────────────────────────────
router.get(
  "/school/boards/:boardSlug/grades/:gradeSlug/subjects/:subjectSlug/books",
  academicController.getBooksForSyllabus,
);
router.get(
  "/school/boards/:boardSlug/grades/:gradeSlug/subjects/:subjectSlug/books/:bookSlug",
  academicController.getBookBySlug,
);
router.get(
  "/school/boards/:boardSlug/grades/:gradeSlug/subjects/:subjectSlug/books/:bookSlug/chapters/:chapterSlug",
  academicController.getChapterBySlug,
);
router.get(
  "/school/boards/:boardSlug/grades/:gradeSlug/subjects/:subjectSlug/books/:bookSlug/chapters/:chapterSlug/questions/:questionSlug",
  academicController.getBookQuestionBySlug,
);

// ─── Sitemap ─────────────────────────────────────────────────────────────────
router.get("/seo/books/sitemap",    academicController.getAllBookSlugsForSitemap);
router.get("/seo/chapters/sitemap", academicController.getAllChapterSlugsForSitemap);
router.get("/seo/book-questions/sitemap", academicController.getAllBookQuestionSlugsForSitemap);

export default router;
