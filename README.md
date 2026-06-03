# OpenSchools — Platform

> A plain-English guide to how this codebase is structured, what it does, and how to run it. Deployed on AWS EC2 — auto-deploys via GitHub Actions on every push to main. Rate-limit protection via Cloudflare Turnstile.

---

## What Is OpenSchools?

OpenSchools is an **online study platform** for school and competitive-exam students in India. Think of it like a Netflix-style question bank — students pick their board (CBSE, ICSE, IB), exam (JEE, NEET, UPSC…), subject, and chapter, then get curated practice questions with detailed answers. Teachers can generate custom exam papers. An AI (Claude) generates new questions automatically by reading uploaded PYQs & textbooks.

---

## Architecture Overview

### System Architecture

```mermaid
flowchart TD
    subgraph Client["Browser / Mobile"]
        direction TB
        U1[Student]
        U2[Teacher]
        U3[Admin]
    end

    subgraph Web["apps/web — Next.js 16 (port 3002)"]
        direction TB
        MKT["(marketing)/ — Public landing pages"]
        PUB["(public)/practice — Question practice feed"]
        DASH["dashboard/ — Student & teacher portal"]
        ADM["arjun-adm/ — Admin panel"]
    end

    subgraph API["apps/api — Express 5 (port 5000)"]
        direction TB
        AUTH["/auth — User sync & sessions"]
        ACQ["/academic — Syllabus, units, chapters"]
        QST["/questions — Question CRUD"]
        PRC["/practice — Feed, likes, comments"]
        SUB["/subscriptions — Plans & access control"]
        PAP["/papers — Exam paper generation"]
        GEN["/question-generator — AI generation"]
        DOC["/documents — Textbook upload"]
        BLG["/blog — Blog posts"]
        GEO["/geography — Countries → districts"]
        INS["/institutions — Schools & boards"]
        CTX["/contests — Competitions"]
        FLT["/filter-init — Cached filter data"]
    end

    subgraph Ext["External Services"]
        CLERK["Clerk — Auth"]
        RZP["Razorpay — Payments"]
        SMEM["Supermemory — Doc search"]
        AI["Claude (Anthropic) — AI"]
        REDIS["Redis — Cache"]
        PG["PostgreSQL (Neon) — DB"]
        PPT["Puppeteer — PDF generation"]
    end

    Client -->|HTTPS| Web
    Web -->|REST API calls| API
    Web -->|Auth session| CLERK
    API -->|Read/write| PG
    API -->|Cache| REDIS
    API -->|Verify tokens| CLERK
    API -->|Create orders| RZP
    API -->|Search docs| SMEM
    AI -->|Generate questions| API
    SMEM -->|Context chunks| API
    API -->|HTML→PDF| PPT
    Web -->|Razorpay checkout.js| RZP

    style Client fill:#1e293b,color:#94a3b8
    style Web fill:#0f172a,color:#60a5fa
    style API fill:#0f172a,color:#34d399
    style Ext fill:#0f172a,color:#f59e0b
```

### Request Flow — Practice Page

```mermaid
sequenceDiagram
    participant B as Browser
    participant W as Next.js (web)
    participant A as Express API
    participant R as Redis
    participant D as PostgreSQL
    participant C as Clerk

    B->>W: GET /practice
    W->>A: GET /filter-init
    A->>R: GET "filter:init"
    alt cache hit
        R-->>A: cached JSON
    else cache miss
        A->>D: query syllabi, boards, grades…
        D-->>A: data
        A->>R: SET "filter:init" (permanent)
        A-->>W: filter options
    end
    W-->>B: render page with filters

    B->>A: GET /questions?syllabus_id=X&unit_id=Y&chapter_id=Z…
    A->>R: GET "q:{filters JSON}"
    alt cache hit
        R-->>A: cached questions array
    else cache miss
        A->>D: findMany(Question) with where clause
        D-->>A: questions array
        A->>R: SET "q:{filters JSON}" (24 h TTL)
    end
    A-->>B: questions array

    Note over B: user opens answer tab
    B->>A: POST /practice/questions/:id/view
    A->>D: upsert QuestionView (user_id, question_id)
    A-->>B: ok
```

### Request Flow — Paper Generation (Teacher)

```mermaid
sequenceDiagram
    participant T as Teacher Browser
    participant A as Express API
    participant D as PostgreSQL
    participant R as Razorpay
    participant P as Puppeteer

    T->>A: GET /papers/questions?syllabus_id=X
    A->>D: findMany(Question) where mode=PAPER
    D-->>A: question list
    A-->>T: questions

    T->>A: POST /papers/teacher/order { user_id, question_ids, syllabus_id }
    A->>D: sum marks → compute price
    A->>D: INSERT Purchase (PENDING)
    A->>R: orders.create(amount)
    R-->>A: { order_id }
    A-->>T: { purchase_id, order_id, amount, key_id }

    T->>R: open Razorpay checkout
    R-->>T: { payment_id, signature }

    T->>A: POST /papers/teacher/generate { payment details + paper config }
    A->>A: HMAC-SHA256 verify signature
    A->>D: UPDATE Purchase → PAID
    A->>D: getQuestionsByIds
    D-->>A: questions with answer_text
    A->>P: launch browser → renderHTML → pdf()
    P-->>A: question PDF (base64)
    P-->>A: answer key PDF (base64)
    A->>D: INSERT GeneratedPaper
    A-->>T: { question_pdf, answer_key_pdf }
    T->>T: auto-download both PDFs
```

### Request Flow — AI Question Generation

```mermaid
sequenceDiagram
    participant ADM as Admin Browser
    participant A as Express API
    participant SM as Supermemory
    participant CL as Claude AI
    participant D as PostgreSQL

    ADM->>A: POST /question-generator/generate { syllabus_id, chapter_id, mark, mode… }
    A->>D: fetch syllabus prompt config
    A->>SM: search(chapter name + subject)
    SM-->>A: relevant textbook passages
    A->>CL: prompt + passages → generate N questions
    CL-->>A: JSON [ { question_text, answer_text, quiz_question… } ]
    A->>D: INSERT GenerationBatch
    A->>D: INSERT Questions (is_approved=false)
    A-->>ADM: { batch_id, count }

    ADM->>A: PATCH /questions/:id { is_approved: true }
    A->>D: UPDATE Question
    A-->>ADM: updated question (now live for students)
```

---

## The Big Picture

The project is split into three parts that live inside one codebase (called a "monorepo"):

```
openschools-prod/
├── apps/
│   ├── web/      ← The website users see (Next.js)
│   ├── api/      ← The brain/server behind the scenes (Express)
│   └── worker/   ← Background job processor
├── packages/
│   └── database/ ← The database schema (PostgreSQL via Prisma)
└── ecosystem.config.cjs  ← How the app runs on the live server (PM2)
```

Think of it like a restaurant:
- **`web`** is the dining room — what customers see and interact with.
- **`api`** is the kitchen — where data is prepared, validated, and served.
- **`database`** is the pantry — where all information is stored.

---

## Tech Stack (Plain English)

| What | Technology | Why |
|------|-----------|-----|
| Website framework | **Next.js 16** | Modern React framework; handles routing + server rendering |
| UI styling | **Tailwind CSS v4** | Utility-first CSS; fast to build with |
| Animations | **Framer Motion** | Smooth page transitions and card effects |
| User login | **Clerk** | Handles sign-up, sign-in, passwords — we don't store passwords ourselves |
| Backend server | **Express 5** | Lightweight Node.js web server |
| Database | **PostgreSQL (Neon)** | Relational SQL database; hosted on Neon serverless cloud |
| ORM | **Prisma 7** | Type-safe way to talk to the database from TypeScript |
| AI (question gen) | **Claude (Anthropic)** | Generates new questions from uploaded textbooks |
| Document search | **Supermemory** | Stores uploaded textbooks and searches them to give Claude context |
| Payments | **Razorpay** | Indian payment gateway for subscriptions and paper purchases |
| Package manager | **pnpm** | Faster, more efficient than npm |
| Build system | **Turborepo** | Runs builds/linting across all apps in one command |
| Production server | **PM2** | Keeps the app running 24/7; auto-restarts on crash |
| CI/CD | **GitHub Actions** | Auto-deploys to the EC2 instance when code is pushed to `main` |

---

## Repository Layout (Detailed)

### `apps/web/` — The Website

```
app/
├── (marketing)/          Public pages visible without logging in
│   ├── page.tsx          → Home page (hero, features, pricing)
│   ├── blog/             → Blog listing + individual posts
│   ├── school/           → Pages for CBSE / ICSE / IB boards
│   ├── comp-exams/       → JEE, NEET, CAT, GATE, UPSC landing pages
│   └── higher-ed/        → University program selection flow
│
├── (public)/             Pages anyone can access (logged in or not)
│   └── practice/         → The main question practice page
│
├── sign-in/              → Clerk-powered login/signup page
│
├── onboarding/           → New user setup (role, school, grade)
│
├── dashboard/            → Logged-in user area (home has quick-nav card → /practice)
│   ├── contests/         → Timed competitions with leaderboard
│   ├── leaderboard/      → Global ranking
│   ├── liked/            → Saved/liked questions
│   ├── paper/            → Teacher exam paper generation
│   ├── question-generator/ → Admin AI question generation UI
│   ├── profile/          → User stats + spirit animal
│   └── subscriptions/    → Manage payment plan
│
└── arjun-adm/            → Admin panel (hidden from regular users)
    ├── countries/         → Geography: countries → states → districts
    ├── institutions/      → Schools, boards, grades
    ├── academic-structure/ → Subjects, syllabi, units, chapters, subtopics
    ├── question-generator/ → Batch AI question generation
    ├── documents/         → Upload textbooks to Supermemory
    ├── questions/         → Approve / reject generated questions
    ├── blog/              → Write and publish blog posts
    └── syllabi/           → Configure syllabi + per-syllabus API keys
```

### `apps/api/` — The Backend Server

The API runs on **port 5000** and is organised into modules. Each module handles one area of the app:

| Module | What It Does |
|--------|-------------|
| `geography/` | Countries, states, districts — cascading activate/deactivate |
| `institutions/` | Schools, boards, grades; bulk Excel upload |
| `academic/` | Subjects, syllabi, units, chapters, subtopics |
| `questions/` | Fetch approved questions with filters; track question views |
| `question-generator/` | Call Claude AI + Supermemory to generate questions; approve/reject |
| `documents/` | Upload PDFs/DOCXs to Supermemory for AI context |
| `practice/` | Likes, comments, practice sessions, progress tracking |
| `auth/` | Sync Clerk users to our database; onboarding; session checks |
| `subscriptions/` | Razorpay orders, payment verification, access control |
| `contests/` | Create/manage timed competitions; submit answers; leaderboard |
| `papers/` | Teacher exam paper generation with per-mark pricing |
| `blog/` | Create/edit/publish blog posts |
| `higher-education/` | University, program, specialization, semester management |
| `competitive-exams/` | JEE, NEET, etc. catalog management |
| `languages/` | Languages / medium of instruction (Tamil, English, etc.) |

