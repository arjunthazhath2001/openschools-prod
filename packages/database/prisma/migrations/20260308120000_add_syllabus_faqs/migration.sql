CREATE TABLE "syllabus_faqs" (
    "id"          SERIAL PRIMARY KEY,
    "syllabus_id" INTEGER NOT NULL,
    "question"    TEXT NOT NULL,
    "answer"      TEXT NOT NULL,
    "sort_order"  INTEGER NOT NULL DEFAULT 0,
    "is_active"   BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "syllabus_faqs_syllabus_id_fkey"
        FOREIGN KEY ("syllabus_id") REFERENCES "syllabi"("id")
        ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "syllabus_faqs_syllabus_id_idx" ON "syllabus_faqs"("syllabus_id");
