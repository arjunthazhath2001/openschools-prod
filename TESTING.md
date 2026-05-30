# Testing Guide — OpenSchools API

This document explains how testing works in this project: what tools we use,
why we chose them, how the tests are organised, and how to run them.

---

## Why we write tests

Before we talk about tools, it helps to understand *why* tests exist.

Imagine you have a machine that sorts letters by city. It works today. A month
later a colleague changes how the machine reads addresses — and suddenly letters
going to "Mumbai" end up in "Chennai". Nobody notices for days. Tests are the
automated equivalent of a checklist that runs every single time something
changes — catching that broken letter sorter the moment it breaks, not a week
later in production.

---

## The three levels of testing

Think of it like building a car:

| Level | Analogy | What we test |
|---|---|---|
| **Unit** | Test a single bolt in isolation | One function or class, no database, no network |
| **Integration** | Test a door — hinges, handle, lock — together | An HTTP endpoint from request to response |
| **End-to-End (E2E)** | Drive the whole car on a road | A real user flow through the browser |

This project currently has **Unit** and **Integration** tests.  E2E tests
(using Playwright, which is already installed at the root) are a future step.

---

## Tools we chose

### Why NOT Pytest?

Pytest is a fantastic tool — but it runs Python code.  This API is written in
**TypeScript** and runs on **Node.js**.  We need a JavaScript/TypeScript test
runner.

### Vitest

**Vitest** is effectively the TypeScript/Node equivalent of Pytest.

| Pytest concept | Vitest equivalent |
|---|---|
| `def test_something():` | `it("does something", () => { ... })` |
| `assert result == 42` | `expect(result).toBe(42)` |
| `@pytest.fixture` | `beforeEach(() => { ... })` |
| `unittest.mock.patch` | `vi.mock(...)` |
| `pytest.raises(ValueError)` | `expect(fn()).rejects.toThrow(...)` |
| `pytest -v` | `vitest run` |

Vitest was already installed in `apps/api` as a dev dependency.  No extra
installation is needed.

### Supertest

**Supertest** is a library that lets you send fake HTTP requests to an Express
app *without* starting a real server on a real port.

Think of it as a robot that pushes your door and checks whether it opens
correctly — without you needing the house to be built or the lights to be on.

```
supertest → [your Express app] → route → controller → (mocked) service → response
```

Supertest was already installed in `apps/api` as a dev dependency.

---

## How mocking works

"Mocking" means replacing a real dependency with a fake one for the duration of
a test.

**Why?**
- Unit tests should be fast and deterministic.  Hitting a real database adds
  latency and means tests can fail simply because the database is unreachable.
- We want to test *our logic*, not whether Prisma or Redis are working (those
  have their own tests).

**The mental model:**

```
Real code:    service → repository → Prisma → PostgreSQL
Test code:    service → (fake repository returning { id: 1, name: "India" })
```

In Vitest, `vi.mock("./some-module.js")` replaces the entire module with a
version where every function is a `vi.fn()` — a fake function you can
control and inspect.

```typescript
vi.mock("./geography.repository.js", () => ({
  geographyRepository: {
    createCountry: vi.fn(),   // does nothing by default
  },
}));

// In a test, tell the fake what to return:
vi.mocked(geographyRepository.createCountry)
  .mockResolvedValueOnce({ id: 1, name: "India" });
```

---

## File structure

```
apps/api/
├── vitest.config.ts                        ← Vitest configuration
└── src/
    └── __tests__/
        ├── unit/
        │   ├── geography.service.test.ts   ← Unit: geography business logic
        │   └── institutions.service.test.ts← Unit: institutions + fuzzy matching
        └── integration/
            ├── geography.routes.test.ts    ← Integration: HTTP layer for /geography
            └── institutions.routes.test.ts ← Integration: HTTP layer for /institutions
```

---

## What each test file covers

### `unit/geography.service.test.ts`

Tests the **geography service layer** — the pure business logic — with the
repository (database layer) mocked out.

**Covered behaviours:**
- `createCountry("")` throws `"Name required"` (empty input guard)
- `createCountry("  India  ")` trims whitespace before saving
- `updateCountry(id, { is_active: false })` cascades deactivation to all states
  and districts under that country
- `updateCountry(id, { name: "Bharat" })` does *not* cascade (only a rename)
- `updateState(id, { is_active: false })` cascades to all districts under that state
- `searchPublicSchools("a")` returns `[]` immediately without touching the DB
  (minimum 2-character guard)

### `unit/institutions.service.test.ts`

Tests the **institutions service layer**, including the fuzzy-matching logic
(Levenshtein distance algorithm) used in bulk school upload.

**Covered behaviours:**
- `createBoard("")` throws `"Name required"`
- `suggestSchool('<script>Alert</script>', ...)` strips HTML-injection characters
- `bulkUploadSchools([])` returns zeroed stats without hitting the database
- Rows with an empty school name are skipped
- A board name with a 1-character typo (`"CBSEE"` → `"CBSE"`) is matched via
  fuzzy lookup (edit distance 1 ≤ threshold 2)