### `packages/database/` — The Database

We use **PostgreSQL** with **Prisma** as the ORM. The schema (`prisma/schema.prisma`) defines every table and relationship.

**Key tables and what they store:**

| Table | Stores |
|-------|--------|
| `User` | Name, email, username, role (student/teacher/admin), spirit animal, `free_questions_used`, `active_session_id` |
| `StudentProfile` | Which school + grade + language the student belongs to |
| `Syllabus` | A specific course: e.g. "CBSE Grade 10 Science (Tamil medium)" |
| `Unit / Chapter / Subtopic` | The topic hierarchy within a syllabus |
| `Question` | Question text, answer text, diagrams, difficulty level, marks |
| `GenerationBatch` | Tracks each AI generation run (input tokens, output tokens) |
| `Contest` | A timed competition with start/end times |
| `ContestSubmission` | User's answers to each contest question |
| `Purchase` | Razorpay payment records |
| `Subscription` | Active subscription rows (`SINGLE` or `BUNDLE` plan, expiry date) |
| `BlogPost` | Blog articles (title, slug, content, published status) |
| `QuestionLike / QuestionComment / QuestionReport` | Engagement and moderation |
| `PracticeSession` | Tracks how long each user practices each day |

**Geography hierarchy:** Country → State → District → School

**Syllabus flexibility:** One `Syllabus` table handles all institution types — school (grade-based), college (semester-based), and competitive exams (exam-based). Different foreign keys are populated depending on the type. See the [Curriculum Data Model](#curriculum-data-model) section for the full breakdown.

---

## Curriculum Data Model

### The Syllabus row — central record

Every `Syllabus` row is the **leaf node** of a curriculum tree. It uniquely identifies one course via a `container_slug` (e.g. `cbse-class-10-mathematics`) and holds all FK references that describe exactly what it is.

```
institution_id           — always set; see Institution Types below
country_id               — always set
state_id                 — school state boards only (null for CBSE/ICSE)
board_id                 — school only
grade_id                 — school only
affiliated_university_id — college only
program_id               — college only (B.E., MCA, ...)
specialization_id        — college only (Computer Science, Civil, ...)
semester_id              — college only
competitive_exam_id      — competitive exam only
exam_level_id            — competitive: Prelims / Mains / Foundation / ... (nullable)
exam_paper_id            — competitive: Paper 1 / GS Paper 1 / CSAT / ... (nullable)
subject_id               — always set
supermemory_api_key      — per-syllabus AI key (set via Neon SQL editor, never in git)
```

---

### Institution Types (`institutions` table)

The `Institution` table stores the **type** of institution — it acts as a category picker in the filter chain.

| `Institution.name` | Used for |
|---|---|
| UG | College — undergraduate programmes |
| PG | College — postgraduate programmes |
| *(others as needed)* | Extensible |

> For School and Competitive Exam syllabi, `institution_id` still points to a row in this table (it is always required), but the meaningful filter key is `board_id` / `competitive_exam_id` respectively.

---

### School

**Filter chain:** Board → State (optional) → Class → Subject

| Table | Key |
|---|---|
| `boards` | `board_id` on Syllabus — CBSE, ICSE, Tamil Nadu State Board, … |
| `states` | `state_id` — null for national boards (CBSE/ICSE/IB) |
| `grades` | `grade_id` — Class 1–12; practice page shows only 6–12 |
| `subjects` | `subject_id` — shared across all institution types |

**State logic:** If a board has at least one syllabus with `state_id = null`, it is treated as a national board and the State dropdown is hidden. Otherwise all states are shown (state boards need state selection).

---

### College / Higher Education

**Filter chain:** Affiliated University → Programme Type → Programme → Specialization → Semester → Subject

| Table | FK on Syllabus | Examples |
|---|---|---|
| `affiliated_universities` | `affiliated_university_id` | Anna University, University of Madras |
| `institutions` | `institution_id` | UG, PG (the "Programme Type" shown in UI) |
| `programs` | `program_id` | B.E., B.Tech, M.E., MCA |
| `specializations` | `specialization_id` | Computer Science, Mechanical, Civil *(linked to a program)* |
| `semesters` | `semester_id` | Semester 1 – Semester 8 |
| `subjects` | `subject_id` | Shared with school |

Subjects for college are derived from existing `syllabi` rows — all 5 selectors must be chosen before the Subject dropdown is enabled.

---

### Competitive Exams

**Filter chain:** Exam → Level (if applicable) → Paper (if applicable) → Subject

| Table | FK on Syllabus | Examples |
|---|---|---|
| `competitive_exams` | `competitive_exam_id` | UPSC, JEE, NEET, GATE, CA, CLAT |
| `exam_levels` | `exam_level_id` (nullable) | Prelims, Mains, Foundation, Intermediate, Final, Tier 1 |
| `exam_papers` | `exam_paper_id` (nullable) | Paper 1, Paper 2, GS Paper 1, CSAT, Civil Engineering |
| `subjects` | `subject_id` | Shared with school and college |

**ExamLevel rules:**
- Always linked to a `competitive_exam_id`
- Represents the stage/round of an exam (Prelims, Mains, Foundation, etc.)
- Nullable on Syllabus — simple exams (e.g. NEET) have no levels

**ExamPaper rules:**
- Always has a `competitive_exam_id`
- Optionally has an `exam_level_id` — if null, the paper belongs directly to the exam (e.g. GATE papers)
- Nullable on Syllabus — simple exams have no papers

**Exam type examples:**

| Exam | Levels? | Papers? | Filter path |
|---|---|---|---|
| UPSC | Yes (Prelims, Mains) | Yes (Paper 1, Paper 2, GS Paper 1, CSAT) | Exam → Level → Paper → Subject |
| CA | Yes (Foundation, Inter, Final) | Yes (Paper 1, Paper 2, …) | Exam → Level → Paper → Subject |
| GATE | No | Yes (Civil, Mechanical, CS, …) | Exam → Paper → Subject |
| NEET | No | No | Exam → Subject |
| JEE (simple) | No | No | Exam → Subject |

**Filter sidebar behaviour:**
- Level dropdown only appears if the selected exam has levels in `exam_levels`
- Paper dropdown only appears if the selected exam/level has papers in `exam_papers`
- Subject is disabled until all required selections are made

---

### Question topic hierarchy

Within each Syllabus, questions are organised as:
```
Syllabus
└── Unit
    └── Chapter
        └── Subtopic ← questions linked here
```

Questions are stored in the `questions` table with direct FKs to `syllabus_id`, `chapter_id`, and `subtopic_id`.

---

## Entity Relationship Diagram (ERD)

> **System design doc** — open [`system-design.html`](system-design.html) in your browser for the full interactive system design (HLD, FR, NFR, Core Entities, API Design, Deep Dives). Double-click the file or open via VS Code → right-click → *Open with Live Server*.

Full schema lives in `packages/database/prisma/schema.prisma`. The diagrams below are split into eight focused domains so each one stays readable. Tables that appear in multiple domains are shown as stubs (id + label only) in secondary diagrams to anchor the FK arrows without re-listing every column.

**Relationship notation**

| Symbol | Meaning |
|--------|---------|
| `\|\|` | Exactly one (mandatory) |
| `o\|` | Zero or one (optional) |
| `o{` | Zero or many |
| `\|{` | One or many |
| `PK` | Primary key |
| `FK` | Foreign key |
| `UK` | Unique key |

---

### 1 · Geography & Institution Structure

```mermaid
erDiagram

    Country {
        int     id        PK
        string  name      UK
        boolean is_active
    }

    State {
        int     id         PK
        int     country_id FK
        string  name
        boolean is_active
    }

    District {
        int     id       PK
        int     state_id FK
        string  name
        boolean is_active
    }

    Board {
        int     id        PK
        string  name
        string  slug      UK
        boolean is_active
    }

    Grade {
        int     id        PK
        string  name
        string  slug      UK
        boolean is_active
    }

    Institution {
        int     id        PK
        string  name
        boolean is_active
    }

    School {
        int     id          PK
        int     board_id    FK
        int     district_id FK
        string  name
        boolean is_active
        boolean is_verified
    }

    Country  ||--o{ State    : "has"
    State    ||--o{ District : "has"
    District ||--o{ School   : "located in"
    Board    ||--o{ School   : "affiliated to"
```

---

### 2 · Syllabus Hub — Central Pivot & All Lookup References

> The `Syllabus` table is the single record that uniquely identifies one course. Only the FK columns relevant to the institution type are populated per row (school uses `board_id` + `grade_id`; college uses `program_id` + `semester_id`; competitive exam uses `competitive_exam_id`).

```mermaid
erDiagram

    Syllabus {
        int      id                       PK
        int      institution_id           FK
        int      country_id               FK
        int      state_id                 FK "nullable"
        int      board_id                 FK "nullable — school only"
        int      grade_id                 FK "nullable — school only"
        int      affiliated_university_id FK "nullable — college only"
        int      program_id               FK "nullable — college only"
        int      specialization_id        FK "nullable — college only"
        int      semester_id              FK "nullable — college only"
        int      competitive_exam_id      FK "nullable — comp-exam only"
        int      exam_level_id            FK "nullable — comp-exam optional"
        int      exam_paper_id            FK "nullable — comp-exam optional"
        int      subject_id               FK
        int      medium_id                FK "nullable"
        string   container_slug           UK
        string   supermemory_api_key      "nullable — set via Neon SQL editor"
        boolean  has_exam_tracks
        boolean  has_cb_questions
        boolean  is_active
        string   title
        string   meta_title
        string   meta_description
        text     content
        json     ncert_books              "nullable"
        text     hero_image_url           "nullable"
        datetime created_at
        datetime updated_at
    }

    Subject {
        int     id        PK
        string  name
        string  slug      UK
        boolean is_active
    }

    Language {
        int     id          PK
        string  name
        string  native_name
        string  code        UK "ISO 639-1 e.g. en, ta"
        boolean is_active
    }

    Institution {
        int     id        PK
        string  name
        boolean is_active
    }

    AffiliatedUniversity {
        int     id        PK
        string  name
        boolean is_active
    }

    Program {
        int     id        PK
        string  name
        boolean is_active
    }

    Specialization {
        int     id         PK
        int     program_id FK
        string  name
        boolean is_active
    }

    Semester {
        int     id        PK
        int     number
        boolean is_active
    }

    CompetitiveExam {
        int     id        PK
        string  name
        boolean is_active
    }

    ExamLevel {
        int     id                  PK
        int     competitive_exam_id FK
        string  name
        boolean is_active
    }

    ExamPaper {
        int     id                  PK
        int     competitive_exam_id FK
        int     exam_level_id       FK "nullable"
        string  name
        boolean is_active
    }

    Institution        ||--o{ Syllabus        : "type"
    Subject            ||--o{ Syllabus        : "subject"
    Language           ||--o{ Syllabus        : "medium"
    AffiliatedUniversity ||--o{ Syllabus      : "university"
    Program            ||--o{ Specialization  : "has"
    Program            ||--o{ Syllabus        : "program"
    Specialization     ||--o{ Syllabus        : "specialization"
    Semester           ||--o{ Syllabus        : "semester"
    CompetitiveExam    ||--o{ ExamLevel       : "has levels"
    CompetitiveExam    ||--o{ ExamPaper       : "has papers"
    CompetitiveExam    ||--o{ Syllabus        : "exam"
    ExamLevel          ||--o{ ExamPaper       : "scopes papers"
    ExamLevel          ||--o{ Syllabus        : "level"
    ExamPaper          ||--o{ Syllabus        : "paper"
```

---

### 3 · Academic Hierarchy & Question System

```mermaid
erDiagram

    Syllabus {
        int id PK
        string title "stub — see Syllabus Hub"
    }

    Unit {
        int     id          PK
        int     syllabus_id FK
        string  name
        boolean is_active
    }

    Chapter {
        int     id      PK
        int     unit_id FK
        string  name
        boolean is_active
    }

    Subtopic {
        int     id         PK
        int     chapter_id FK
        string  name
        boolean is_active
    }

    MasterMark {
        int     id        PK
        int     value
        boolean is_active
    }

    SyllabusAllowedMark {
        int     id          PK
        int     syllabus_id FK
        int     mark_id     FK
        boolean is_active
    }

    DifficultyLevel {
        int    id    PK
        string level "easy | medium | hard"
    }

    QuestionModeRef {
        int     id        PK
        string  name      "PRACTICE | CONTEST | PAPER"
        boolean is_active
    }

    QuestionType {
        int     id          PK
        int     syllabus_id FK
        string  name        "Numerical | Theory | Essay …"
        boolean is_active
    }

    GenerationBatch {
        int      id                  PK
        int      syllabus_id         FK
        int      unit_id             FK "nullable"
        int      chapter_id          FK
        int      subtopic_id         FK "nullable"
        int      mark_id             FK
        int      question_type_id    FK "nullable"
        int      difficulty_level_id FK "nullable"
        int      mode_id             FK
        datetime generated_at
        boolean  is_active
        int      input_tokens
        int      output_tokens
    }

    Question {
        int     id                   PK
        int     syllabus_id          FK
        int     chapter_id           FK
        int     subtopic_id          FK
        int     generation_batch_id  FK
        int     question_type_id     FK "nullable"
        int     mark_id              FK
        int     difficulty_level_id  FK "nullable"
        int     mode_id              FK
        text    question_text
        text    question_image_url   "nullable"
        text    answer_text
        text    answer_image_url     "nullable"
        text    quiz_question
        text    quiz_expected_answer
        string  evaluation_type      "NUMERIC | TEXT"
        string  exam_track           "BASIC | STANDARD | nullable"
        string  exam_probability     "LOW | MEDIUM | HIGH | nullable"
        boolean is_competency_based
        boolean is_approved
        boolean is_active
    }

    Syllabus        ||--o{ Unit              : "has"
    Syllabus        ||--o{ QuestionType      : "defines types"
    Syllabus        ||--o{ SyllabusAllowedMark : "allows marks"
    MasterMark      ||--o{ SyllabusAllowedMark : "referenced by"
    Unit            ||--o{ Chapter           : "has"
    Chapter         ||--o{ Subtopic          : "has"
    MasterMark      ||--o{ GenerationBatch   : "mark"
    DifficultyLevel ||--o{ GenerationBatch   : "difficulty"
    QuestionModeRef ||--o{ GenerationBatch   : "mode"
    QuestionType    ||--o{ GenerationBatch   : "type"
    Chapter         ||--o{ GenerationBatch   : "chapter"
    GenerationBatch ||--o{ Question          : "produces"
    MasterMark      ||--o{ Question          : "mark"
    DifficultyLevel ||--o{ Question          : "difficulty"
    QuestionModeRef ||--o{ Question          : "mode"
    QuestionType    ||--o{ Question          : "type"
    Chapter         ||--o{ Question          : "chapter"
    Subtopic        ||--o{ Question          : "subtopic"
```

---

### 4 · User System & Subscriptions

```mermaid
erDiagram

    Avatar {
        int     id          PK
        string  animal_name
        string  svg_path
        boolean is_active
    }

    User {
        int      id                  PK
        int      avatar_id           FK
        string   clerk_user_id       UK "nullable"
        string   name
        string   email               UK
        string   username            UK
        string   role                "STUDENT | TEACHER | ADMIN"
        boolean  is_active
        boolean  onboarding_complete
        int      free_questions_used
        string   active_session_id   "nullable — single-device enforcement"
        string   spirit_animal       "nullable"
        string   spirit_adjective    "nullable"
        datetime created_at
    }

    StudentProfile {
        int id                 PK
        int user_id            FK "unique — 1:1 with User"
        int school_id          FK
        int grade_id           FK
        int medium_language_id FK "nullable"
    }

    TeacherSchoolAssignment {
        int id                 PK
        int user_id            FK
        int school_id          FK
        int medium_language_id FK "nullable"
    }

    TeacherSyllabusAssignment {
        int id                PK
        int teacher_school_id FK
        int syllabus_id       FK
    }

    StudentSyllabus {
        int id          PK
        int user_id     FK
        int syllabus_id FK
    }

    Subscription {
        int      id                  PK
        int      user_id             FK
        string   plan_type           "SINGLE | BUNDLE"
        int      syllabus_id         FK "nullable"
        datetime expiry_date
        boolean  is_active
        string   razorpay_order_id   "nullable"
        string   razorpay_payment_id "nullable"
        string   customer_phone      "nullable"
        datetime created_at
    }

    School {
        int id   PK
        string name "stub — see Geography diagram"
    }

    Grade {
        int id   PK
        string name "stub — see Geography diagram"
    }

    Language {
        int id   PK
        string name "stub — see Syllabus Hub"
    }

    Syllabus {
        int id PK
        string title "stub — see Syllabus Hub"
    }

    Avatar                  ||--o{ User                     : "used by"
    User                    ||--o| StudentProfile            : "has profile"
    User                    ||--o{ TeacherSchoolAssignment   : "teaches at"
    User                    ||--o{ Subscription              : "holds"
    School                  ||--o{ StudentProfile            : "attends"
    School                  ||--o{ TeacherSchoolAssignment   : "at school"
    Grade                   ||--o{ StudentProfile            : "enrolled in"
    Language                ||--o{ StudentProfile            : "medium"
    Language                ||--o{ TeacherSchoolAssignment   : "medium"
    TeacherSchoolAssignment ||--o{ TeacherSyllabusAssignment : "assigned"
    Syllabus                ||--o{ TeacherSyllabusAssignment : "taught"
    StudentProfile          ||--o{ StudentSyllabus           : "enrolled"
    Syllabus                ||--o{ StudentSyllabus           : "enrolled by"
    Syllabus                ||--o{ Subscription              : "covers"
```

---

### 5 · Practice Tracking & Engagement

```mermaid
erDiagram

    User {
        int id PK
        string name "stub — see User System"
    }

    Question {
        int id PK
        string question_text "stub — see Question System"
    }

    Syllabus {
        int id PK
        string title "stub — see Syllabus Hub"
    }

    QuestionView {
        int      user_id       FK "PK (composite with question_id)"
        int      question_id   FK "PK (composite with user_id)"
        datetime first_seen_at
    }

    PracticeProgress {
        int      user_id          FK "PK (composite)"
        int      syllabus_id      FK "PK (composite)"
        string   filter_key          "PK (composite) — encoded filter state"
        int      last_question_id FK
        datetime updated_at
    }

    PracticeSession {
        int      id                PK
        int      user_id           FK
        datetime started_at
        datetime last_heartbeat_at
        datetime ended_at          "nullable"
        int      total_seconds
    }

    UserDailyStat {
        int  user_id              FK "PK (composite with date)"
        date date                    "PK (composite) — UTC date"
        int  total_seconds
        int  questions_attempted
    }

    UserOverallStat {
        int user_id                   PK "also FK → User"
        int total_seconds
        int total_questions_attempted
    }

    QuestionLike {
        int      id          PK
        int      question_id FK
        int      user_id     FK
        boolean  is_active
        datetime created_at
    }

    QuestionComment {
        int      id           PK
        int      question_id  FK
        int      user_id      FK "nullable — guests allowed"
        string   guest_name      "nullable"
        int      parent_id    FK "nullable — self-ref for replies"
        text     comment_text
        text     image_url    "nullable"
        int      like_count
        boolean  is_active
        datetime created_at
        datetime updated_at
    }

    QuestionReport {
        int      id            PK
        int      question_id   FK
        int      reported_by   FK "nullable"
        string   report_type
        text     report_reason
        string   status        "PENDING|REVIEWING|RESOLVED|REJECTED"
        int      reviewed_by   FK "nullable"
        boolean  is_active
        datetime created_at
        datetime reviewed_at   "nullable"
    }

    SubjectInterest {
        int      id          PK
        int      user_id     FK
        int      syllabus_id FK
        datetime created_at
    }

    User     ||--o{ QuestionView     : "views"
    User     ||--o{ PracticeProgress : "tracks"
    User     ||--o{ PracticeSession  : "has"
    User     ||--o{ UserDailyStat    : "daily stats"
    User     ||--o| UserOverallStat  : "overall stats"
    User     ||--o{ QuestionLike     : "likes"
    User     ||--o{ QuestionComment  : "comments"
    User     ||--o{ QuestionReport   : "reports"
    User     ||--o{ SubjectInterest  : "interested in"

    Question ||--o{ QuestionView     : "seen in"
    Question ||--o{ PracticeProgress : "last seen"
    Question ||--o{ QuestionLike     : "liked via"
    Question ||--o{ QuestionComment  : "discussed in"
    Question ||--o{ QuestionReport   : "reported via"

    Syllabus ||--o{ PracticeProgress : "scoped to"
    Syllabus ||--o{ SubjectInterest  : "interest in"

    QuestionComment ||--o{ QuestionComment : "replies (self-ref)"
```

---

### 6 · Contest System & Leaderboard

```mermaid
erDiagram

    Syllabus {
        int id PK
        string title "stub — see Syllabus Hub"
    }

    User {
        int id PK
        string name "stub — see User System"
    }

    Question {
        int id PK
        string question_text "stub — see Question System"
    }

    Chapter {
        int id PK
        string name "stub — see Academic Hierarchy"
    }

    Contest {
        int      id          PK
        int      syllabus_id FK
        string   title
        datetime start_time
        datetime end_time
        string   status      "UPCOMING | LIVE | ENDED"
    }

    ContestQuestion {
        int id          PK
        int contest_id  FK
        int question_id FK
    }

    ContestSubmission {
        int      id          PK
        int      contest_id  FK
        int      question_id FK
        int      user_id     FK
        text     answer_text
        boolean  is_correct
        int      score
        datetime submitted_at
    }

    ContestVote {
        int id         PK
        int contest_id FK
        int chapter_id FK
        int user_id    FK
    }

    LeaderboardSnapshot {
        int id          PK
        int contest_id  FK
        int user_id     FK
        int rank
        int total_score
    }

    Syllabus  ||--o{ Contest             : "hosts"
    Contest   ||--o{ ContestQuestion     : "has questions"
    Contest   ||--o{ ContestSubmission   : "receives"
    Contest   ||--o{ ContestVote         : "voted on"
    Contest   ||--o{ LeaderboardSnapshot : "leaderboard"
    Question  ||--o{ ContestQuestion     : "used in"
    Question  ||--o{ ContestSubmission   : "answered in"
    User      ||--o{ ContestSubmission   : "submits"
    User      ||--o{ ContestVote         : "votes"
    User      ||--o{ LeaderboardSnapshot : "ranked in"
    Chapter   ||--o{ ContestVote         : "voted for"
```

---

### 7 · Paper Generation

```mermaid
erDiagram

    User {
        int id PK
        string name "stub — see User System"
    }

    Syllabus {
        int id PK
        string title "stub — see Syllabus Hub"
    }

    Question {
        int id PK
        string question_text "stub — see Question System"
    }

    PricingConfig {
        int     id             PK
        decimal price_per_mark
        boolean is_active
    }

    Purchase {
        int     id                 PK
        int     teacher_id         FK
        int     syllabus_id        FK
        int     total_marks
        decimal total_amount
        string  status             "PENDING | PAID | FAILED"
        string  razorpay_order_id
    }

    PaperGenerationJob {
        int    id          PK
        int    teacher_id  FK
        int    purchase_id FK
        string status      "PENDING | PROCESSING | DONE | FAILED"
    }

    GeneratedPaper {
        int    id                 PK
        int    teacher_id         FK
        int    syllabus_id        FK
        int    purchase_id        FK
        text   question_pdf_url
        text   answer_key_pdf_url
    }

    TeacherQuestionUsage {
        int teacher_id  FK "PK (composite with question_id)"
        int question_id FK "PK (composite with teacher_id)"
        int paper_id    FK
    }

    MarketingPaper {
        int      id         PK
        string   token      UK "UUID — shareable link token"
        string   title
        string   subject
        string   class_name
        text     pdf_path
        datetime created_at
    }

    MarketingPaperQuestion {
        int id          PK
        int paper_id    FK
        int question_id FK
        int position
    }

    User             ||--o{ Purchase              : "makes"
    User             ||--o{ PaperGenerationJob    : "triggers"
    User             ||--o{ GeneratedPaper        : "owns"
    User             ||--o{ TeacherQuestionUsage  : "used"
    Syllabus         ||--o{ Purchase              : "for"
    Syllabus         ||--o{ GeneratedPaper        : "for"
    Purchase         ||--o{ PaperGenerationJob    : "spawns"
    Purchase         ||--o{ GeneratedPaper        : "unlocks"
    GeneratedPaper   ||--o{ TeacherQuestionUsage  : "records"
    Question         ||--o{ TeacherQuestionUsage  : "used in"
    MarketingPaper   ||--o{ MarketingPaperQuestion : "contains"
    Question         ||--o{ MarketingPaperQuestion : "appears in"
```

---

### 8 · Syllabus Content Pages, Books & Quiz Show Module

```mermaid
erDiagram

    Syllabus {
        int id PK
        string title "stub — see Syllabus Hub"
    }

    SyllabusYearlyPaper {
        int     id                 PK
        int     syllabus_id        FK
        int     year
        string  label              "e.g. 2024 Board Exam"
        text    question_paper_url "nullable"
        text    answer_key_url     "nullable"
        int     sort_order
        boolean is_active
    }

    SyllabusFaq {
        int     id          PK
        int     syllabus_id FK
        text    question
        text    answer
        int     sort_order
        boolean is_active
    }

    SyllabusSubPage {
        int      id                 PK
        int      syllabus_id        FK
        int      parent_sub_page_id FK "nullable — self-ref for nesting"
        string   slug
        string   page_type          "syllabus|revision-notes|chapters|…"
        string   title
        string   meta_title
        string   meta_description
        text     content
        boolean  is_active
        int      sort_order
        datetime created_at
        datetime updated_at
    }

    SyllabusSubPageFaq {
        int     id          PK
        int     sub_page_id FK
        text    question
        text    answer
        int     sort_order
        boolean is_active
    }

    SubPageQuestion {
        int      id               PK
        int      sub_page_id      FK
        int      question_number
        string   slug
        text     question_text
        text     answer_text
        string   meta_title
        string   meta_description
        boolean  is_active
        int      sort_order
        datetime created_at
        datetime updated_at
    }

    SyllabusBook {
        int      id               PK
        int      syllabus_id      FK
        string   name
        string   author
        string   edition
        string   slug
        string   meta_title
        string   meta_description
        text     content
        boolean  is_active
        int      sort_order
        datetime created_at
        datetime updated_at
    }

    BookChapter {
        int      id               PK
        int      book_id          FK
        int      chapter_number
        string   name
        string   slug
        string   meta_title
        string   meta_description
        text     content
        boolean  is_active
        int      sort_order
        datetime created_at
        datetime updated_at
    }

    BookQuestion {
        int      id               PK
        int      chapter_id       FK
        int      question_number
        string   slug
        text     question_text
        text     answer_text
        string   meta_title
        string   meta_description
        boolean  is_active
        int      sort_order
        datetime created_at
        datetime updated_at
    }

    SyllabusPrompt {
        int      id           PK
        int      syllabus_id  FK
        text     prompt_rules "injected as Claude system prompt"
        boolean  is_active
        datetime created_at
        datetime updated_at
    }

    SyllabusConfig {
        int    id          PK
        int    syllabus_id FK
        string key
        text   value
    }

    QuizShow {
        int      id             PK
        string   title
        string   status         "LOBBY | ACTIVE | FINISHED"
        string   host_token     UK "UUID"
        datetime created_at
        string   hook           "nullable"
        text     hook_audio_url "nullable"
        string   niche          "nullable"
        int      month_group
        boolean  is_image_based
        text     video_path     "nullable"
    }

    QuizContestant {
        int      id             PK
        int      show_id        FK
        string   name
        string   username
        string   password_hash
        string   plain_password "nullable"
        string   side           "LEFT | RIGHT"
        int      score
        string   session_token  "nullable"
        datetime created_at
    }

    QuizQuestion {
        int      id            PK
        int      show_id       FK
        int      order_index
        string   genre         "CURRENT_AFFAIRS|SCIENCE|HISTORY|…"
        string   question_text
        json     options       "array of 4 option strings"
        int      correct_index
        string   status        "PENDING|ACTIVE|BUZZED|REVEALED"
        datetime activated_at  "nullable"
        text     image_url     "nullable"
        text     audio_url     "nullable — ElevenLabs pre-recorded"
        datetime created_at
    }

    QuizBuzz {
        int      id            PK
        int      question_id   FK
        int      contestant_id FK
        datetime server_ts
        float    delta_ms      "ms since question activated_at"
        boolean  is_winner
        boolean  is_correct    "nullable — set when host marks answer"
    }

    Syllabus        ||--o{ SyllabusYearlyPaper  : "has"
    Syllabus        ||--o{ SyllabusFaq          : "has FAQs"
    Syllabus        ||--o{ SyllabusSubPage      : "has sub-pages"
    Syllabus        ||--o{ SyllabusBook         : "has books"
    Syllabus        ||--o{ SyllabusPrompt       : "has prompts"
    Syllabus        ||--o{ SyllabusConfig       : "has config"

    SyllabusSubPage ||--o{ SyllabusSubPage      : "nests (self-ref)"
    SyllabusSubPage ||--o{ SyllabusSubPageFaq   : "has FAQs"
    SyllabusSubPage ||--o{ SubPageQuestion      : "has Q&A"

    SyllabusBook    ||--o{ BookChapter          : "has chapters"
    BookChapter     ||--o{ BookQuestion         : "has questions"

    QuizShow        ||--o{ QuizContestant       : "has contestants"
    QuizShow        ||--o{ QuizQuestion         : "has questions"
    QuizQuestion    ||--o{ QuizBuzz             : "receives buzzes"
    QuizContestant  ||--o{ QuizBuzz             : "sends buzz"
```

> **Standalone tables** (no FK relations to the rest of the schema):
> - `blog_posts` — CMS blog articles (title, slug, content, published flag, timestamps)
> - `document_uploads` — tracks PDFs/DOCXs pushed to Supermemory (supermemory_id, filename, file_type, container_slug)
> - `pricing_config` — admin-set price-per-mark (decimal) for exam paper generation

---

## How Deployment Works (CI/CD)

Every time code is pushed to the `main` branch on GitHub, the following happens **automatically** — no manual steps needed:

```
Developer pushes to main
        ↓
GitHub Actions triggers the workflow (.github/workflows/deploy.yml)
        ↓
Self-hosted runner on our EC2 instance picks up the job
        ↓
Inside /var/www/openschools on the EC2 instance:
  1. git pull          — get the latest code
  2. pnpm install      — install/update packages
  3. prisma migrate    — apply any new database changes
  4. turbo build       — build the Next.js site + compile the API
  5. pm2 reload        — restart services with zero downtime
        ↓
Site is updated (~3–5 minutes after push)
```

**Runner setup details:**
- The runner runs as the `github` user on the EC2 instance
- pnpm store is at `/var/pnpm-store/v10`
- PM2 manages two processes: `web` (Next.js on port 3000) and `api` (Express on port 5000)
- Nginx sits in front and proxies public traffic to these ports
- fail2ban is active — brute-force bots are blocked at the firewall level

---

## Running Locally (Development)

### Prerequisites
- Node.js 20+
- pnpm (`npm install -g pnpm`)
- PostgreSQL database (local install, or a free [Neon](https://neon.tech) account)

### Steps

```bash
# 1. Clone the repo
git clone <repo-url>
cd openschools-prod

# 2. Install all packages across the monorepo
pnpm install

# 3. Set up environment variables

# Database (packages/database/.env):
# DATABASE_URL="postgresql://user:password@host/dbname"

# API (apps/api/.env):
# ANTHROPIC_API_KEY=sk-ant-...
# SUPERMEMORY_API_KEY=sm-...
# RAZORPAY_KEY_ID=rzp_...
# RAZORPAY_KEY_SECRET=...

# Web (apps/web/.env.local):
# NEXT_PUBLIC_API_URL=http://localhost:5000
# NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
# CLERK_SECRET_KEY=sk_...

# 4. Apply database migrations
pnpm --filter @repo/database exec prisma migrate deploy
pnpm --filter @repo/database run generate

# 5. Start everything
pnpm dev
# → Website: http://localhost:3002
# → API:     http://localhost:5000
```

### Useful Commands

```bash
pnpm dev                    # Start all apps in development mode
pnpm build                  # Build all apps for production
pnpm --filter web dev       # Start only the website
pnpm --filter api dev       # Start only the API

# Database tools
pnpm --filter @repo/database exec prisma studio         # Visual DB browser
pnpm --filter @repo/database exec prisma migrate dev    # Create a new migration
```

---

## Key Features Explained

### AI Question Generation (How it works step-by-step)

1. Admin uploads a textbook PDF via **Admin Panel → Documents**
2. The file is sent to **Supermemory**, which indexes it for search
3. Admin selects a syllabus + subtopic + mark value and clicks "Generate"
4. The API calls **Supermemory** to search for relevant textbook passages
5. That context + the syllabus prompt is sent to **Claude** (Anthropic's AI)
6. Claude returns structured JSON: question, answer, quiz variant, diagrams
7. Questions land in the **"Pending" queue** for admin review
8. Admin approves → question is live for students instantly

### Question Generator — Prompt Structure

Two blocks are sent as the Claude `system` prompt:

1. **Static block** — syllabus title, per-syllabus config (from `syllabusConfig` table), syllabus writing guidelines (from `syllabusPrompt` table), output format rules, and SVG diagram rules. This is the same for every call within the same syllabus session.

2. **Dynamic block** — chapter, subtopics, question types, difficulty, marks, mode, Supermemory template chunks, and Supermemory reference material (textbook theory + PYQs). Changes on every call.

**Claude's output schema (per question):**

| Field | Description |
|---|---|
| `question_text` | Full exam question |
| `answer_text` | Detailed answer / step-by-step solution |
| `quiz_question` | Shorter version for the interactive quiz UI |
| `quiz_expected_answer` | Brief answer for automated evaluation |
| `evaluation_type` | `"TEXT"` or `"NUMERIC"` |
| `subtopic_name` | Must match one of the selected subtopics exactly |
| `mark_value` | Must match one of the selected mark values |
| `question_type_name` | Must match one of the selected question types (or null) |
| `question_diagram_svg` | SVG string if the question contains a diagram, else null |
| `answer_diagram_svg` | SVG string for answer diagram (e.g. "Draw a diagram" questions), else null |

### Question Generator — Prompt Caching

**Currently disabled.**

Anthropic supports caching the static block across repeated calls to the same syllabus (cache creation costs +25% on cached tokens; cache reads cost only 10%). This is worth enabling when generating questions at scale for the same syllabus in a single session.

**Why it is off now:** During the initial content-seeding phase, we generate ~10 questions per syllabus and then immediately move to the next. Each call targets a different syllabus, so the cached static block is never reused — paying the cache-creation surcharge with zero cache hits is wasteful.

**To re-enable** (when bulk-generating for the same syllabus): in `apps/api/src/modules/question-generator/question-generator.service.ts`, replace:

```ts
{ type: "text", text: staticBlock },
```

with:

```ts
{ type: "text", text: staticBlock, cache_control: { type: "ephemeral", ttl: "1h" } },
```

### Subscription / Paywall

**Guest users:** First 5 questions are free. On the 6th, an auth gate modal appears — they must sign up.

**Signed-in users:** 20 lifetime free questions (`users.free_questions_used` counter, incremented on the backend by `POST /practice/questions/:id/record-view`). On the 21st, a paywall modal appears.

**Paid plans (via Razorpay):**
- **SINGLE** plan (₹100/year): access to one chosen syllabus, purchased from the `InlinePaywall` on the practice page
- **BUNDLE** plan (₹100/subject/year): user searches and selects any number of subjects in the `ComboPaywall`, pays the combined total in one transaction — one subscription row is created per subject, all sharing the same Razorpay payment ID

Subscriptions expire after 1 year (`expiry_date`). The `Subscription` table records each payment with `razorpay_order_id` and `razorpay_payment_id`.

**Single-device enforcement:** Every `/auth/sync` call writes a new UUID to `users.active_session_id`. The frontend polls `GET /auth/session-check?user_id=X&session_id=Y` every 30 seconds. If the session no longer matches (user logged in on another device), the current session is signed out automatically.

**Access control matrix:**

| User state | Action | Result |
|---|---|---|
| Guest, ≤ 5 questions | Next question | Allowed |
| Guest, > 5 questions | Next question | AuthGate modal (sign up) |
| Signed in, `free_questions_used` < 10 | Next question | Allowed, counter incremented |
| Signed in, `free_questions_used` ≥ 10, no subscription | Next question | Paywall shown |
| Signed in, active `SINGLE` or `BUNDLE` sub for syllabus X | Next on syllabus X | Allowed |
| Signed in, no sub for syllabus Y | Next on syllabus Y | Paywall shown |

Teachers purchase exam paper generation separately (priced per mark via `PricingConfig`).

### Exam Paper Generation

Teachers pay per mark to generate CBSE-format exam papers from a curated question bank.

**Question setup (admin):**
1. In Question Generator, set **Mode = PAPER** when generating
2. Approve questions → they appear in the paper generator's question bank

**Admin flow** (`/arjun-adm/paper-generator` — free):
1. Filter by syllabus / unit / chapter → Load Questions
2. Checkbox-select questions
3. Fill paper details (school name, exam title, subject, class, time)
4. Click **Generate & Download PDFs** → two PDFs download instantly (no payment, no DB record)

**Teacher flow** (`/dashboard/paper` — paid, 3-step wizard):
1. **Select Questions** — same filter UI; live cost preview ("20 selected · 45 marks · ₹22.50")
2. **Paper Details** — fill school name, exam title, subject, class, time
3. **Pay & Download** — Razorpay checkout opens; after payment both PDFs auto-download

**PDF format (CBSE style):**
- School name header, subject/class/time meta row, general instructions
- Questions grouped into **Section A** (1 mark), **Section B** (2 marks), etc.
- Separate answer key PDF with answers shown inline; "NOT FOR DISTRIBUTION" banner

**Pricing setup** (run once in DB):
```sql
INSERT INTO pricing_config (price_per_mark, is_active) VALUES (0.50, true);
```

**EC2 dependency** (if Puppeteer fails to launch on the server):
```bash
apt-get install -y chromium-browser libnss3 libatk-bridge2.0-0 libxcomposite1 libxdamage1 libxrandr2 libgbm1 libasound2
```

### Spirit Animals

Each new user is randomly assigned a spirit animal (e.g. "Cosmic Shark") from a pool of 40+ animals × adjectives. It shows on the dashboard and leaderboard — purely for fun and engagement.

### Blog

The admin writes and publishes blog posts from `/arjun-adm/blog`. Published posts appear at `/blog/[slug]` (individual post) and `/blog` (listing page). SEO metadata (title, description, Open Graph image) is configurable per post.

---

## Environment Variables Reference

| Variable | Location | Purpose |
|----------|----------|---------|
| `DATABASE_URL` | `packages/database/.env` | PostgreSQL connection string |
| `ANTHROPIC_API_KEY` | `apps/api/.env` | Claude AI for question generation |
| `SUPERMEMORY_API_KEY` | `apps/api/.env` | Fallback doc-search key |
| `RAZORPAY_KEY_ID` | `apps/api/.env` | Payment gateway public key |
| `RAZORPAY_KEY_SECRET` | `apps/api/.env` | Payment gateway secret key |
| `NEXT_PUBLIC_API_URL` | `apps/web/.env.local` | Frontend → API URL |
| Clerk keys | `apps/web/.env.local` | Authentication |

> **Important:** Per-syllabus Supermemory API keys are stored directly in the database (`syllabi.supermemory_api_key`). They are set via the Neon SQL editor and are **never** put in `.env` files or committed to git.

---

## Admin Panel (`/arjun-adm/`)

The admin panel is only accessible to users with the `ADMIN` role. It controls the entire backend of the platform:

| Section | What You Can Do |
|---------|----------------|
| **Geography** | Add countries, states, districts (needed before adding schools) — cascade activate/deactivate |
| **Institutions** | Add schools and boards; bulk Excel upload for schools (`School`, `Board`, `District` columns) |
| **Higher Education** | Add affiliated universities, programmes, specializations, semesters; each has Excel upload |
| **Competitive Exams** | 3 tabs — **Exams** (Excel: `Exam`), **Levels** (Excel: `Exam`, `Level`), **Papers** (Excel: `Exam`, `Level` optional, `Paper`) |
| **Academic Structure** | Build the full topic hierarchy for any syllabus (units, chapters, subtopics) |
| **Documents** | Upload PDFs/DOCXs that Claude reads when generating questions |
| **Question Generator** | Trigger AI generation; set subtopic, mark, difficulty, question type |
| **Questions** | Review, approve, or reject AI-generated questions |
| **Paper Generator** | Generate CBSE-format exam papers (free for admin) — select PAPER-mode questions, fill paper details, download question paper + answer key PDFs |
| **Purchases** | View all teacher paper purchases — revenue stats, Razorpay payment IDs, purchase status |
| **Blog** | Write and publish articles with SEO metadata |
| **Syllabi** | View, activate/deactivate syllabi; per-syllabus Supermemory keys set via Neon SQL editor |

---

## API Routes Reference

All routes are registered in `apps/api/src/routes/main.route.ts`. Base URL in production: `https://api.openschools.in` (or `http://localhost:5000` locally).

### Competitive Exams — `/competitive-exams`
```
GET  /public                            — active exams { id, name }
GET  /public/levels?exam_id=X           — active levels for exam
GET  /public/papers?exam_id=X[&level_id=Y] — active papers (by level if given)

GET  /                                  — admin: all exams
POST /            { name }              — create exam
PATCH /:id        { name?, is_active? } — update exam
POST /bulk-upload  (file)               — Excel: Exam column

GET  /levels                            — admin: all levels (with exam name)
POST /levels      { competitive_exam_id, name }     — create level
PATCH /levels/:id { name?, is_active? }             — update level
POST /levels/bulk-upload  (file)                    — Excel: Exam, Level columns

GET  /papers                            — admin: all papers (with exam + level names)
POST /papers      { competitive_exam_id, name, exam_level_id? } — create paper
PATCH /papers/:id { name?, is_active? }             — update paper
POST /papers/bulk-upload  (file)                    — Excel: Exam, Level (opt), Paper columns
```

### Higher Education — `/higher-education`
```
GET  /public/universities               — active affiliated universities
GET  /public/programs                   — active programs
GET  /public/specializations?program_id=X — active specializations for program
GET  /public/semesters                  — active semesters
... admin CRUD + Excel upload for each entity
```

### Academic — `/academic`
```
GET  /syllabi                           — all syllabi (all relations included)
GET  /school/boards                     — active boards
GET  /grades/public                     — active grades
GET  /subjects/public                   — active subjects
GET  /units?syllabus_id=X
GET  /chapters?unit_id=X
GET  /subtopics?chapter_id=X
GET  /syllabus-allowed-marks?syllabus_id=X
GET  /difficulty-levels
```

### Auth — `/auth`
```
POST /sync                              — Clerk webhook → upserts User row, returns session_id
GET  /session-check?user_id=X&session_id=Y — returns { valid: bool } for single-device check
```

### Practice — `/practice`
```
GET  /questions                         — paginated question feed with filters
POST /questions/:questionId/record-view { user_id } — increment counter, check paywall
```

### Subscriptions — `/subscriptions`
```
GET  /status?user_id=X                  — { free_questions_used, has_active_subscription, plan_type, syllabus_id }
GET  /user-syllabi?user_id=X            — syllabi enrolled by user (for plan picker modal)
POST /order    { user_id, plan_type, syllabus_id? } — create Razorpay order (mocked)
POST /verify   { user_id, razorpay_payment_id, razorpay_order_id, razorpay_signature, plan_type, syllabus_id? }
```

### Papers — `/papers`
```
GET  /questions?syllabus_id=X[&unit_id=Y&chapter_id=Z]
                                        — PAPER-mode approved questions for selection
GET  /pricing                           — { price_per_mark } from pricing_config table
POST /admin/generate                    — free PDF generation for admin; returns base64 PDFs
     { question_ids[], school_name, exam_title, subject, class_name, time_allowed }

POST /teacher/order                     — create Razorpay order + Purchase record (PENDING)
     { user_id, syllabus_id, question_ids[] }
     → { purchase_id, order_id, amount, key_id }

POST /teacher/generate                  — verify Razorpay signature + generate PDFs
     { user_id, purchase_id, razorpay_order_id, razorpay_payment_id, razorpay_signature,
       question_ids[], school_name, exam_title, subject, class_name, time_allowed }
     → { question_pdf: base64, answer_key_pdf: base64 }

GET  /teacher/history?user_id=X         — list of GeneratedPaper rows for teacher
```

### Institutions — `/institutions`
```
GET  /public/institutions               — active institution types (UG, PG, ...)
... admin CRUD for institutions, boards, grades, schools
POST /schools/bulk-upload               — Excel: School, Board, District
```

### Geography — `/geography`
```
GET  /public/states                     — all active states
GET  /public/states/:state_id/districts
... admin CRUD + cascade activate/deactivate
```

---

## Excel Upload Formats

All endpoints accept `.xlsx`, `.xls`, or `.csv`. Column names are **case-insensitive** and trimmed.

| Entity | Required columns | Optional columns | Notes |
|---|---|---|---|
| Competitive Exams | `Exam` | — | Creates exam if not found |
| Exam Levels | `Exam`, `Level` | — | Creates exam if not found |
| Exam Papers | `Exam`, `Paper` | `Level` | Creates exam and level if not found; Level links paper under a level |
| Schools | `School`, `Board`, `District` | — | District must exist; board is auto-created |
| Affiliated Universities | `University` | — | |
| Programs | `Program` | — | |
| Specializations | `Program`, `Specialization` | — | Creates program if not found |

---

## Feature Map — URL Paths, Files & Data Flow

Use this as your navigation guide. For any feature, the chain is always:
**Browser → Frontend page → API URL → routes.ts → controller.ts → service.ts → repository.ts → PostgreSQL**

---

### Comments on a Question

| Layer | Path |
|---|---|
| Frontend page | `apps/web/app/(public)/practice/PracticeClient.tsx` |
| API URL | `POST /practice/questions/:id/comments` |
| API URL | `GET  /practice/questions/:id/comments` |
| Routes | `apps/api/src/modules/practice/practice.routes.ts` |
| Controller | `apps/api/src/modules/practice/practice.controller.ts` |
| Service | `apps/api/src/modules/practice/practice.service.ts` |
| Repository | `apps/api/src/modules/practice/practice.repository.ts` |
| DB model | `QuestionComment` (has `parent_id` for threaded replies) |

**Data flow:** User submits comment → frontend POSTs `{ body, parent_id? }` → controller validates with Zod → service checks session → repository INSERTs into `question_comments` → returns comment object → frontend appends to thread.

---

### Like / Bookmark a Question

| Layer | Path |
|---|---|
| Frontend page | `apps/web/app/(public)/practice/PracticeClient.tsx` |
| API URL | `POST /practice/questions/:id/like` |
| Routes | `apps/api/src/modules/practice/practice.routes.ts` |
| Controller | `apps/api/src/modules/practice/practice.controller.ts` |
| Service | `apps/api/src/modules/practice/practice.service.ts` |
| Repository | `apps/api/src/modules/practice/practice.repository.ts` |
| DB model | `QuestionLike` |

**Data flow:** User clicks like → POST fires → service checks if a `QuestionLike` row already exists → if yes, toggles `is_active`; if no, INSERTs new row → returns updated like state.

---

### AI Question Generation

| Layer | Path |
|---|---|
| Frontend page | `apps/web/app/arjun-adm/question-generator/page.tsx` |
| API URL | `POST /question-generator/generate` |
| Routes | `apps/api/src/modules/question-generator/question-generator.routes.ts` |
| Controller | `apps/api/src/modules/question-generator/question-generator.controller.ts` |
| Service | `apps/api/src/modules/question-generator/question-generator.service.ts` |
| Repository | `apps/api/src/modules/question-generator/question-generator.repository.ts` |
| DB models | `GenerationBatch`, `Question` |
| External | Supermemory (context retrieval), Anthropic Claude (generation) |

**Data flow:** Admin selects syllabus + chapter + subtopics + mark values + count → POST fires → controller Zod-validates → service: (1) fetches metadata from DB, (2) fires parallel Supermemory searches per subtopic/mark, (3) builds static + dynamic Claude prompt blocks, (4) calls Claude, (5) parses + validates JSON response, (6) INSERTs `GenerationBatch` + `Question` rows with `is_approved: false`, (7) invalidates Redis cache pattern `q:*` → returns `{ batch_id, count }`.

---

### Question Approval (Admin reviews pending questions)

| Layer | Path |
|---|---|
| Frontend page | `apps/web/app/arjun-adm/question-generator/page.tsx` |
| API URL | `PATCH /question-generator/approve/:id` |
| API URL | `PATCH /question-generator/reject/:id` |
| Routes | `apps/api/src/modules/question-generator/question-generator.routes.ts` |
| Controller | `apps/api/src/modules/question-generator/question-generator.controller.ts` |
| Service | `apps/api/src/modules/question-generator/question-generator.service.ts` |
| Repository | `apps/api/src/modules/question-generator/question-generator.repository.ts` |
| DB model | `Question` (`is_approved` flag) |

**Data flow:** Admin clicks Approve → PATCH fires → repository UPDATEs `is_approved = true` → question immediately appears in the student practice feed.

---

### Practice Page — Question Feed

| Layer | Path |
|---|---|
| Frontend page | `apps/web/app/(public)/practice/page.tsx` (SSG shell) |
| Frontend logic | `apps/web/app/(public)/practice/PracticeClient.tsx` (all state + API calls) |
| API URL | `GET /questions?syllabus_id=&chapter_id=&...` |
| API URL | `GET /filter-init` (dropdown data) |
| API URL | `POST /practice/questions/:id/view` |
| Routes | `apps/api/src/modules/questions/questions.routes.ts` |
| Routes | `apps/api/src/modules/filter-init/filter-init.routes.ts` |
| Controller | `apps/api/src/modules/questions/questions.controller.ts` |
| Service | `apps/api/src/modules/questions/questions.service.ts` |
| Repository | `apps/api/src/modules/questions/questions.repository.ts` |
| DB model | `Question`, `QuestionView`, `PracticeProgress` |
| Cache | Redis — `filter:init` key (permanent, invalidated on admin writes) |

**Data flow:** Page mounts → fetches `/filter-init` (Redis hit) → user selects filters → fetches `/questions?...` (Prisma query with composite index on `chapter_id + is_approved + is_active`) → renders carousel → on answer reveal, POSTs `/view` (records `QuestionView`, increments `free_questions_used`, checks subscription) → returns `{ allowed, questions_used }` → if not allowed, shows paywall modal.

---

### Filter Sidebar (Board / Grade / Chapter dropdowns)

| Layer | Path |
|---|---|
| Frontend | Inside `apps/web/app/(public)/practice/PracticeClient.tsx` |
| API URL | `GET /filter-init` |
| Routes | `apps/api/src/modules/filter-init/filter-init.routes.ts` |
| Controller | `apps/api/src/modules/filter-init/filter-init.controller.ts` |
| Service | `apps/api/src/modules/filter-init/filter-init.service.ts` |
| Repository | `apps/api/src/modules/filter-init/filter-init.repository.ts` |
| Cache | Redis key `filter:init` — set permanently, cleared on any admin write |

**Data flow:** Service checks Redis first → cache hit: returns instantly → cache miss: repository runs a large JOIN across syllabi, boards, grades, subjects, units, chapters, subtopics → result stored in Redis → returned to frontend → dropdowns populate.

---

### Subscriptions & Paywall

| Layer | Path |
|---|---|
| Frontend page | `apps/web/app/dashboard/subscriptions/page.tsx` |
| Paywall modal | `apps/web/app/(public)/practice/PracticeClient.tsx` |
| API URL | `GET  /subscriptions/status?user_id=` |
| API URL | `POST /subscriptions/order` |
| API URL | `POST /subscriptions/verify` |
| Routes | `apps/api/src/modules/subscriptions/subscriptions.routes.ts` |
| Controller | `apps/api/src/modules/subscriptions/subscriptions.controller.ts` |
| Service | `apps/api/src/modules/subscriptions/subscriptions.service.ts` |
| Repository | `apps/api/src/modules/subscriptions/subscriptions.repository.ts` |
| DB model | `Subscription` |
| External | Razorpay (payment gateway) |

**Data flow:** User hits paywall → clicks Subscribe → frontend POSTs `/subscriptions/order { plan_type, syllabus_id? }` → service calls Razorpay `orders.create()` → returns `order_id` → frontend opens Razorpay checkout modal → user pays → Razorpay returns `{ payment_id, signature }` → frontend POSTs `/subscriptions/verify` → service verifies HMAC-SHA256 signature → INSERTs `Subscription` row with `expiry_date = now + 1 year` → paywall lifts.

---

### Exam Paper Generation (Teacher)

| Layer | Path |
|---|---|
| Frontend page | `apps/web/app/dashboard/paper/page.tsx` (3-step wizard) |
| Admin version | `apps/web/app/arjun-adm/paper-generator/page.tsx` (free, no payment) |
| API URL | `GET  /papers/questions?syllabus_id=` |
| API URL | `GET  /papers/pricing` |
| API URL | `POST /papers/teacher/order` |
| API URL | `POST /papers/teacher/generate` |
| Routes | `apps/api/src/modules/papers/papers.routes.ts` |
| Controller | `apps/api/src/modules/papers/papers.controller.ts` |
| Service | `apps/api/src/modules/papers/papers.service.ts` |
| Repository | `apps/api/src/modules/papers/papers.repository.ts` |
| DB models | `Purchase`, `GeneratedPaper`, `PaperGenerationJob`, `TeacherQuestionUsage` |
| External | Razorpay (payment), Puppeteer (PDF generation) |

**Data flow:** Teacher selects questions → live cost preview (`total_marks × price_per_mark`) → POST `/papers/teacher/order` → service sums marks, creates Razorpay order, INSERTs `Purchase (PENDING)` → Razorpay checkout → POST `/papers/teacher/generate` → service verifies signature, UPDATEs Purchase to PAID, fetches questions, Puppeteer launches headless Chrome, renders HTML template into two PDFs (question paper + answer key), returns both as base64 → frontend auto-downloads both files.

---

### Live Quiz Show

| Layer | Path |
|---|---|
| Frontend — host | `apps/web/app/quiz/host/page.tsx` |
| Frontend — contestant | `apps/web/app/quiz/contestant/page.tsx` |
| Frontend — spectator | `apps/web/app/quiz/spectator/page.tsx` |
| API URL (HTTP) | `POST /quiz/shows` — create show |
| API URL (HTTP) | `POST /quiz/shows/:id/contestants` — add contestant |
| API URL (HTTP) | `POST /quiz/shows/:id/questions/generate` — AI generate questions |
| WebSocket events | `join_show`, `cover_reveal`, `buzz`, `question_active`, `reveal`, `mark_result` |
| Routes (HTTP) | `apps/api/src/modules/quiz/quiz.routes.ts` |
| Controller | `apps/api/src/modules/quiz/quiz.controller.ts` |
| Service | `apps/api/src/modules/quiz/quiz.service.ts` |
| Repository | `apps/api/src/modules/quiz/quiz.repository.ts` |
| WebSocket handler | `apps/api/src/ws/quiz.ws.ts` |
| DB models | `QuizShow`, `QuizContestant`, `QuizQuestion`, `QuizBuzz` |
| External | ElevenLabs (TTS audio), Wikipedia (images), Claude (question generation) |

**Data flow (live game):** Host presses spacebar → `cover_reveal` WebSocket event → all clients in room hide question cover → host activates question → `question_active` event → contestants see question → contestant buzzes → `buzz` event arrives at server → server computes `delta_ms` from activation timestamp → in-memory lock prevents duplicate winners → `buzz_winner` broadcast to entire room → host marks correct/incorrect → `mark_result` event updates scores.

---

### User Authentication & Onboarding

| Layer | Path |
|---|---|
| Frontend — login | `apps/web/app/sign-in/page.tsx` |
| Frontend — onboarding | `apps/web/app/onboarding/page.tsx` |
| API URL | `POST /auth/sync` (Clerk webhook, fires on every sign-in) |
| API URL | `GET  /auth/session-check?user_id=&session_id=` |
| API URL | `POST /auth/onboarding` |
| Routes | `apps/api/src/modules/auth/auth.routes.ts` |
| Controller | `apps/api/src/modules/auth/auth.controller.ts` |
| Service | `apps/api/src/modules/auth/auth.service.ts` |
| Repository | `apps/api/src/modules/auth/auth.repository.ts` |
| DB models | `User`, `StudentProfile`, `TeacherSchoolAssignment` |
| External | Clerk (OAuth, passwords — never stored by us) |

**Data flow:** User signs in via Clerk → Clerk fires webhook to `POST /auth/sync` → service UPSERTs `User` row (clerk_user_id as unique key), assigns spirit animal if first time, generates new `active_session_id` UUID → session UUID stored in `localStorage` → practice page polls `GET /auth/session-check` every 30s → if session doesn't match DB (user logged in elsewhere), current session is signed out automatically.

---

### Admin Panel — Syllabus Management

| Layer | Path |
|---|---|
| Frontend page | `apps/web/app/arjun-adm/syllabi/page.tsx` |
| API URL | `GET    /academic/syllabi` |
| API URL | `POST   /academic/syllabi` |
| API URL | `PATCH  /academic/syllabi/:id` |
| Routes | `apps/api/src/modules/academic/academic.routes.ts` |
| Controller | `apps/api/src/modules/academic/academic.controller.ts` |
| Service | `apps/api/src/modules/academic/academic.service.ts` |
| Repository | `apps/api/src/modules/academic/academic.repository.ts` |
| DB model | `Syllabus` (central hub — 13 foreign keys) |

---

### Documents — Supermemory Upload

| Layer | Path |
|---|---|
| Frontend page | `apps/web/app/arjun-adm/documents/page.tsx` |
| API URL | `POST   /documents/upload` |
| API URL | `DELETE /documents/:id` |
| API URL | `GET    /documents?syllabus_id=` |
| Routes | `apps/api/src/modules/documents/documents.routes.ts` |
| Controller | `apps/api/src/modules/documents/documents.controller.ts` |
| Service | `apps/api/src/modules/documents/documents.service.ts` |
| Repository | `apps/api/src/modules/documents/documents.repository.ts` |
| DB model | `DocumentUpload` |
| External | Supermemory API |

**Data flow:** Admin uploads PDF → service resolves the per-syllabus Supermemory API key (falls back to `process.env.SUPERMEMORY_API_KEY`) → POSTs file to Supermemory → receives `supermemory_id` → INSERTs `DocumentUpload` row with that ID and the syllabus `container_slug` → document is now searchable during question generation.

---

### The Universal Data Flow Template

For any feature not listed above, follow this chain:

```
1. Find the frontend page
   → apps/web/app/[route]/page.tsx

2. Find the fetch() call inside it — note the URL path

3. Search that URL path with Ctrl+Shift+F across the repo
   → lands you in the routes.ts file of the right module

4. From routes.ts, find the controller function name
   → open controller.ts in the same folder

5. From controller, find the service function call
   → open service.ts in the same folder

6. From service, find the repository function calls
   → open repository.ts in the same folder

7. From repository, read the Prisma query
   → tells you exactly which DB tables are involved
```

---

## Monorepo & Build System — Deep Dive

### Yes, it is a Turborepo + pnpm workspaces monorepo

The repo uses **pnpm workspaces** to declare two workspace groups:

```
apps/*       → deployable applications (api, web)
packages/*   → shared libraries (database, ui, typescript-config, tailwind-config, eslint-config)
```

Internal packages are consumed as `workspace:*` dependencies, meaning pnpm symlinks them locally — no publishing needed. `@repo/database` is imported by `apps/api`; `@repo/ui` and `@repo/tailwind-config` are imported by `apps/web`.

**Turborepo** sits on top as the task orchestrator. `turbo.json` defines a dependency graph between tasks:

```
typecheck → build
lint      (independent)
dev       (persistent, no caching)
```

When you run `pnpm build`, Turborepo:
1. Determines which packages need to build first (topological sort over the dependency graph)
2. Runs tasks in parallel where possible
3. Caches outputs (`dist/`, `.next/`, `src/generated/`) keyed on file hashes + env variable values
4. Skips unchanged packages on subsequent runs ("cache hit")

This means a cold build after a small frontend-only change does **not** re-compile the API — only the web app rebuilds.

### How the four-layer module pattern works (backend)

Every backend feature module has exactly four files with a strict responsibility boundary:

```
module.routes.ts      → Express Router only. Registers path + HTTP verb + controller function.
                         No business logic, no DB calls. One line per endpoint.

module.controller.ts  → Validates incoming request body/params with Zod.
                         Calls the service. Formats the HTTP response (status code + JSON).
                         Never calls Prisma directly.

module.service.ts     → Business logic. Orchestrates multiple repository calls.
                         Calls external services (Claude, Supermemory, Razorpay).
                         Returns plain objects — no req/res here.

module.repository.ts  → All Prisma queries. One function per data operation.
                         Never contains business logic. Never calls external HTTP services.
```

This separation means:
- Swapping the HTTP framework only requires touching route + controller files
- Changing a DB query never requires touching HTTP logic
- Business rules live in exactly one place (service), not scattered across controller and DB calls
- Unit testing a service is possible by mocking the repository layer

---

## Supermemory — Full Technical Role

Supermemory is the **knowledge retrieval engine** that bridges your uploaded textbooks with Claude's question generation. Without it, Claude generates from its own training data, which may be generic or out-of-date for specific syllabi. With it, Claude reads the exact textbook content you uploaded.

### What it stores

When an admin uploads a PDF or Word document via `/arjun-adm/documents`, the file is sent to Supermemory's API. Supermemory parses the document, chunks it into semantically meaningful segments, embeds each chunk as a vector, and indexes it for hybrid search (keyword + semantic). A reference row is saved in the `DocumentUpload` table with the returned `supermemory_id` and the `container_slug` of the associated syllabus.

### Per-syllabus namespacing

The `Syllabus` table has a `supermemory_api_key` column. Every syllabus can have its own Supermemory API key (which maps to a separate Supermemory namespace/account). This prevents cross-syllabus contamination — a CBSE Class 10 Maths document never surfaces as context for a NEET Biology question.

The lookup order in both `question-generator.service.ts` and `documents.service.ts`:

```
syllabi.supermemory_api_key  →  (if null, fallback to)  →  process.env.SUPERMEMORY_API_KEY
```

Keys are set directly via the Neon SQL editor and are **never** in `.env` files or git.

### How it feeds Claude — the parallel search pattern

Before the Claude call, the question-generator service fires **parallel Supermemory searches** — one per `(subtopic, mark_value)` combination in the generation request:

```ts
// Simplified — actual code fans out with Promise.all
const searchResults = await Promise.all(
  subtopics.flatMap(subtopic =>
    markValues.map(mark =>
      supermemorySearch(`${subtopic.name} ${mark}-mark questions`, apiKey)
    )
  )
);
```

The query string also includes the exam track keyword ("basic"/"standard") if `has_exam_tracks` is set, and the word "competency based" if `is_competency_based` is set. This ensures the retrieved chunks are from the right difficulty tier.

Results are deduplicated and concatenated with separators, then injected into the **dynamic block** of the Claude system prompt as raw reference material. Claude is instructed to use this material to ground its questions in actual textbook language and PYQ patterns.

### Why the static/dynamic prompt split matters here

The Claude prompt has two blocks:
- **Static block** (potentially cached): syllabus config, guidelines, output format rules
- **Dynamic block** (always fresh): chapter metadata + **Supermemory results**

The Supermemory results are in the dynamic block by design. Supermemory queries are cheap (no token cost), but the results change per subtopic/mark combination. Putting them in the dynamic block keeps the cached static block stable across calls in the same session.

### The admin Documents UI

The `/arjun-adm/documents` page provides:
- File upload (PDF, DOC, DOCX, images) with syllabus selector
- List of all uploaded documents for the selected syllabus (paginated, 100/page)
- Per-document delete (removes from Supermemory + DB)

The backend module is at `apps/api/src/modules/documents/`.

---

## SOLID Design Principles — Code Review

This section gives an honest assessment of how well the codebase follows SOLID principles — the five fundamental principles of object-oriented and low-level software design.

### S — Single Responsibility Principle

> Every module should have one, and only one, reason to change.

**Where it is well followed:**

The four-layer module pattern (routes → controller → service → repository) cleanly enforces single responsibility at the file level. A route file's only job is to map HTTP verbs to controller functions. A repository file's only job is to query the database. These files have exactly one reason to change: the HTTP API contract changes routes; the DB schema changes repositories.

The database schema itself follows SRP — each model represents one concept. `User` is identity; `StudentProfile` is academic binding; `PracticeProgress` is learning state. They don't bleed into each other.

**Where it is stretched:**

`question-generator.service.ts` is the most complex file in the codebase. It handles: fetching syllabus metadata, building Supermemory queries, calling Supermemory, assembling two prompt blocks, calling Claude, parsing and validating the JSON response, creating a `GenerationBatch` record, creating `Question` rows, and invalidating the Redis cache. This is a **pipeline** with genuine sequential dependencies, so having it in one function is defensible — but it is a long function with multiple "reasons to change" (Supermemory API changes, Claude API changes, prompt structure changes, DB schema changes). If this pipeline grows more complex, splitting it into a `PromptBuilder`, a `GenerationPipeline`, and a `QuestionPersister` would improve maintainability.

**Verdict:** Good at the module level. The generator service is the main exception — justified by pipeline necessity, but worth watching.

---

### O — Open/Closed Principle

> Software should be open for extension, closed for modification.

**Where it is well followed:**

The `Syllabus` model is the best example. Adding a new institution type (e.g., a new competitive exam) requires only new database rows — no code changes. The generation pipeline reads the syllabus config dynamically. The `SyllabusPrompt` and `SyllabusConfig` tables let you extend per-syllabus AI behaviour (custom prompt rules, k-v config flags) without touching service code.

The question approval workflow is similarly open: adding new approval states or audit logging requires only schema additions, not touching existing controller logic.

**Where it falls short:**

The Supermemory query construction inside the generator service has hardcoded conditional concatenation for `exam_track` and `competency_based` keywords. Adding a third dimension (e.g., "foundation level" vs "advanced") requires editing the function directly. A composable query builder with a strategy/decorator pattern would let you extend this without modifying existing code.

Similarly, the quiz WebSocket handler (`quiz.ws.ts`) handles each event type with a large `switch`/`if` block. Adding a new game event type requires editing the handler — it is not structured to be extended.

**Verdict:** Partially followed. DB-driven extensibility is excellent. Code-level extensibility has room for improvement in the generator pipeline and WebSocket handler.

---

### L — Liskov Substitution Principle

> Subtypes must be substitutable for their base types without altering correctness.

**Assessment:** Largely not applicable. The codebase is predominantly functional — exported functions, not class hierarchies. There is minimal class inheritance. The few classes that exist (Zod schemas, Prisma client) are from third-party libraries and behave predictably. There are no abstract base classes or inheritance trees in application code, so there is nothing to violate here.

**Verdict:** N/A — satisfied by absence of inheritance.

---

### I — Interface Segregation Principle

> Clients should not be forced to depend on interfaces they do not use.

**Where it is well followed:**

Zod schemas at the controller boundary define precise, minimal input shapes per endpoint. Each controller validates only what that endpoint actually needs — there are no fat "request objects" carrying data across multiple endpoints. Repository functions accept narrow argument objects shaped to the exact Prisma `where`/`data` clause they need.

The `filter-init` endpoint is a good example: it returns a single cached object combining all dropdown data. The frontend depends on exactly this shape and nothing more.

**Where it could improve:**

Some repository functions for the practice/questions query path accept a large optional filter object (syllabi_id, chapter_id, subtopic_id, mark_id, difficulty_level_id, question_type_id, exam_track, is_competency_based...). This is pragmatic — it reflects the optional nature of the filter UI — and Prisma handles optional fields cleanly. But conceptually this is a mild ISP violation: a caller filtering only by chapter is passed a type that knows about all twelve filter dimensions.

**Verdict:** Well followed at the controller and service boundaries. The broad filter object is a pragmatic trade-off rather than a design flaw.

---

### D — Dependency Inversion Principle

> High-level modules should not depend on low-level modules. Both should depend on abstractions.

**Where it is partially followed:**

Services depend on repository functions, not on Prisma directly. This is the correct direction — the service layer is insulated from the exact ORM syntax. Changing a Prisma query syntax requires only editing the repository, not the service.

**Where it is not followed:**

Repository functions are concrete module imports — they are not behind TypeScript interfaces. There is no dependency injection container. If you wanted to swap Prisma for a different ORM, or mock the repository layer in tests, you would need to either monkey-patch the imports or introduce interfaces. In a TypeScript/Node codebase of this scale, this is standard and acceptable — full DI frameworks (InversifyJS, tsyringe) would add significant complexity without much practical benefit given the small team and single-database architecture.

AI service dependencies (Anthropic SDK, Supermemory HTTP calls) are called directly from service functions without an abstraction layer. If you ever needed to swap Claude for a different LLM provider, you would edit `question-generator.service.ts` directly. Introducing an `ILLMProvider` interface with a `generateQuestions()` method would isolate this change — worth considering if multi-provider support is planned.

**Verdict:** Correct direction (service→repository abstraction), but no formal interfaces or injection. Appropriate for current scale.

---

### SOLID Summary Table

| Principle | Status | Key Finding |
|---|---|---|
| **S** Single Responsibility | Good | 4-layer module pattern enforces it well; generator service pipeline is the main exception |
| **O** Open/Closed | Partial | DB-driven extension (syllabi, configs) is excellent; Supermemory query builder and WebSocket handler are not closed for modification |
| **L** Liskov Substitution | N/A | Functional codebase — no inheritance to violate |
| **I** Interface Segregation | Good | Narrow Zod schemas and focused repository signatures; broad filter object is a pragmatic trade-off |
| **D** Dependency Inversion | Partial | Service→repository direction is right; no formal interfaces; AI provider calls are tightly coupled |

### Overall Assessment

The codebase follows **pragmatic SOLID** — it applies the principles that deliver the most value at this scale and team size, without over-engineering abstractions that would add complexity for minimal benefit. The four-layer module pattern is the architectural backbone and it is applied consistently across all 15+ modules. The places where SOLID is partially followed (DIP without interfaces, OCP violations in the generator service) are intentional simplifications appropriate for a fast-moving product. The codebase is structured for **readability and fast iteration**, and it achieves that goal.

If the platform scales to multiple developers owning separate modules, the one refactor that would pay off most is: extracting the Claude + Supermemory calls from the generator service into an `ILLMService` abstraction. This would make the generator service testable in isolation and would make swapping LLM providers a one-file change.

---

## Common Issues & Fixes

| Problem | Cause | Fix |
|---------|-------|-----|
| `pnpm install` fails with 404 errors | Package store out of sync on EC2 | `cp -a /root/.local/share/pnpm/store/v10/. /var/pnpm-store/v10/ && chown -R github:github /var/pnpm-store` |
| API `.env` not loading | Dotenv loads from current working directory | `.env` file must be at `apps/api/.env` |
| Blog shows "no posts" after publishing | Stale build cache | Pages use `force-dynamic` — clear `.next` and rebuild |
| `params.slug` is undefined on a page | Next.js 16 change | `params` is a Promise — always `const { slug } = await params` |
| TypeScript error on optional Prisma fields | `exactOptionalPropertyTypes: true` | Use ternary: `...(value ? { field: value } : {})` |
| Input loses focus on every keystroke | Component defined inside parent component | Move component definition to module level |

---

## Project Conventions

- **No hard deletes** — records are deactivated (`is_active: false`) not deleted from the database
- **Cascade deactivation** — deactivating a country automatically deactivates its states and districts
- **Strict TypeScript** — `exactOptionalPropertyTypes: true` is enabled; use `String(req.params["slug"])` not `req.params.slug`
- **Sub-components** — never define React sub-components inside a parent component body (causes React to remount on every render, breaking inputs)
- **No `await` inside setState** — extract awaited values before calling setState
- **Blog slugs** — auto-generated from the title in kebab-case (e.g. `my-article-title`)

---

*Last updated: 2026-03-10*
