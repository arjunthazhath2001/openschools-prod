# OpenSchools — Platform README

> A plain-English guide to how this codebase is structured, what it does, and how to run it. No prior coding experience assumed.

---

## What Is OpenSchools?

OpenSchools is an **online study platform** for school and competitive-exam students in India. Think of it like a Netflix-style question bank — students pick their board (CBSE, ICSE, IB), exam (JEE, NEET, UPSC…), subject, and chapter, then get curated practice questions with detailed answers. Teachers can generate custom exam papers. An AI (Claude) generates new questions automatically by reading uploaded textbooks.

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
| `User` | Name, email, username, role (student/teacher/admin), spirit animal |
| `StudentProfile` | Which school + grade + language the student belongs to |
| `Syllabus` | A specific course: e.g. "CBSE Grade 10 Science (Tamil medium)" |
| `Unit / Chapter / Subtopic` | The topic hierarchy within a syllabus |
| `Question` | Question text, answer text, diagrams, difficulty level, marks |
| `GenerationBatch` | Tracks each AI generation run (input tokens, output tokens) |
| `Contest` | A timed competition with start/end times |
| `ContestSubmission` | User's answers to each contest question |
| `Purchase` | Razorpay payment records |
| `BlogPost` | Blog articles (title, slug, content, published status) |
| `QuestionLike / QuestionComment / QuestionReport` | Engagement and moderation |
| `PracticeSession` | Tracks how long each user practices each day |

**Geography hierarchy:** Country → State → District → School

**Syllabus flexibility:** One table handles CBSE (grade-based), university courses (semester-based), and competitive exams (exam-based). Different foreign keys are populated depending on the type.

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

### Subscription / Paywall

- First 10 questions are **free** for all users
- Beyond that, users subscribe via **Razorpay**:
  - **SINGLE** plan: access to one syllabus only
  - **ALL** plan: unlimited access to everything
- Subscriptions expire after 30 days
- Teachers purchase paper generation separately (priced per mark)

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
| **Geography** | Add countries, states, districts (needed before adding schools) |
| **Institutions** | Add schools and boards; supports bulk Excel upload |
| **Academic Structure** | Build the full topic hierarchy for any syllabus |
| **Documents** | Upload PDFs/DOCXs that Claude reads when generating questions |
| **Question Generator** | Trigger AI generation; set number of questions per subtopic |
| **Questions** | Review, approve, or reject AI-generated questions |
| **Blog** | Write and publish articles with SEO metadata |
| **Syllabi** | Configure per-syllabus Supermemory keys and metadata |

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

*Last updated: March 2026*
