-- AlterTable
ALTER TABLE "syllabi" ADD COLUMN "medium_id" INTEGER;

-- AddForeignKey
ALTER TABLE "syllabi" ADD CONSTRAINT "syllabi_medium_id_fkey" FOREIGN KEY ("medium_id") REFERENCES "languages"("id") ON DELETE SET NULL ON UPDATE CASCADE;