- A completely different name (`"IB"` vs `"CBSE"`) fails to match (edit distance
  3 > threshold 2) and is recorded as an error
- A school that already exists in the database is counted as skipped, not inserted

#### What is Levenshtein distance?

It counts the minimum number of single-character edits (insert, delete,
substitute) needed to turn one word into another.

```
"CBSE"  →  "CBSEE"  :  add one 'E'  →  distance = 1  ✅ fuzzy match (≤ 2)
"CBSE"  →  "IB"     :  many edits   →  distance = 3  ❌ no match   (> 2)
```

The service allows a tolerance of 2 so that small typos in school data uploads
are still matched to the correct board or district.

### `integration/geography.routes.test.ts`

Tests the **HTTP layer** — routing, Zod request validation, status codes, and
response shape — for the `/geography` route group.  The geography service is
mocked; only the HTTP plumbing is being tested here.

**Covered scenarios:**
- `GET /geography/countries` → `200` with an array
- `GET /geography/public/countries` → `200` with active-only countries
- `POST /geography/countries` with `{ name: "Germany" }` → `201`
- `POST /geography/countries` with missing `name` → `500` (Zod validation error
  propagates to the global error handler; no dedicated 400 middleware exists)
- `POST /geography/countries` with `name: "A"` (too short) → `500`
- `PATCH /geography/countries/abc` (non-numeric `:id`) → `500`
- `GET /geography/states?country_id=abc` → `500`
- `GET /geography/public/schools?search=ABC` → `200` with results

> **Note on validation errors returning 500:**  A production best-practice is to
> add middleware that catches `ZodError` specifically and returns `400 Bad Request`
> with a structured error body.  The current app lacks this middleware; the tests
> document the real behaviour so any future middleware addition is automatically
> verified.

### `integration/institutions.routes.test.ts`

Tests the **HTTP layer** for the `/institutions` route group.

**Covered scenarios:**
- `GET /institutions/boards` → `200`
- `POST /institutions/boards` with valid name → `201`
- `POST /institutions/boards` with no body → `500` (Zod)
- `GET /institutions/grades` → `200`
- `GET /institutions/schools/pending` → `200`
- `PATCH /institutions/schools/50/approve` → `200`
- `PATCH /institutions/schools/0/approve` → `400` (manual guard in controller)
- `POST /institutions/public/schools/suggest` valid → `201`
- `POST /institutions/public/schools/suggest` missing `name` → `400`
- `POST /institutions/public/schools/suggest` missing `board_id` → `400`
- `GET /institutions/public/boards` → `200`
- `GET /institutions/public/schools` → `200`

---

## How to run tests

All commands are run from inside `apps/api/`.

```bash
# Run once and exit (CI-style)
pnpm test

# Run in watch mode (re-runs on file save, great during development)
pnpm test:watch
```

Or from the monorepo root:

```bash
cd apps/api && pnpm test
```

---

## Key concepts — interview cheat sheet

**Unit test** — tests a single function/class in complete isolation.  Fast,
deterministic, no I/O.  If this test fails, you know *exactly* which function
is broken.

**Integration test** — tests how multiple components work together (e.g. HTTP
request → router → controller → service).  Slightly slower, but catches
wiring bugs that unit tests cannot.

**End-to-End (E2E) test** — tests the full system from a real browser.  Slowest
but most realistic.  Playwright (already installed at the monorepo root) is the
tool we'd use.

**Mock / Stub** — a fake replacement for a real dependency.  A mock lets you
control what a function returns and verify it was called with the right arguments.

**`vi.mock()`** — Vitest's module-level mock.  Intercepts *all* imports of a
given module, replacing them with fake implementations you control.

**`vi.hoisted()`** — creates variables *before* imports are processed, so they
can be safely referenced inside `vi.mock()` factory functions.

**`beforeEach(() => vi.clearAllMocks())`** — resets all mock call counts and
return values before every test so tests don't bleed state into each other.

**`expect(fn()).rejects.toThrow("msg")`** — asserts that an async function
throws a specific error.  Equivalent to `with pytest.raises(ValueError)`.

**`mockResolvedValueOnce(value)`** — makes a mock async function return a
specific value *once*, then go back to its default (nothing) on the next call.

**Supertest** — fires HTTP requests directly into an Express `app` object
without binding to a port.  `request(app).get("/path")` returns the response
for inspection.

---

## What we do NOT test (and why)

| What | Reason |
|---|---|
| The Prisma ORM itself | Prisma has its own tests; we trust it |
| Redis cache reads/writes | An external service; we only test our logic around it |
| Clerk authentication | Third-party service; tested in Clerk's own SDK |
| The bulk-upload file parsing (XLSX) | XLSX library is third-party; we test the business logic that comes after parsing |

The rule of thumb: **test your code, not your dependencies.**
