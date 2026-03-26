-- AlterTable
ALTER TABLE "syllabus_sub_pages" ADD COLUMN "parent_sub_page_id" INTEGER;

-- CreateIndex
CREATE INDEX "syllabus_sub_pages_parent_sub_page_id_idx" ON "syllabus_sub_pages"("parent_sub_page_id");

-- AddForeignKey
ALTER TABLE "syllabus_sub_pages" ADD CONSTRAINT "syllabus_sub_pages_parent_sub_page_id_fkey" FOREIGN KEY ("parent_sub_page_id") REFERENCES "syllabus_sub_pages"("id") ON DELETE SET NULL ON UPDATE CASCADE;
