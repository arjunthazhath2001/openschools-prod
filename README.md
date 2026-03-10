# OpenSchools — Platform README

> A plain-English guide to how this codebase is structured, what it does, and how to run it. No prior coding experience assumed.

---

## What Is OpenSchools?

OpenSchools is an **online study platform** for school and competitive-exam students in India. Think of it like a Netflix-style question bank — students pick their board (CBSE, ICSE, IB), exam (JEE, NEET, UPSC…), subject, and chapter, then get curated practice questions with detailed answers. Teachers can generate custom exam papers. An AI (Claude) generates new questions automatically by reading uploaded textbooks.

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

    B->>A: GET /practice/questions?filters…
    A->>D: findMany(Question) with where
    D-->>A: questions array
    A-->>B: paginated questions

    B->>C: user clicks question (signed in)
    C-->>B: session token
    B->>A: POST /practice/questions/:id/record-view
    A->>D: increment free_questions_used
    A->>D: check active Subscription
    D-->>A: { allowed: bool, questions_used }
    A-->>B: { allowed, questions_used }
    alt not allowed
        B->>B: show Paywall modal
    end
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
| CI/CD | **GitHub Actions** | Auto-deploys to the VPS when code is pushed to `main` |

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
├── dashboard/            → Logged-in user area
│   ├── practice/         → Filter + practice questions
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
| `Subscription` | Active subscription rows (`SINGLE` or `ALL` plan, expiry date) |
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

Key tables and their relationships (simplified — full schema in `packages/database/prisma/schema.prisma`):

```mermaid
erDiagram
    User {
        int id PK
        string clerk_user_id
        string name
        string email
        enum role "STUDENT|TEACHER|ADMIN"
        int free_questions_used
        string active_session_id
    }

    Syllabus {
        int id PK
        string title
        string container_slug
        int board_id FK
        int grade_id FK
        int subject_id FK
        int competitive_exam_id FK
        int affiliated_university_id FK
        int program_id FK
        int semester_id FK
        string supermemory_api_key
    }

    Unit {
        int id PK
        int syllabus_id FK
        string name
    }

    Chapter {
        int id PK
        int unit_id FK
        string name
    }

    Subtopic {
        int id PK
        int chapter_id FK
        string name
    }

    GenerationBatch {
        int id PK
        int syllabus_id FK
        int chapter_id FK
        int mode_id FK
        int mark_id FK
        int difficulty_level_id FK
        datetime generated_at
        int input_tokens
        int output_tokens
    }

    Question {
        int id PK
        int syllabus_id FK
        int chapter_id FK
        int subtopic_id FK
        int generation_batch_id FK
        int mode_id FK
        int mark_id FK
        string question_text
        string answer_text
        boolean is_approved
        boolean is_active
        enum exam_track "BASIC|STANDARD"
    }

    Subscription {
        int id PK
        int user_id FK
        int syllabus_id FK
        enum plan_type "SINGLE|ALL"
        date expiry_date
        boolean is_active
        string razorpay_order_id
        string razorpay_payment_id
    }

    Purchase {
        int id PK
        int teacher_id FK
        int syllabus_id FK
        int total_marks
        decimal total_amount
        enum status "PENDING|PAID|FAILED"
        string razorpay_order_id
    }

    GeneratedPaper {
        int id PK
        int teacher_id FK
        int syllabus_id FK
        int purchase_id FK
        string question_pdf_url
        string answer_key_pdf_url
    }

    PricingConfig {
        int id PK
        decimal price_per_mark
        boolean is_active
    }

    Contest {
        int id PK
        int syllabus_id FK
        string title
        datetime start_time
        datetime end_time
        enum status "UPCOMING|LIVE|ENDED"
    }

    BlogPost {
        int id PK
        string title
        string slug
        string content
        boolean is_published
        string og_image_url
    }

    QuestionLike {
        int user_id FK
        int question_id FK
    }

    PracticeProgress {
        int user_id FK
        int syllabus_id FK
        int questions_answered
    }

    StudentProfile {
        int id PK
        int user_id FK
        int school_id FK
        int grade_id FK
    }

    User ||--o{ Subscription : "buys"
    User ||--o{ Purchase : "makes"
    User ||--o{ GeneratedPaper : "owns"
    User ||--o{ QuestionLike : "likes"
    User ||--o{ PracticeProgress : "tracks"
    User ||--o| StudentProfile : "has"

    Syllabus ||--o{ Unit : "contains"
    Syllabus ||--o{ GenerationBatch : "batches"
    Syllabus ||--o{ Question : "has"
    Syllabus ||--o{ Subscription : "for"
    Syllabus ||--o{ Purchase : "for"
    Syllabus ||--o{ Contest : "hosts"

    Unit ||--o{ Chapter : "contains"
    Chapter ||--o{ Subtopic : "contains"
    Chapter ||--o{ Question : "has"
    Chapter ||--o{ GenerationBatch : "batches"
    Subtopic ||--o{ Question : "categorises"

    GenerationBatch ||--o{ Question : "produces"

    Purchase ||--o{ GeneratedPaper : "unlocks"
    Purchase ||--o{ PaperGenerationJob : "triggers"

    GeneratedPaper ||--o{ TeacherQuestionUsage : "records"
    Question ||--o{ TeacherQuestionUsage : "used in"
    Question ||--o{ QuestionLike : "receives"
```

---

## How Deployment Works (CI/CD)

Every time code is pushed to the `main` branch on GitHub, the following happens **automatically** — no manual steps needed:

```
Developer pushes to main
        ↓
GitHub Actions triggers the workflow (.github/workflows/deploy.yml)
        ↓
Self-hosted runner on our VPS picks up the job
        ↓
Inside /var/www/openschools on the VPS:
  1. git pull          — get the latest code
  2. pnpm install      — install/update packages
  3. prisma migrate    — apply any new database changes
  4. turbo build       — build the Next.js site + compile the API
  5. pm2 reload        — restart services with zero downtime
        ↓
Site is updated (~3–5 minutes after push)
```

**Runner setup details:**
- The runner runs as the `github` user on the VPS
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
- **SINGLE** plan (₹100/year): access to one chosen syllabus only
- **ALL** plan (₹499/year): unlimited access across all syllabi

Subscriptions expire after 1 year (`expiry_date`). The `Subscription` table records each payment with `razorpay_order_id` and `razorpay_payment_id`.

**Single-device enforcement:** Every `/auth/sync` call writes a new UUID to `users.active_session_id`. The frontend polls `GET /auth/session-check?user_id=X&session_id=Y` every 30 seconds. If the session no longer matches (user logged in on another device), the current session is signed out automatically.

**Access control matrix:**

| User state | Action | Result |
|---|---|---|
| Guest, ≤ 5 questions | Next question | Allowed |
| Guest, > 5 questions | Next question | AuthGate modal (sign up) |
| Signed in, `free_questions_used` < 20 | Next question | Allowed, counter incremented |
| Signed in, `free_questions_used` ≥ 20, no subscription | Next question | Paywall modal |
| Signed in, active `ALL` plan | Next question | Always allowed |
| Signed in, active `SINGLE` plan for syllabus X | Next on syllabus X | Allowed |
| Signed in, active `SINGLE` plan for syllabus X | Next on syllabus Y | Paywall modal |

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

**VPS dependency** (if Puppeteer fails to launch):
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

## Common Issues & Fixes

| Problem | Cause | Fix |
|---------|-------|-----|
| `pnpm install` fails with 404 errors | Package store out of sync on VPS | `cp -a /root/.local/share/pnpm/store/v10/. /var/pnpm-store/v10/ && chown -R github:github /var/pnpm-store` |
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
