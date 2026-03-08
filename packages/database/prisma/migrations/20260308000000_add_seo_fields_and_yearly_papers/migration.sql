-- Add NCERT book URL and hero image URL to syllabi
ALTER TABLE "syllabi" ADD COLUMN "ncert_book_url" TEXT;
ALTER TABLE "syllabi" ADD COLUMN "hero_image_url" TEXT;

-- Create syllabus_yearly_papers table for previous year question papers
CREATE TABLE "syllabus_yearly_papers" (
    "id"                 SERIAL PRIMARY KEY,
    "syllabus_id"        INTEGER NOT NULL,
    "year"               INTEGER NOT NULL,
    "label"              TEXT NOT NULL,
    "question_paper_url" TEXT,
    "answer_key_url"     TEXT,
    "sort_order"         INTEGER NOT NULL DEFAULT 0,
    "is_active"          BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "syllabus_yearly_papers_syllabus_id_fkey"
        FOREIGN KEY ("syllabus_id") REFERENCES "syllabi"("id")
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "syllabus_yearly_papers_syllabus_id_idx" ON "syllabus_yearly_papers"("syllabus_id");
