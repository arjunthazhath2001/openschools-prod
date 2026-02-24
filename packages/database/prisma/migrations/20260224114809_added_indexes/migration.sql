-- CreateIndex
CREATE INDEX "chapters_unit_id_idx" ON "chapters"("unit_id");

-- CreateIndex
CREATE INDEX "contest_submissions_contest_id_user_id_idx" ON "contest_submissions"("contest_id", "user_id");

-- CreateIndex
CREATE INDEX "generation_batches_syllabus_id_idx" ON "generation_batches"("syllabus_id");

-- CreateIndex
CREATE INDEX "generation_batches_chapter_id_idx" ON "generation_batches"("chapter_id");

-- CreateIndex
CREATE INDEX "leaderboard_snapshots_contest_id_rank_idx" ON "leaderboard_snapshots"("contest_id", "rank");

-- CreateIndex
CREATE INDEX "questions_syllabus_id_idx" ON "questions"("syllabus_id");

-- CreateIndex
CREATE INDEX "questions_generation_batch_id_idx" ON "questions"("generation_batch_id");

-- CreateIndex
CREATE INDEX "questions_chapter_id_idx" ON "questions"("chapter_id");

-- CreateIndex
CREATE INDEX "questions_subtopic_id_idx" ON "questions"("subtopic_id");

-- CreateIndex
CREATE INDEX "questions_is_approved_is_active_idx" ON "questions"("is_approved", "is_active");

-- CreateIndex
CREATE INDEX "subtopics_chapter_id_idx" ON "subtopics"("chapter_id");

-- CreateIndex
CREATE INDEX "syllabus_config_syllabus_id_idx" ON "syllabus_config"("syllabus_id");

-- CreateIndex
CREATE INDEX "syllabus_prompts_syllabus_id_is_active_idx" ON "syllabus_prompts"("syllabus_id", "is_active");

-- CreateIndex
CREATE INDEX "units_syllabus_id_idx" ON "units"("syllabus_id");
