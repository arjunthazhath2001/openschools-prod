-- CreateTable
CREATE TABLE "syllabus_config" (
    "id" SERIAL NOT NULL,
    "syllabus_id" INTEGER NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,

    CONSTRAINT "syllabus_config_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "syllabus_config" ADD CONSTRAINT "syllabus_config_syllabus_id_fkey" FOREIGN KEY ("syllabus_id") REFERENCES "syllabi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
