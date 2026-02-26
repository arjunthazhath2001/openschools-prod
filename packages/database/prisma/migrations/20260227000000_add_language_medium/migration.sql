-- CreateTable: languages
CREATE TABLE "languages" (
  "id"          SERIAL PRIMARY KEY,
  "name"        TEXT    NOT NULL,
  "native_name" TEXT    NOT NULL,
  "code"        TEXT    NOT NULL,
  "is_active"   BOOLEAN NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX "languages_code_key" ON "languages"("code");

-- AlterTable: student_profiles
ALTER TABLE "student_profiles" ADD COLUMN "medium_language_id" INTEGER;
ALTER TABLE "student_profiles"
  ADD CONSTRAINT "student_profiles_medium_language_id_fkey"
  FOREIGN KEY ("medium_language_id") REFERENCES "languages"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- AlterTable: teacher_school_assignments
ALTER TABLE "teacher_school_assignments" ADD COLUMN "medium_language_id" INTEGER;
ALTER TABLE "teacher_school_assignments"
  ADD CONSTRAINT "teacher_school_assignments_medium_language_id_fkey"
  FOREIGN KEY ("medium_language_id") REFERENCES "languages"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- Seed: India's 22 scheduled languages + English
INSERT INTO "languages" ("name", "native_name", "code") VALUES
  ('English',   'English',          'en'),
  ('Hindi',     'हिन्दी',            'hi'),
  ('Bengali',   'বাংলা',             'bn'),
  ('Telugu',    'తెలుగు',            'te'),
  ('Marathi',   'मराठी',             'mr'),
  ('Tamil',     'தமிழ்',             'ta'),
  ('Urdu',      'اردو',              'ur'),
  ('Gujarati',  'ગુજરાતી',           'gu'),
  ('Kannada',   'ಕನ್ನಡ',             'kn'),
  ('Odia',      'ଓଡ଼ିଆ',             'or'),
  ('Malayalam', 'മലയാളം',            'ml'),
  ('Punjabi',   'ਪੰਜਾਬੀ',            'pa'),
  ('Assamese',  'অসমীয়া',           'as'),
  ('Maithili',  'मैथिली',            'mai'),
  ('Sanskrit',  'संस्कृतम्',          'sa'),
  ('Konkani',   'कोंकणी',            'kok'),
  ('Sindhi',    'سنڌي',              'sd'),
  ('Nepali',    'नेपाली',             'ne'),
  ('Dogri',     'डोगरी',             'doi'),
  ('Kashmiri',  'کٲشُر',             'ks'),
  ('Manipuri',  'মৈতৈলোন্',          'mni'),
  ('Bodo',      'बड़ो',              'brx'),
  ('Santali',   'ᱥᱟᱱᱛᱟᱲᱤ',          'sat');
