-- AlterTable: add spirit animal columns to users (nullable, assigned on first sync)
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "spirit_animal"    TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "spirit_adjective" TEXT;
