-- AlterTable
ALTER TABLE "questions" ADD COLUMN     "answer_image_url" TEXT,
ADD COLUMN     "question_image_url" TEXT,
ADD COLUMN     "question_type_id" INTEGER;

-- CreateTable
CREATE TABLE "question_types" (
    "id" SERIAL NOT NULL,
    "syllabus_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "question_types_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "question_types" ADD CONSTRAINT "question_types_syllabus_id_fkey" FOREIGN KEY ("syllabus_id") REFERENCES "syllabi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "generation_batches" ADD CONSTRAINT "generation_batches_question_type_id_fkey" FOREIGN KEY ("question_type_id") REFERENCES "question_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_question_type_id_fkey" FOREIGN KEY ("question_type_id") REFERENCES "question_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;
