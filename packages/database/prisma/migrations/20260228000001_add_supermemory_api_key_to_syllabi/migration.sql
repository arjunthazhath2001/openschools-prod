-- Add per-syllabus Supermemory API key (nullable — falls back to env var if null)
ALTER TABLE "syllabi" ADD COLUMN "supermemory_api_key" TEXT;

-- ─── After running this migration on the VPS, assign keys with: ───────────────
--
-- Run these in the Neon SQL Editor after deploying (keys are in your password manager / env file):
--
-- UPDATE syllabi SET supermemory_api_key = '<economics-key>'
--   WHERE container_slug = 'school-cbse-india-class12-economics';
--
-- UPDATE syllabi SET supermemory_api_key = '<business-studies-key>'
--   WHERE container_slug = 'school-cbse-india-class12-businessStudies';
--
-- UPDATE syllabi SET supermemory_api_key = '<accountancy-key>'
--   WHERE container_slug = 'school-cbse-india-class12-accountancy';
--
-- Verify:
-- SELECT id, container_slug, supermemory_api_key FROM syllabi WHERE supermemory_api_key IS NOT NULL;
-- ─────────────────────────────────────────────────────────────────────────────
