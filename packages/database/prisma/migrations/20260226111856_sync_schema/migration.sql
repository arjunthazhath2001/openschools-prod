/*
  Warnings:

  - A unique constraint covering the columns `[slug]` on the table `boards` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[slug]` on the table `grades` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[slug]` on the table `subjects` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[clerk_user_id]` on the table `users` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `slug` to the `boards` table without a default value. This is not possible if the table is not empty.
  - Added the required column `slug` to the `grades` table without a default value. This is not possible if the table is not empty.
  - Added the required column `slug` to the `subjects` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "question_comments" DROP CONSTRAINT "question_comments_user_id_fkey";

-- DropForeignKey
ALTER TABLE "question_reports" DROP CONSTRAINT "question_reports_reported_by_fkey";

-- AlterTable
ALTER TABLE "boards" ADD COLUMN     "slug" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "grades" ADD COLUMN     "slug" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "question_comments" ADD COLUMN     "guest_name" VARCHAR(100),
ADD COLUMN     "like_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "parent_id" INTEGER,
ALTER COLUMN "user_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "question_reports" ALTER COLUMN "reported_by" DROP NOT NULL;

-- AlterTable
ALTER TABLE "subjects" ADD COLUMN     "slug" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "clerk_user_id" TEXT,
ADD COLUMN     "onboarding_complete" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE UNIQUE INDEX "boards_slug_key" ON "boards"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "grades_slug_key" ON "grades"("slug");

-- CreateIndex
CREATE INDEX "question_comments_question_id_idx" ON "question_comments"("question_id");

-- CreateIndex
CREATE INDEX "question_comments_parent_id_idx" ON "question_comments"("parent_id");

-- CreateIndex
CREATE UNIQUE INDEX "subjects_slug_key" ON "subjects"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "users_clerk_user_id_key" ON "users"("clerk_user_id");

-- AddForeignKey
ALTER TABLE "question_comments" ADD CONSTRAINT "question_comments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_comments" ADD CONSTRAINT "question_comments_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "question_comments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_reports" ADD CONSTRAINT "question_reports_reported_by_fkey" FOREIGN KEY ("reported_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
