# OpenSchools — Web App (`apps/web`)

Next.js 15 App Router. Deployed at [openschools.space](https://openschools.space).

---

## SEO — What's Been Done

### Technical foundations
- **`app/robots.ts`** — Allows all public pages, blocks `/arjun-adm/`, `/dashboard/`, `/onboarding/`
- **`app/sitemap.ts`** — Dynamic sitemap generated hourly (ISR). Includes blog posts, school syllabi, sub-pages, questions, NCERT books/chapters, and static marketing pages. Submitted to Google Search Console.
- **`app/opengraph-image.tsx`** — Root OG image (1200×630). Shows on WhatsApp/Twitter/LinkedIn when any page is shared.
- **`app/layout.tsx`** — Global `metadataBase`, title, description, icons, canonical. Organization JSON-LD schema injected site-wide.

### Per-page metadata
| Page | Title | Description | Canonical | OG tags | JSON-LD |
|---|---|---|---|---|---|
| `/` (homepage) | ✅ | ✅ | ✅ | — | Organization |
| `/comp-exams` | ✅ dynamic year (e.g. 2025-26) | ✅ | ✅ | ✅ | — |
| `/school/[board]/[grade]/[subject]` | ✅ from DB | ✅ from DB | ✅ | ✅ | FAQPage |
| `/school/[board]/[grade]/[subject]/[page]/[question]` | ✅ from DB | ✅ from DB | ✅ | ✅ | Article |
| `/blog/[slug]` | ✅ from DB | ✅ from DB | ✅ | ✅ (article + publishedTime) | Article |
| `/practice?syllabus=:id` | ✅ dynamic (e.g. "CBSE Class 10 French Practice Questions") | ✅ dynamic | — | ✅ | — |
| `/school`, `/school/cbse`, etc. | ✅ | ✅ | ✅ | — | — |

### Stub pages protected from wasting crawl budget
The following dynamic routes are under construction and have `robots: { index: false }` so Google doesn't waste crawl budget on empty pages:
- `/comp-exams/[exam]`
- `/comp-exams/[exam]/[subject]`
- `/higher-ed/[university]`
- `/higher-ed/[university]/[program]`
- `/higher-ed/[university]/[program]/[semester]`
- `/higher-ed/[university]/[program]/[semester]/[subject]`

`/teach-earn` and `/what-we-do` are also removed from the sitemap until they have real content.

### Practice page social sharing
`/practice?syllabus=88` shared on WhatsApp now shows the correct syllabus name ("CBSE Class 10 French Practice Questions") instead of the generic title. Implemented via server-component wrapper (`page.tsx`) + client component (`PracticeClient.tsx`).

---

## SEO — What Still Needs to Be Done (Owner's Checklist)

### Code tasks (ask Claude)
- [ ] Add BreadcrumbList JSON-LD schema to school/[board]/[grade]/[subject] pages
- [ ] Add OG image generation per syllabus/blog post (dynamic ImageResponse)
- [ ] Build out `/comp-exams/[exam]` pages with real content (JEE, NEET, UPSC, CAT, GATE individual pages)
- [ ] Build out `/higher-ed` dynamic pages with real content

### Your tasks (no code needed)
See the section below.

---

## Your Role in SEO Growth

The technical foundation is solid. The bottleneck now is **authority and content**, both of which only you can drive.

### 1. Blog — highest ROI action right now

Write 1-2 blog posts per week targeting queries you're already appearing for:

| Target query | Suggested title |
|---|---|
| competitive exams in india | "Complete List of Competitive Exams in India 2026 (With Eligibility)" |
| types of competitive exams in india | "7 Types of Competitive Exams in India Every Student Should Know" |
| what to eat before an exam | already ranking — improve the existing post |
| how to prepare for UPSC | "UPSC Preparation Roadmap for Beginners (2026)" |
| CBSE Class 10 French syllabus | "CBSE Class 10 French Syllabus 2025-26 — Full Chapter List" |
| problems with Indian education system | "Why 95% of Indian Students Study to Pass, Not to Learn" |

**Format that works:** 1200-1800 words, H2s for each section, at least one internal link to a practice page, a FAQ section at the bottom (boosts FAQ rich results).

Use ChatGPT to draft, then edit it to sound like you — add one real anecdote or observation. Google can tell the difference between generic AI content and content with a human voice.

### 2. Backlinks — the single biggest lever

You need other sites to link to yours. Even 3-5 good backlinks will double your crawl rate and push you to page 1 for your best queries.

**Realistic ways to get them (no begging required):**

- **Reddit**: Post genuinely helpful answers in r/UPSC, r/JEEprep, r/indianstudents, r/NEET. When relevant, drop the link. Don't spam — 1 link per 5 posts.
- **Quora**: Answer questions like "Best free resources for CBSE Class 10 French" and link your practice page. Quora answers rank on Google independently.
- **WhatsApp groups**: You're already doing this (see the Shreya Mam conversation). Teachers sharing your links = real traffic + signals to Google.
- **Guest post on one education blog**: Find a small Indian education blog, offer to write a post for them with a link back. One DA-30 backlink is worth more than 100 social shares.
- **CBSE/state board forums**: If there are parent/student forums discussing syllabus resources, post there.

### 3. Get teachers to share with students

A teacher sending `/practice?syllabus=88` to 30 students is worth more than any SEO trick:
- 30 students × repeated visits = strong engagement signal to Google
- WhatsApp previews now look professional (CBSE Class 10 French Practice Questions)
- Word-of-mouth within schools spreads fast

### 4. Request indexing for key pages

In Google Search Console → URL Inspection, manually request indexing for:
- `https://openschools.space/comp-exams`
- `https://openschools.space/school/cbse`
- `https://openschools.space/school/icse`
- Your 3 best blog posts
- `https://openschools.space/blog`

Do this after every new blog post too.

### 5. Resubmit sitemap monthly

Search Console → Sitemaps → submit `https://openschools.space/sitemap.xml`. Takes 30 seconds and reminds Google to re-crawl.

---

## Realistic timeline

| Month | Expected state |
|---|---|
| Now (month 1) | 11 indexed pages, ~326 impressions/month |
| Month 2-3 | 30-50 indexed pages, 1000-3000 impressions if you publish 6+ blog posts |
| Month 4-6 | First page rankings for long-tail queries ("CBSE Class 10 French practice questions"), 5000+ impressions |
| Month 6-12 | Compounding effect if backlinks come in, possible 50k+ impressions |

The 100x goal is achievable in 6-9 months with consistent blogging + backlinks. Technical SEO alone cannot get you there.
