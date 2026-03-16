-- AlterTable: rename ncert_book_url (text) to ncert_books (json array)
ALTER TABLE "syllabi" ADD COLUMN "ncert_books" JSON;

-- Migrate existing single-URL rows into a one-element JSON array
UPDATE "syllabi"
SET "ncert_books" = json_build_array(
  json_build_object('title', 'NCERT Book', 'url', ncert_book_url)
)
WHERE ncert_book_url IS NOT NULL AND ncert_book_url <> '';

ALTER TABLE "syllabi" DROP COLUMN "ncert_book_url";
