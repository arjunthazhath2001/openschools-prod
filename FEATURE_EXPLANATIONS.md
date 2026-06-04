# FEATURE EXPLANATIONS

Technical documentation covering each major feature: schema design, API surface, and the full request path from frontend to database.

---

## TABLE OF CONTENTS

1. [Question Sharing](#1-question-sharing)
2. [Payment Integration](#2-payment-integration)
3. [Comment and Like System](#3-comment-and-like-system)
4. [Question Generation (AI)](#4-question-generation-ai)
5. [Student Onboarding](#5-student-onboarding)
6. [Teacher Onboarding](#6-teacher-onboarding)
7. [Leaderboard](#7-leaderboard)
8. [Contest System](#8-contest-system)

---

---

## 1. QUESTION SHARING

### Overview

Sharing is URL-based — there is no dedicated share table. When a user clicks the share button in the practice session, the frontend constructs a direct link (`https://openschools.space/q/{questionId}`) and opens the appropriate platform (WhatsApp, Telegram, Facebook, Google Classroom, Discord) or copies the link to clipboard. No backend call is made at share time. When a recipient opens the link, a Next.js server component renders an OpenGraph-enriched page for that question, then the client component redirects the user into the full practice session with that question pre-loaded.

---

### Schema (Tables Involved)

No dedicated share table. Sharing is URL-based — the question already exists in the `Question` table, and the share link is just a direct pointer to that question's ID.

```
Table: questions
- id              (Int, PK)
- question_text   (Text)
- answer_text     (Text)
- syllabus_id     (Int, FK → syllabi)
- chapter_id      (Int, FK → chapters)
- subtopic_id     (Int, FK → subtopics)
- mark_value      (Int)
- is_active       (Boolean)
- exam_probability (Decimal, nullable)
... (other metadata fields)
```

There are no `share_count` or `share_log` tables — sharing is purely a frontend/URL mechanism.

---

### APIs Involved

```
GET  /questions/:id    → Fetch a single question by ID (used by the share page)
```

---

### Request Flow — Frontend to DB

**Step A — User Clicks Share (Frontend: `InteractionBar.tsx`)**

```
apps/web/app/(public)/practice/components/InteractionBar.tsx
```

```typescript
// ShareModal component inside InteractionBar.tsx
const shareUrl = `https://openschools.space/q/${questionId}`;

// Platform share links built inline:
const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareUrl)}`;
const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}`;
// etc.

// Copy to clipboard for Discord:
navigator.clipboard.writeText(shareUrl);
```

When the user clicks "WhatsApp" or "Copy Link", no API call is made. The frontend just constructs the URL and opens it. No backend involvement at share-time.

---

**Step B — Recipient Opens the Share Link (Frontend: `q/[id]/page.tsx`)**

```
apps/web/app/(public)/q/[id]/page.tsx
```

This is a Next.js server component. It:
1. Generates OpenGraph metadata (so WhatsApp/Telegram previews look nice)
2. Renders the `SharedQuestionClient` component

```typescript
// page.tsx — server component
export async function generateMetadata({ params }): Promise<Metadata> {
  const { id } = await params;
  const q = await fetchQuestion(id);   // direct fetch to /questions/:id
  return {
    title: q.question_text.slice(0, 60),
    openGraph: { title: q.question_text, ... }
  };
}
```

---

**Step C — Client Redirect (Frontend: `SharedQuestionClient.tsx`)**

```
apps/web/app/(public)/q/[id]/SharedQuestionClient.tsx
```

```typescript
// Redirects the user into the full practice session, pre-focused on this question
router.push(`/practice?q=${questionId}&syllabus=${syllabusId}`);
```

This is a UX decision — rather than showing a static page, it drops the user directly into the practice flow with that question loaded.

---

**Step D — Question Fetch (API → Controller)**

When `SharedQuestionClient` or the metadata generator calls `fetchQuestion(id)`, it hits:

```
Request → apps/api/src/server.ts
         → apps/api/src/app.ts
         → apps/api/src/routes/main.route.ts   (/questions)
         → apps/api/src/modules/questions/questions.routes.ts
         → apps/api/src/modules/questions/questions.controller.ts → getQuestion()
         → apps/api/src/modules/questions/questions.service.ts   → getQuestion()
         → apps/api/src/modules/questions/questions.repository.ts → findById()
         → Prisma → PostgreSQL → returns question row
```

```typescript
// questions.repository.ts
async findById(id: number) {
  return prisma.question.findUnique({
    where: { id },
    include: { subtopic: true, chapter: true, syllabus: true, question_type: true }
  });
}
```

---

### Summary Table

| Step | File | What Happens |
|------|------|--------------|
| Share click | `InteractionBar.tsx` | Constructs URL, opens social platform or copies link |
| Link opened | `q/[id]/page.tsx` | Server renders page, generates OG metadata |
| Redirect | `SharedQuestionClient.tsx` | Redirects to practice session |
| Data fetch | `questions.repository.ts` | Prisma `findUnique` on `questions` table |

---

---

## 2. PAYMENT INTEGRATION

### Overview

Payments are processed via Razorpay. Two purchase paths exist: a Single Subject plan (₹100 per subject per year) and a Bundle plan where the user searches and selects multiple subjects, paying ₹100 per subject in one transaction. The flow is: the frontend sends a create-order request to the backend, which calls the Razorpay orders API with the total amount and returns an order ID. The frontend opens the Razorpay JS checkout popup using that order ID. After payment, Razorpay returns a payment ID and HMAC-SHA256 signature to the frontend handler, which forwards them to the backend for verification. Once the signature is confirmed valid, the backend creates subscription records — one per subject for a Bundle, inside a single database transaction — each with a one-year expiry.

---

### Schema (Tables Involved)

```
Table: subscriptions
- id                   (Int, PK)
- user_id              (Int, FK → users)
- plan_type            (Enum: SINGLE | BUNDLE)
- syllabus_id          (Int, FK → syllabi, nullable)
- razorpay_order_id    (String, nullable)
- razorpay_payment_id  (String, nullable)
- is_active            (Boolean)
- expiry_date          (DateTime)
- created_at           (DateTime)

Note: For a BUNDLE purchase of N subjects, N separate rows are created (one per
syllabus_id), all sharing the same razorpay_order_id and razorpay_payment_id.
Each row represents 1 year of access to that specific subject.

Table: syllabi
- id           (Int, PK)
- title        (String)
- supermemory_api_key (String, nullable)
```

---

### APIs Involved

```
POST /subscriptions/order    → Create Razorpay order, returns { order_id, amount }
POST /subscriptions/verify   → Verify payment, activate subscription
GET  /subscriptions/status   → Check if user has active subscription (query: ?user_id=X)
```

---

### Request Flow — Frontend to DB

**Step A — User Chooses Plan (Frontend: `subscriptions/page.tsx`)**

```
apps/web/app/dashboard/subscriptions/page.tsx
```

User either clicks "Pay ₹100 to Unlock" on the single-subject `InlinePaywall` (for the currently selected subject), or uses the `ComboPaywall` to search and add multiple subjects before paying the combined total (₹100 × number of subjects).

---

**Step B — Create Razorpay Order (Frontend → API)**

Frontend calls `POST /subscriptions/order`:

```typescript
// Single subject
const res = await fetch(`${API}/subscriptions/order`, {
  method: "POST",
  body: JSON.stringify({ user_id, plan_type: "SINGLE", syllabus_id })
});

// Bundle (multiple subjects)
const res = await fetch(`${API}/subscriptions/order`, {
  method: "POST",
  body: JSON.stringify({ user_id, plan_type: "BUNDLE", syllabus_ids: [1, 5, 12] })
});
// amount = syllabus_ids.length * 10000 paise (₹100 each)

const { order_id, amount } = await res.json();
```

Request travels:

```
POST /subscriptions/order
→ apps/api/src/server.ts
→ apps/api/src/app.ts
→ apps/api/src/routes/main.route.ts   (/subscriptions)
→ apps/api/src/modules/subscriptions/subscriptions.routes.ts
→ apps/api/src/modules/subscriptions/subscriptions.controller.ts → createOrder()
→ apps/api/src/modules/subscriptions/subscriptions.service.ts   → createOrder()
→ apps/api/src/modules/subscriptions/subscriptions.repository.ts → createOrder()
```

```typescript
// subscriptions.repository.ts
async createOrder({ user_id, plan_type, syllabus_id, syllabus_ids }) {
  const count  = plan_type === "BUNDLE" ? (syllabus_ids?.length ?? 1) : 1;
  const amount = count * 10000; // ₹100 per subject in paise
  const order  = await rzp.orders.create({
    amount,
    currency: "INR",
    receipt: `rcpt_${user_id}_${Date.now()}`
  });
  return { order_id: order.id, amount, currency: "INR", key_id: process.env.RAZORPAY_KEY_ID };
}
```

---

**Step C — Razorpay Checkout Popup (Frontend)**

The frontend opens the Razorpay JS popup using the `order_id` received:

```typescript
const options = {
  key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
  order_id,
  amount,
  name: "OpenSchools",
  handler: function (response) {
    // Called on successful payment
    verifyPayment(response.razorpay_order_id, response.razorpay_payment_id, response.razorpay_signature);
  }
};
new window.Razorpay(options).open();
```

No backend call in this step — Razorpay handles the payment UI directly.

---

**Step D — Verify Payment (Frontend → API)**

After Razorpay confirms payment, frontend calls `POST /subscriptions/verify`:

```typescript
// subscriptions.controller.ts
async verify(req, res) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  // HMAC-SHA256 verification
  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  if (expected !== razorpay_signature) throw new Error("Invalid signature");

  // Create subscription(s)
  if (plan_type === "BUNDLE") {
    // One row per syllabus_id, all in a single transaction
    return subscriptionsRepository.createBundleSubscriptions({ user_id, syllabus_ids, razorpay_order_id, razorpay_payment_id });
  }
  return [await subscriptionsRepository.createSubscription({ user_id, plan_type, syllabus_id, razorpay_order_id, razorpay_payment_id })];
}
```

```typescript
// subscriptions.repository.ts — createBundleSubscriptions
const expiry = new Date();
expiry.setFullYear(expiry.getFullYear() + 1);

// Atomic: all subjects activate together or none do
await prisma.$transaction(
  syllabus_ids.map((syllabus_id) =>
    prisma.subscription.create({
      data: { user_id, plan_type: "BUNDLE", syllabus_id, expiry_date: expiry,
              is_active: true, razorpay_order_id, razorpay_payment_id }
    })
  )
);
```

---

**Step E — Check Subscription Status (On Page Load)**

```typescript
GET /subscriptions/status?user_id=123
→ subscriptions.repository.ts → getStatus()

// Returns { has_active_subscription, plan_type, syllabus_id, expiry_date }
prisma.subscription.findFirst({
  where: {
    user_id,
    is_active: true,
    expiry_date: { gt: new Date() }
  },
  orderBy: { created_at: "desc" }
})
```

---

### Summary Table

| Step | File | What Happens |
|------|------|--------------|
| Single subject | `InlinePaywall.tsx` | User clicks pay for the currently selected subject |
| Bundle | `ComboPaywall.tsx` | User searches + adds N subjects; total = ₹100 × N |
| Create order | `subscriptions.repository.ts` | Razorpay order created with total amount |
| Payment | Razorpay JS SDK | User pays via popup |
| Verify (SINGLE) | `subscriptions.service.ts` | HMAC verified, 1 subscription row created, expiry = +1 year |
| Verify (BUNDLE) | `subscriptions.service.ts` | HMAC verified, N rows created in a transaction (one per syllabus) |
| Access check | `subscriptions.repository.ts` | `recordView` looks for any active sub with matching `syllabus_id` |

---

---

## 3. COMMENT AND LIKE SYSTEM

### Overview

Every question on the practice page has an interaction bar with like and comment functionality. Likes are a toggle — clicking once creates or flips an `is_active` flag on the `question_likes` row; rows are never deleted, preserving the full like/unlike history. Comments support markdown and image uploads. They are threaded one level deep via a `parent_id` self-reference on `question_comments`. Unauthenticated users can also comment by providing a guest display name. The dashboard exposes a Liked Questions page (browsable liked questions with sort options) and a My Comments page listing the user's full comment history.

---

### Schema (Tables Involved)

```
Table: question_likes
- id           (Int, PK)
- question_id  (Int, FK → questions)
- user_id      (Int, FK → users)
- is_active    (Boolean)   -- toggled on/off, not deleted
- created_at   (DateTime)

Table: question_comments
- id           (Int, PK)
- question_id  (Int, FK → questions)
- user_id      (Int, FK → users, nullable — null for guests)
- guest_name   (String, nullable)
- parent_id    (Int, FK → question_comments — self-referential for replies)
- comment_text (Text)
- image_url    (String, nullable)
- like_count   (Int, default 0)
- is_active    (Boolean)
- created_at   (DateTime)
- updated_at   (DateTime)

Table: question_reports
- id            (Int, PK)
- question_id   (Int, FK → questions)
- reported_by   (Int, FK → users, nullable)
- report_type   (Enum: WRONG_ANSWER | INCORRECT_QUESTION | DUPLICATE | IRRELEVANT | OTHER)
- report_reason (Text, nullable)
- status        (Enum: PENDING | REVIEWING | RESOLVED | REJECTED)
- reviewed_by   (Int, FK → users, nullable)
- created_at    (DateTime)
```

---

### APIs Involved

```
POST   /practice/questions/:questionId/like           → Toggle like (on/off)
GET    /practice/questions/:questionId/likes/count    → Get total like count
GET    /practice/questions/:questionId/likes/status   → Check if current user liked it (?user_id=X)

POST   /practice/questions/:questionId/comments       → Add a comment
GET    /practice/questions/:questionId/comments       → Get all comments (threaded)
DELETE /practice/comments/:commentId                  → Delete comment
POST   /practice/comments/:commentId/like             → Increment comment like count

GET    /practice/liked-questions?user_id=X            → Dashboard: user's liked questions
GET    /practice/my-comments?user_id=X                → Dashboard: user's comments
```

---

### Request Flow — Toggle Like (Frontend to DB)

**Step A — User Clicks Like (Frontend: `InteractionBar.tsx`)**

```
apps/web/app/(public)/practice/components/InteractionBar.tsx
```

```typescript
const handleLike = async () => {
  await fetch(`/api-proxy/practice/questions/${questionId}/like`, {
    method: "POST",
    body: JSON.stringify({ user_id: currentUser.id })
  });
  // Optimistic UI update — flip the heart icon immediately
};
```

---

**Step B — Route Resolution**

```
POST /practice/questions/:questionId/like
→ apps/api/src/server.ts
→ apps/api/src/app.ts
→ apps/api/src/routes/main.route.ts   (/practice)
→ apps/api/src/modules/practice/practice.routes.ts
→ apps/api/src/modules/practice/practice.controller.ts → toggleQuestionLike()
→ apps/api/src/modules/practice/practice.service.ts   → toggleQuestionLike()
→ apps/api/src/modules/practice/practice.repository.ts → toggleQuestionLike()
```

---

**Step C — Repository Logic**

```typescript
// practice.repository.ts
async toggleQuestionLike(question_id: number, user_id: number) {
  const existing = await prisma.questionLike.findFirst({
    where: { question_id, user_id }
  });

  if (existing) {
    // Already liked before — just flip the is_active flag
    return prisma.questionLike.update({
      where: { id: existing.id },
      data: { is_active: !existing.is_active }
    });
  } else {
    // First time liking — create a new record
    return prisma.questionLike.create({
      data: { question_id, user_id, is_active: true }
    });
  }
}
```

The `is_active` toggle design means we never delete rows — we can track like/unlike history.

---

### Request Flow — Add Comment (Frontend to DB)

**Step A — User Submits Comment (Frontend: `InteractionBar.tsx`)**

```typescript
await fetch(`/api-proxy/practice/questions/${questionId}/comments`, {
  method: "POST",
  body: JSON.stringify({
    user_id,
    comment_text,
    guest_name,      // if not logged in
    parent_id,       // if replying to another comment
    image_url        // optional uploaded image
  })
});
```

---

**Step B — Route Resolution (same chain as above)**

```
POST /practice/questions/:questionId/comments
→ practice.controller.ts → addComment()
→ practice.service.ts    → addComment()
→ practice.repository.ts → createComment()
```

---

**Step C — Repository Creates Comment**

```typescript
// practice.repository.ts
async createComment(question_id: number, data) {
  return prisma.questionComment.create({
    data: {
      question_id,
      user_id:      data.user_id ?? null,
      guest_name:   data.guest_name ?? null,
      parent_id:    data.parent_id ?? null,
      comment_text: data.comment_text,
      image_url:    data.image_url ?? null,
      is_active:    true
    }
  });
}
```

---

### Request Flow — Fetch Threaded Comments

```typescript
// practice.repository.ts
async getComments(question_id: number) {
  return prisma.questionComment.findMany({
    where: { question_id, parent_id: null, is_active: true },  // top-level only
    include: {
      user: { select: { id: true, name: true, avatar_id: true } },
      replies: {
        where: { is_active: true },
        include: { user: { select: { id: true, name: true } } },
        orderBy: { created_at: "asc" }
      }
    },
    orderBy: { created_at: "desc" }
  });
}
```

Only top-level comments (where `parent_id = null`) are fetched at the root level. Their replies are nested via the `include`. This gives a two-level thread structure.

---

### Dashboard: Liked Questions and My Comments

```
apps/web/app/dashboard/liked/page.tsx    → GET /practice/liked-questions?user_id=X
apps/web/app/dashboard/comments/page.tsx → GET /practice/my-comments?user_id=X
```

Both pages support sorting (newest first, oldest first; liked page also supports "hardest first" by `difficulty_level`).

---

### Summary Table

| Action | Route | Repository Function |
|--------|-------|---------------------|
| Like / Unlike | `POST .../like` | `toggleQuestionLike()` |
| Add comment | `POST .../comments` | `createComment()` |
| View comments | `GET .../comments` | `getComments()` with nested replies |
| Delete comment | `DELETE /comments/:id` | Sets `is_active = false` |
| Like a comment | `POST /comments/:id/like` | Increments `like_count` |
| Dashboard — Liked | `GET /liked-questions` | Prisma join on `question_likes` |
| Dashboard — Comments | `GET /my-comments` | Prisma filter on `question_comments` |

---

---

## 4. QUESTION GENERATION (AI)

### Overview

Admins use the question generator to populate the question bank. The admin selects a syllabus, chapter, subtopics, mark values, question count, and question types (MCQ, short answer, diagram-based). The backend fetches the relevant metadata from the database and runs three parallel semantic searches against Supermemory (a vector store of curriculum content and past questions) to build context. It then assembles a two-part prompt: a static block containing syllabus-specific guidelines and the required output schema (eligible for Claude prompt caching), and a dynamic block with the specific request parameters. This prompt is sent to Claude Opus 4.6 via the streaming API. The response is parsed and bulk-inserted with `is_approved: false`, putting all generated questions into an approval queue. An admin then reviews each question and either approves it (setting `is_approved` and `is_active` to true, making it live for students) or rejects it (sets `is_active: false`).

---

### Schema (Tables Involved)

```
Table: questions
- id                 (Int, PK)
- question_text      (Text)
- answer_text        (Text)
- quiz_question      (Text, nullable)       -- short MCQ stem
- quiz_expected_answer (Text, nullable)
- evaluation_type    (Enum: EXACT | CONTAINS | MANUAL)
- syllabus_id        (Int, FK → syllabi)
- chapter_id         (Int, FK → chapters)
- subtopic_id        (Int, FK → subtopics)
- mark_value         (Int)
- question_type_id   (Int, FK → question_types)
- question_diagram_svg (Text, nullable)
- answer_diagram_svg   (Text, nullable)
- exam_probability   (Decimal, nullable)
- is_approved        (Boolean, default false)  -- approval queue flag
- is_active          (Boolean, default true)
- batch_id           (String, nullable)        -- groups a generation run
- created_at         (DateTime)

Table: syllabi
- id                   (Int, PK)
- title                (String)
- supermemory_api_key  (String, nullable)   -- per-syllabus AI context key
- prompt_guidelines    (Text, nullable)     -- syllabus-specific generation rules

Table: chapters      (id, syllabus_id, name)
Table: subtopics     (id, chapter_id, name)
Table: question_types (id, name)           -- MCQ, Short Answer, Diagram-Based, etc.
Table: marks         (id, value)           -- 1, 2, 3, 5, 10 etc.
```

---

### APIs Involved

```
POST  /question-generator/generate         → Trigger AI generation
GET   /question-generator/pending?batch_id=X → Fetch unapproved questions for review
PATCH /question-generator/approve/:id      → Approve a question (set is_approved + is_active)
PATCH /question-generator/reject/:id       → Reject a question (set is_active = false)
```

---

### Request Flow — Generate Questions (Frontend to DB)

**Step A — Admin Fills Form (Frontend: `question-generator/page.tsx`)**

```
apps/web/app/dashboard/question-generator/page.tsx
```

Admin selects: syllabus, chapter, subtopics[], marks[], count, question_types[], exam_track.

```typescript
const payload = {
  syllabus_id: 1,
  chapter_id: 5,
  subtopic_ids: [12, 13],
  mark_ids: [2, 5],
  mode_id: 1,              // PRACTICE
  count: 10,
  question_type_ids: [1, 3],
  exam_track: "STANDARD",
  is_competency_based: false
};

await fetch("/api-proxy/question-generator/generate", {
  method: "POST",
  body: JSON.stringify(payload)
});
```

---

**Step B — Route Resolution**

```
POST /question-generator/generate
→ apps/api/src/server.ts
→ apps/api/src/app.ts
→ apps/api/src/routes/main.route.ts        (/question-generator)
→ apps/api/src/modules/question-generator/question-generator.routes.ts
→ apps/api/src/modules/question-generator/question-generator.controller.ts → generate()
→ apps/api/src/modules/question-generator/question-generator.service.ts   → generate()
```

---

**Step C — Service: Orchestration (The Smart Part)**

```
apps/api/src/modules/question-generator/question-generator.service.ts
```

The service does the following in sequence:

**C1 — Fetch Metadata from DB**

```typescript
const [syllabus, chapter, subtopics, marks, questionTypes, promptRules] = await Promise.all([
  getSyllabus(syllabus_id),
  getChapter(chapter_id),
  getSubtopics(subtopic_ids),
  getMarks(mark_ids),
  getQuestionTypes(question_type_ids),
  getPromptRules(syllabus_id)    // syllabus-specific instructions
]);
```

**C2 — Fetch Context from Supermemory (Vector DB)**

Supermemory stores past questions and educational content. Three parallel semantic searches:

```typescript
const [bySubtopic, byMark, forTemplates] = await Promise.all([
  supermemory.search(`${chapterName} ${subtopicNames} ${typeNames} ${markList}`),
  supermemory.search(`${chapterName} ${subtopicNames} ${mark} marks ${typeNames}`),
  supermemory.search(`${chapterName} ${subtopicNames} format table`)
]);

const context = [...bySubtopic, ...byMark, ...forTemplates]
  .map(r => r.content)
  .join("\n\n");
```

Per-syllabus API key with fallback:
```typescript
const apiKey = syllabus.supermemory_api_key ?? process.env.SUPERMEMORY_API_KEY;
```

**C3 — Build Prompt with Claude Caching**

The prompt is split into two blocks:
- **Static block** (cached — same for all requests for this syllabus): syllabus rules, output format schema, binding constraints
- **Dynamic block** (varies per request): chapter, subtopics, count, Supermemory context

```typescript
const staticBlock = `
You are an expert question generator for the ${syllabusTitle} curriculum.

SYLLABUS GUIDELINES:
${guidelines}

TABLE STRUCTURE BINDING RULE (CRITICAL):
- For match-the-following: always use proper markdown table format
- For MCQs: distribute correct answers as A 25%, B 25%, C 25%, D 25%
- For diagram-based: output inline SVG in question_diagram_svg field

OUTPUT FORMAT (MANDATORY):
Return a JSON array of exactly ${count} objects. Each object must have:
{
  "question_text": string,
  "answer_text": string,
  "quiz_question": string | null,
  "quiz_expected_answer": string | null,
  "evaluation_type": "EXACT" | "CONTAINS" | "MANUAL",
  "subtopic_name": string,
  "mark_value": number,
  "question_type_name": string,
  "question_diagram_svg": string | null,
  "answer_diagram_svg": string | null,
  "exam_probability": number   // 0.0 to 1.0
}
`;

const dynamicBlock = `
GENERATE EXACTLY ${count} QUESTIONS.
CHAPTER: ${chapterName}
SUBTOPICS: ${subtopicNames}
QUESTION TYPES: ${typeSection}
MARKS: ${markList}
REFERENCE MATERIAL (use this as context, do not copy verbatim):
${context}
`;
```

**C4 — Call Claude API with Streaming**

```typescript
const stream = await anthropic.messages.create({
  model: "claude-opus-4-6",
  max_tokens: 8192,
  stream: true,
  system: [
    { type: "text", text: staticBlock, cache_control: { type: "ephemeral" } }  // cached
  ],
  messages: [{ role: "user", content: dynamicBlock }]
});

// Collect streamed chunks (timeout: 270s to avoid proxy drop on long generations)
let raw = "";
for await (const chunk of stream) {
  if (chunk.type === "content_block_delta") raw += chunk.delta.text;
}
```

**C5 — Parse and Bulk Insert to DB**

```typescript
const questions = JSON.parse(raw);  // array of question objects

const batchId = `batch_${Date.now()}`;

await prisma.question.createMany({
  data: questions.map(q => ({
    ...q,
    syllabus_id,
    chapter_id,
    subtopic_id: resolveSubtopicId(q.subtopic_name),
    question_type_id: resolveTypeId(q.question_type_name),
    is_approved: false,   // goes to approval queue
    is_active: false,
    batch_id: batchId
  }))
});

return { batch_id: batchId, count: questions.length };
```

---

**Step D — Admin Reviews Approval Queue**

```
GET /question-generator/pending?batch_id=abc123
→ question-generator.repository.ts → getPendingQuestions()
```

```typescript
prisma.question.findMany({
  where: { batch_id, is_approved: false },
  include: { subtopic: true, chapter: true, question_type: true }
})
```

---

**Step E — Admin Approves or Rejects**

```
PATCH /question-generator/approve/:id
→ question-generator.repository.ts → approveQuestion()

prisma.question.update({
  where: { id },
  data: { is_approved: true, is_active: true }   // now visible to students
})
```

```
PATCH /question-generator/reject/:id
→ question-generator.repository.ts → rejectQuestion()

prisma.question.update({
  where: { id },
  data: { is_active: false }   // soft delete
})
```

---

### Summary Table

| Step | File | What Happens |
|------|------|--------------|
| Form submit | `question-generator/page.tsx` | Admin picks parameters |
| Metadata fetch | `question-generator.service.ts` | Syllabus, chapters, types fetched from DB |
| Vector search | `question-generator.service.ts` | 3 parallel Supermemory searches for context |
| Prompt build | `question-generator.service.ts` | Static (cached) + dynamic prompt assembled |
| Claude call | `question-generator.service.ts` | Streamed response from Claude Opus 4.6 |
| DB insert | `question-generator.repository.ts` | `createMany` with `is_approved: false` |
| Approval | `question-generator.repository.ts` | Updates `is_approved + is_active` to true |
| Rejection | `question-generator.repository.ts` | Sets `is_active: false` |

---

---

## 5. STUDENT ONBOARDING

### Overview

Authentication is handled by Clerk. On first login, the frontend calls a sync endpoint that creates a User record in the database from the Clerk identity (clerk_user_id, name, email), generating a session ID and a spirit animal display tag at the same time. The user then completes an onboarding flow: they select the Student role, then choose their school, grade, medium of instruction, and subjects. The backend maps those subject selections to `syllabi` rows (matched by grade and subject ID), creates a `student_syllabi` enrollment record for each, and sets `onboarding_complete = true` on the user row. The user is then redirected to the dashboard.

---

### Schema (Tables Involved)

```
Table: users
- id                   (Int, PK)
- clerk_user_id        (String, unique)
- name                 (String)
- email                (String, unique)
- username             (String, unique)   -- auto-generated: base_<timestamp36>
- avatar_id            (Int, nullable)
- role                 (Enum: STUDENT | TEACHER | ADMIN)
- onboarding_complete  (Boolean, default false)
- spirit_animal        (String)           -- e.g., "Cosmic Shark" (fun identity)
- spirit_adjective     (String)
- session_id           (String)           -- for session validation
- created_at           (DateTime)

Table: student_profiles
- id                   (Int, PK)
- user_id              (Int, FK → users, unique)
- school_id            (Int, FK → schools)
- grade_id             (Int, FK → grades)
- medium_language_id   (Int, FK → medium_languages)

Table: student_syllabi
- id           (Int, PK)
- user_id      (Int, FK → users)
- syllabus_id  (Int, FK → syllabi)
-- Represents which subjects a student is enrolled in

Table: schools        (id, name, district_id)
Table: grades         (id, name)
Table: medium_languages (id, name)   -- e.g., English, Tamil, Hindi
Table: syllabi        (id, title, grade_id, subject_id, board_id)
```

---

### APIs Involved

```
POST /auth/sync          → Sync Clerk user → create User row in DB
POST /auth/onboarding    → Complete onboarding (role, school, grade, subjects)
GET  /auth/session-check → Validate session (?user_id=X&session_id=Y)
```

---

### Request Flow — Sync (New User First Login)

**Step A — Clerk Webhook / Post-Login Hook**

When a user logs in for the first time, Clerk fires a webhook (or the frontend calls sync on mount):

```
POST /auth/sync
→ apps/api/src/server.ts
→ apps/api/src/app.ts
→ apps/api/src/routes/main.route.ts     (/auth)
→ apps/api/src/modules/auth/auth.routes.ts
→ apps/api/src/modules/auth/auth.controller.ts → sync()
→ apps/api/src/modules/auth/auth.service.ts    → syncUser()
→ apps/api/src/modules/auth/auth.repository.ts → upsertUser()
```

**Step B — Upsert User in DB**

```typescript
// auth.repository.ts
async upsertUser({ clerk_user_id, name, email }) {
  const existing = await prisma.user.findUnique({ where: { clerk_user_id } });
  if (existing) return existing;   // already synced

  const session_id = randomUUID();
  const username = `${name.split(" ")[0].toLowerCase()}_${Date.now().toString(36)}`;

  // Spirit animal = fun identity tag based on user ID modulo
  const spirit = computeSpirit();  // e.g., "Cosmic Shark", "Brave Falcon"

  return prisma.user.create({
    data: {
      clerk_user_id, name, email, username, session_id,
      spirit_animal: spirit.animal,
      spirit_adjective: spirit.adjective,
      onboarding_complete: false
    }
  });
}
```

---

### Request Flow — Complete Onboarding

**Step A — Student Submits Onboarding Form**

```
apps/web/app/onboarding/page.tsx
→ onboarding/components/RoleSelection.tsx   (pick: Student / Teacher)
→ onboarding/components/StudentSetup.tsx    (school, grade, medium, subjects)
```

```typescript
await fetch("/api-proxy/auth/onboarding", {
  method: "POST",
  body: JSON.stringify({
    user_id: 42,
    role: "STUDENT",
    medium_language_id: 1,
    school_id: 10,
    grade_id: 3,
    subject_ids: [5, 7]   // maps to syllabi via grade + subject
  })
});
```

---

**Step B — Route Resolution**

```
POST /auth/onboarding
→ auth.controller.ts → onboarding()
→ auth.service.ts    → completeOnboarding()
→ auth.repository.ts → completeStudentOnboarding()
```

---

**Step C — DB Writes**

```typescript
// auth.repository.ts
async completeStudentOnboarding({ user_id, school_id, grade_id, medium_language_id, subject_ids }) {
  // 1. Create student profile
  await prisma.studentProfile.upsert({
    where: { user_id },
    create: { user_id, school_id, grade_id, medium_language_id },
    update: { school_id, grade_id, medium_language_id }
  });

  // 2. Find syllabi matching grade + subject combinations
  const syllabi = await prisma.syllabus.findMany({
    where: { grade_id, subject_id: { in: subject_ids } }
  });

  // 3. Enroll student in each syllabus
  await prisma.studentSyllabus.createMany({
    data: syllabi.map(s => ({ user_id, syllabus_id: s.id })),
    skipDuplicates: true
  });

  // 4. Mark onboarding done
  await prisma.user.update({
    where: { id: user_id },
    data: { role: "STUDENT", onboarding_complete: true }
  });
}
```

After this, the frontend redirects to `/dashboard`.

---

### Summary Table

| Step | File | What Happens |
|------|------|--------------|
| First login | `auth.repository.ts → upsertUser()` | User row created with session_id, spirit animal |
| Role select | `RoleSelection.tsx` | UI — user picks STUDENT |
| Profile setup | `StudentSetup.tsx` | User picks school, grade, medium, subjects |
| Onboarding POST | `auth.repository.ts → completeStudentOnboarding()` | Profile created, syllabi enrolled, `onboarding_complete = true` |
| Redirect | Frontend | Goes to `/dashboard` |

---

---

## 6. TEACHER ONBOARDING

### Overview

Teacher onboarding uses the same initial sync flow as students. After selecting the Teacher role, teachers specify their school assignments — for each school they pick the grades and subjects they teach. The backend creates a `TeacherSchoolAssignment` row per school, then under each school assignment it creates `TeacherSyllabusAssignment` rows for each grade-subject combination (by resolving the matching `syllabi` rows). This structure is used downstream to restrict which questions and exam papers a teacher can access to only their assigned syllabi.

---

### Schema (Tables Involved)

```
Table: users                    (same as student — role = "TEACHER")

Table: teacher_school_assignments
- id                  (Int, PK)
- user_id             (Int, FK → users)
- school_id           (Int, FK → schools)
- medium_language_id  (Int, FK → medium_languages)

Table: teacher_syllabus_assignments
- id                    (Int, PK)
- teacher_school_id     (Int, FK → teacher_school_assignments)
- syllabus_id           (Int, FK → syllabi)
-- One record per syllabus a teacher is assigned to within a school
```

---

### APIs Involved

```
POST /auth/sync           → Same sync call as students
POST /auth/onboarding     → Complete teacher onboarding (role = TEACHER)
GET  /auth/teachers       → Admin: list all teachers (?email=X for search)
GET  /auth/session-check  → Validate session
```

---

### Request Flow — Complete Teacher Onboarding

**Step A — Teacher Submits Onboarding Form**

```typescript
await fetch("/api-proxy/auth/onboarding", {
  method: "POST",
  body: JSON.stringify({
    user_id: 99,
    role: "TEACHER",
    school_grade_subjects: [
      {
        school_id: 10,
        medium_language_id: 1,
        grade_subjects: [
          { grade_id: 3, subject_ids: [5, 7] },
          { grade_id: 4, subject_ids: [5] }
        ]
      }
    ]
  })
});
```

---

**Step B — Route Resolution**

```
POST /auth/onboarding
→ auth.controller.ts → onboarding()
→ auth.service.ts    → completeOnboarding()  [checks role === "TEACHER"]
→ auth.repository.ts → completeTeacherOnboarding()
```

---

**Step C — DB Writes**

```typescript
// auth.repository.ts
async completeTeacherOnboarding({ user_id, school_grade_subjects }) {
  for (const school of school_grade_subjects) {
    // 1. Create school assignment for this teacher
    const assignment = await prisma.teacherSchoolAssignment.create({
      data: {
        user_id,
        school_id: school.school_id,
        medium_language_id: school.medium_language_id
      }
    });

    // 2. For each grade-subject combo in this school
    for (const { grade_id, subject_ids } of school.grade_subjects) {
      const syllabi = await prisma.syllabus.findMany({
        where: { grade_id, subject_id: { in: subject_ids } }
      });

      // 3. Create syllabus assignments under this school assignment
      await prisma.teacherSyllabusAssignment.createMany({
        data: syllabi.map(s => ({
          teacher_school_id: assignment.id,
          syllabus_id: s.id
        })),
        skipDuplicates: true
      });
    }
  }

  // 4. Mark onboarding complete
  await prisma.user.update({
    where: { id: user_id },
    data: { role: "TEACHER", onboarding_complete: true }
  });
}
```

---

### Admin: Teacher List Page

```
apps/web/app/arjun-adm/teachers/page.tsx
```

```
GET /auth/teachers?email=john@gmail.com
→ auth.repository.ts → listTeachers(email?)

prisma.user.findMany({
  where: {
    role: "TEACHER",
    ...(email ? { email: { contains: email } } : {})
  },
  include: {
    teacher_school_assignments: {
      include: {
        school: true,
        teacher_syllabus_assignments: { include: { syllabus: true } }
      }
    }
  }
})
```

---

### Summary Table

| Step | File | What Happens |
|------|------|--------------|
| First login | `auth.repository.ts → upsertUser()` | Same as student — user row created |
| Role select | `RoleSelection.tsx` | User picks TEACHER |
| School setup | (onboarding form) | Teacher picks school(s), grade(s), subject(s) per school |
| Onboarding POST | `auth.repository.ts → completeTeacherOnboarding()` | `TeacherSchoolAssignment` + `TeacherSyllabusAssignment` records created |
| Admin view | `arjun-adm/teachers/page.tsx` | Lists all teachers with nested school/syllabus assignments |

---

---

## 7. LEADERBOARD

### Current Status

> The `LeaderboardSnapshot` table exists in the schema and is referenced by `Contest`. The backend module file exists at `apps/api/src/modules/leaderboard/leaderboard.routes.ts` but is currently empty. The frontend page at `apps/web/app/dashboard/leaderboard/page.tsx` shows a "Coming soon" placeholder.

---

### Existing Tables That Support This Feature

```
Table: leaderboard_snapshots
- id           (Int, PK)
- contest_id   (Int, FK → contests)
- user_id      (Int, FK → users)
- rank         (Int)
- total_score  (Int)
@@index([contest_id, rank])

Table: contest_submissions
- id           (Int, PK)
- contest_id   (Int, FK → contests)
- question_id  (Int, FK → questions)
- user_id      (Int, FK → users)
- answer_text  (Text)
- is_correct   (Boolean)
- score        (Int, default 0)
- submitted_at (DateTime)
@@index([contest_id, user_id])

Table: user_overall_stats
- id                         (Int, PK)
- user_id                    (Int, FK → users, unique)
- total_questions_attempted  (Int)
- total_correct              (Int)
- total_score                (Int)
-- Used to compute "nationwide rank" across all-time activity
```

---

### Would We Use Redis for the Leaderboard?

**Yes — for live contest leaderboards. No — for historical/all-time leaderboards.**

Here's the reasoning:

**During a live contest:**
- Scores update every few seconds as users submit answers
- Reading from PostgreSQL for every leaderboard refresh (potentially hundreds of users) would be expensive
- Redis Sorted Sets (`ZADD`, `ZRANK`, `ZREVRANGE`) are built exactly for this — O(log N) insert, O(log N + M) range query
- Design: `ZADD contest:{contestId}:scores {score} {userId}` on every correct submission
- Read: `ZREVRANGE contest:{contestId}:scores 0 49 WITHSCORES` for top 50

**After contest ends:**
- We compute final rankings from Redis and write a snapshot to `leaderboard_snapshots` in PostgreSQL
- Redis key is deleted (or set to expire in 24 hours)
- All future queries for "past contest leaderboards" go to PostgreSQL, not Redis

**For all-time / nationwide leaderboard:**
- Based on `user_overall_stats.total_score`
- Refreshed once per day via a cron job, not real-time
- Cache the result in Redis with a 24-hour TTL — no Sorted Set needed, just a cached JSON list

---

### New Tables Needed (None — But One Clarification)

The existing `leaderboard_snapshots` table is sufficient for historical leaderboards. No new tables are needed.

However, if we want **subject-specific leaderboards** (e.g., "Top 10 in Physics Grade 10"), we'd add a `syllabus_id` column to `leaderboard_snapshots`:

```sql
ALTER TABLE leaderboard_snapshots ADD COLUMN syllabus_id INT REFERENCES syllabi(id);
```

This is optional — we could also derive it from the contest's `syllabus_id`.

---

### How We Would Build It — Request Flow

**Live Leaderboard During Contest**

```
GET /leaderboard/contest/:contestId/live
→ leaderboard.controller.ts → getLiveLeaderboard()
→ leaderboard.service.ts    → getLiveLeaderboard()

// Service checks Redis first:
const cached = await redis.zrevrange(`contest:${contestId}:scores`, 0, 49, "WITHSCORES");
if (cached.length) return formatLeaderboard(cached);

// Fallback to DB if Redis is cold:
const scores = await prisma.contestSubmission.groupBy({
  by: ["user_id"],
  where: { contest_id: contestId },
  _sum: { score: true },
  orderBy: { _sum: { score: "desc" } },
  take: 50
});
```

**Score Update on Submission (Contest Module)**

```typescript
// When a user answers correctly in a contest:
await redis.zadd(`contest:${contestId}:scores`, score, userId.toString());
```

**Snapshot on Contest End (Cron or Event Trigger)**

```typescript
// When contest.status transitions to "ENDED":
const rankings = await redis.zrevrangeWithScores(`contest:${contestId}:scores`, 0, -1);

await prisma.leaderboardSnapshot.createMany({
  data: rankings.map((entry, index) => ({
    contest_id: contestId,
    user_id: parseInt(entry.value),
    rank: index + 1,
    total_score: entry.score
  }))
});

await redis.del(`contest:${contestId}:scores`);
```

---

### APIs to Build

```
GET /leaderboard/contest/:contestId/live      → Real-time (from Redis)
GET /leaderboard/contest/:contestId/final     → Post-contest snapshot (from PostgreSQL)
GET /leaderboard/all-time?syllabus_id=X       → All-time by syllabus (cached in Redis)
GET /leaderboard/my-rank?user_id=X            → User's rank across all-time stat
```

---

---

## 8. CONTEST SYSTEM

### Current Status

> The database schema is fully designed. `contests.routes.ts` exists at `apps/api/src/modules/contests/contests.routes.ts` but is empty. The frontend page at `apps/web/app/dashboard/contests/page.tsx` shows "Coming soon."

---

### Existing Tables That Support This Feature

```
Table: contests
- id           (Int, PK)
- syllabus_id  (Int, FK → syllabi)
- title        (String)
- start_time   (DateTime)
- end_time     (DateTime)
- status       (Enum: UPCOMING | LIVE | ENDED)

Table: contest_questions
- id           (Int, PK)
- contest_id   (Int, FK → contests)
- question_id  (Int, FK → questions)

Table: contest_submissions
- id           (Int, PK)
- contest_id   (Int, FK → contests)
- question_id  (Int, FK → questions)
- user_id      (Int, FK → users)
- answer_text  (Text)
- is_correct   (Boolean)
- score        (Int, default 0)
- submitted_at (DateTime)
@@index([contest_id, user_id])

Table: contest_votes
- id           (Int, PK)
- contest_id   (Int, FK → contests)
- chapter_id   (Int, FK → chapters)
- user_id      (Int, FK → users)
-- Users vote on which chapter the next contest should cover

Table: leaderboard_snapshots    (see Feature 7)
```

---

### Additional Tables Needed

**1. Contest time-limits per question (optional)**

If we want per-question time limits in a contest, add:
```sql
ALTER TABLE contest_questions ADD COLUMN time_limit_seconds INT DEFAULT 60;
```

**2. No other new tables needed.** The existing schema is comprehensive.

---

### Would We Use Redis for Contests?

**Yes — for two things:**

1. **Live score tracking** during a contest (same as Leaderboard feature above — Redis Sorted Sets)
2. **Active participant count** — Redis `INCR contest:{id}:participants` on join, `DECR` on disconnect (or use a Redis Set of active user IDs)

The contest questions list itself can be cached in Redis with a key like `contest:{id}:questions` (JSON, TTL = contest duration) to avoid repeated DB reads as hundreds of students load the same contest.

---

### How We Would Build It — Full Request Flow

#### Sub-feature A: Browse Upcoming Contests

**Frontend: `contests/page.tsx`**

```
GET /contests?status=UPCOMING&syllabus_id=1
→ contests.controller.ts → listContests()
→ contests.repository.ts → findContests()

prisma.contest.findMany({
  where: {
    status: "UPCOMING",
    ...(syllabus_id ? { syllabus_id } : {})
  },
  include: { syllabus: true },
  orderBy: { start_time: "asc" }
})
```

---

#### Sub-feature B: Vote for Next Contest Chapter

```typescript
POST /contests/:contestId/vote
body: { user_id, chapter_id }

→ contests.repository.ts → voteForChapter()

prisma.contestVote.upsert({
  where: { contest_id_user_id: { contest_id, user_id } },
  create: { contest_id, chapter_id, user_id },
  update: { chapter_id }   // user can change their vote
})
```

---

#### Sub-feature C: Join and Load Contest Questions

When a student opens a live contest:

```
GET /contests/:contestId/questions
→ contests.controller.ts → getContestQuestions()

// Check Redis cache first:
const cached = await redis.get(`contest:${contestId}:questions`);
if (cached) return JSON.parse(cached);

// Otherwise fetch from DB:
const questions = await prisma.contestQuestion.findMany({
  where: { contest_id: contestId },
  include: { question: { select: { id, question_text, mark_value, question_type_id } } }
});

// Cache for contest duration:
const ttl = Math.floor((contest.end_time - Date.now()) / 1000);
await redis.setex(`contest:${contestId}:questions`, ttl, JSON.stringify(questions));

return questions;
```

Note: Answer text is NOT included in this response — we never expose answers during a live contest.

---

#### Sub-feature D: Submit an Answer

```
POST /contests/:contestId/questions/:questionId/submit
body: { user_id, answer_text }
```

```typescript
// contests.service.ts
async submitAnswer({ contestId, questionId, userId, answerText }) {
  // 1. Check contest is still LIVE
  const contest = await prisma.contest.findUnique({ where: { id: contestId } });
  if (contest.status !== "LIVE") throw new Error("Contest is not live");

  // 2. Check not already submitted for this question
  const existing = await prisma.contestSubmission.findFirst({
    where: { contest_id: contestId, question_id: questionId, user_id: userId }
  });
  if (existing) throw new Error("Already submitted");

  // 3. Evaluate answer
  const question = await prisma.question.findUnique({ where: { id: questionId } });
  const isCorrect = evaluateAnswer(answerText, question);
  const score = isCorrect ? question.mark_value : 0;

  // 4. Save submission
  await prisma.contestSubmission.create({
    data: { contest_id: contestId, question_id: questionId, user_id: userId,
            answer_text: answerText, is_correct: isCorrect, score }
  });

  // 5. Update Redis leaderboard
  if (isCorrect) {
    await redis.zadd(`contest:${contestId}:scores`, { increment: true }, score, userId.toString());
  }

  return { is_correct: isCorrect, score };
}
```

---

#### Sub-feature E: Contest Ends — Generate Snapshot

This is triggered either by a cron job that polls for `end_time < now()` or by a scheduled task:

```typescript
// Cron: runs every minute
const endedContests = await prisma.contest.findMany({
  where: { status: "LIVE", end_time: { lt: new Date() } }
});

for (const contest of endedContests) {
  // 1. Mark contest as ENDED
  await prisma.contest.update({ where: { id: contest.id }, data: { status: "ENDED" } });

  // 2. Pull final scores from Redis
  const entries = await redis.zrevrangeWithScores(`contest:${contest.id}:scores`, 0, -1);

  // 3. Write leaderboard snapshot to PostgreSQL
  await prisma.leaderboardSnapshot.createMany({
    data: entries.map((e, i) => ({
      contest_id: contest.id,
      user_id: parseInt(e.value),
      rank: i + 1,
      total_score: e.score
    }))
  });

  // 4. Update user_overall_stats for all participants
  await updateUserStats(contest.id);

  // 5. Clean up Redis
  await redis.del(`contest:${contest.id}:scores`);
  await redis.del(`contest:${contest.id}:questions`);
}
```

---

### APIs to Build

```
GET    /contests                               → List (filter by status, syllabus)
POST   /contests                               → Create contest (admin)
GET    /contests/:id                           → Get contest details
GET    /contests/:id/questions                 → Load contest questions (no answers)
POST   /contests/:id/questions/:qId/submit     → Submit answer (evaluates + scores)
GET    /contests/:id/leaderboard               → Live leaderboard (from Redis)
POST   /contests/:id/vote                      → Vote for chapter preference
GET    /contests/:id/vote-results              → Tally of chapter votes
PATCH  /contests/:id/status                    → Transition UPCOMING → LIVE → ENDED (admin)
```

---

### Summary Table

| Sub-feature | Storage | Notes |
|-------------|---------|-------|
| Contest list / metadata | PostgreSQL | Simple query |
| Contest questions (during contest) | Redis (cached) | Never expose answers |
| Live score tracking | Redis Sorted Set | `ZADD` on every correct answer |
| Answer submission | PostgreSQL | Permanent record |
| Live leaderboard | Redis Sorted Set | `ZREVRANGE` |
| Final leaderboard | PostgreSQL (`leaderboard_snapshots`) | Written on contest end |
| Chapter voting | PostgreSQL | Upsert per user |
| User stats update | PostgreSQL (`user_overall_stats`) | Updated after contest ends |

---

*End of Feature Explanations*
