/**
 * Seed: CBSE Class 12 Accountancy — SEO sub-pages
 * Run: cd packages/database && npx tsx prisma/seed-sub-pages.ts
 */
import { prisma } from "../src/index.js";


const SUB_PAGES = [
  // ─── Hub / overview pages ──────────────────────────────────────────────────
  {
    slug:             "syllabus",
    page_type:        "syllabus",
    sort_order:       1,
    title:            "CBSE Class 12 Accountancy Syllabus 2025-26",
    meta_title:       "CBSE Class 12 Accountancy Syllabus 2025-26 | Chapters & Marks Weightage",
    meta_description: "Complete CBSE Class 12 Accountancy syllabus 2025-26 with unit-wise marks weightage, deleted topics, and chapter breakdown. Updated for current session.",
    content:          `## CBSE Class 12 Accountancy Syllabus 2025-26\n\nThe CBSE Class 12 Accountancy syllabus is divided into two parts: **Part A – Accounting for Not-for-Profit Organisations and Partnership Firms** (60 marks) and **Part B – Company Accounts and Analysis of Financial Statements** (40 marks).\n\n### Marks Weightage\n\n| Unit | Topics | Marks |\n|---|---|---|\n| Unit 1 | Accounting for Not-for-Profit Organisations | 10 |\n| Unit 2 | Accounting for Partnership Firms | 30 |\n| Unit 3 | Accounting for Companies | 20 |\n| Unit 4 | Analysis of Financial Statements | 20 |\n| **Total** | | **80** |\n\n> 20 marks are allotted to the internal assessment / project work.\n\n### Part A — Partnership Accounts (60 marks)\n- Not-for-Profit Organisations\n- Fundamentals of Partnership\n- Change in Profit Sharing Ratio\n- Admission of a Partner\n- Retirement and Death of a Partner\n- Dissolution of Partnership Firm\n\n### Part B — Company Accounts (40 marks)\n- Share Capital\n- Issue and Redemption of Debentures\n- Financial Statements of a Company\n- Analysis of Financial Statements\n- Accounting Ratios\n- Cash Flow Statement`,
  },
  {
    slug:             "chapters",
    page_type:        "chapters",
    sort_order:       2,
    title:            "CBSE Class 12 Accountancy Chapters",
    meta_title:       "CBSE Class 12 Accountancy All Chapters 2025-26 | Chapter-wise Summary",
    meta_description: "All chapters of CBSE Class 12 Accountancy with key concepts, formulas, and important topics. Covers both Part A (Partnership) and Part B (Company Accounts).",
    content:          `## CBSE Class 12 Accountancy — Chapter List\n\n### Part A — Accounting for Partnership Firms & NPO\n\n**Chapter 1: Accounting for Not-for-Profit Organisations**\nReceipts and Payments Account, Income and Expenditure Account, Balance Sheet of NPOs.\n\n**Chapter 2: Accounting for Partnership — Fundamentals**\nPartnership deed, capital accounts (fixed vs fluctuating), profit/loss appropriation.\n\n**Chapter 3: Change in Profit Sharing Ratio**\nSacrificing ratio, gaining ratio, goodwill treatment, revaluation of assets and liabilities.\n\n**Chapter 4: Admission of a Partner**\nNew profit sharing ratio, goodwill valuation (Average Profit, Super Profit, Capitalisation), revaluation account.\n\n**Chapter 5: Retirement and Death of a Partner**\nGaining ratio, treatment of goodwill, joint life policy, executor's account.\n\n**Chapter 6: Dissolution of Partnership Firm**\nRealisation account, piecemeal distribution, insolvency of a partner (Garner vs Murray rule).\n\n### Part B — Company Accounts & Financial Analysis\n\n**Chapter 7: Share Capital**\nTypes of shares, issue at par/premium/discount, forfeiture and reissue.\n\n**Chapter 8: Issue and Redemption of Debentures**\nTypes of debentures, issue for cash/consideration, methods of redemption.\n\n**Chapter 9: Financial Statements of a Company**\nBalance Sheet (Schedule III), Statement of Profit and Loss.\n\n**Chapter 10: Analysis of Financial Statements**\nComparative statements, common-size statements, limitations.\n\n**Chapter 11: Accounting Ratios**\nLiquidity, solvency, activity, and profitability ratios.\n\n**Chapter 12: Cash Flow Statement**\nOperating, investing, and financing activities (AS-3 / Ind AS-7).`,
  },
  {
    slug:             "important-questions",
    page_type:        "important-questions",
    sort_order:       3,
    title:            "CBSE Class 12 Accountancy Important Questions 2025-26",
    meta_title:       "CBSE Class 12 Accountancy Important Questions 2025-26 | Chapter-wise",
    meta_description: "Most important questions for CBSE Class 12 Accountancy 2025-26. Includes 3-mark, 5-mark, and 6-mark questions chapter-wise — Partnership, NPO, Company Accounts.",
    content:          `## Important Questions — CBSE Class 12 Accountancy\n\nThese questions are based on the previous 10 years of CBSE board exam papers and are most likely to appear in the 2025-26 exam.\n\n### Partnership Accounts (Most Important)\n- Prepare Profit and Loss Appropriation Account when interest on capital, salary, and commission are allowed.\n- A and B are partners sharing profits 3:2. C is admitted for 1/5 share. Calculate new ratio and sacrificing ratio.\n- Partners decide to change profit sharing ratio. Calculate gaining ratio, sacrificing ratio, and treat goodwill.\n- Prepare Realisation Account on dissolution of a firm.\n- Calculate goodwill using Super Profit method and Average Profit method.\n\n### Not-for-Profit Organisations\n- Prepare Income and Expenditure Account and Balance Sheet from Receipts and Payments Account.\n- Treatment of subscription, legacy, life membership fees.\n\n### Company Accounts\n- Issue of shares at premium — journal entries and Balance Sheet presentation.\n- Forfeiture and reissue of shares — complete journal entries.\n- Redemption of debentures out of profits — journal entries.\n\n### Financial Analysis\n- Calculate Current Ratio, Quick Ratio, Debt-Equity Ratio, Gross Profit Ratio, Net Profit Ratio.\n- Prepare Cash Flow Statement from given Balance Sheets.\n- Prepare Comparative Balance Sheet and Common Size Statement.`,
  },
  {
    slug:             "revision-notes",
    page_type:        "revision-notes",
    sort_order:       4,
    title:            "CBSE Class 12 Accountancy Revision Notes",
    meta_title:       "CBSE Class 12 Accountancy Revision Notes 2025-26 | Chapter-wise Short Notes",
    meta_description: "Concise revision notes for CBSE Class 12 Accountancy covering all chapters. Includes key formulas, journal entry formats, and quick revision points for board exams.",
    content:          `## CBSE Class 12 Accountancy — Quick Revision Notes\n\n### Key Formulas\n\n**Goodwill Valuation**\n- Average Profit Method: Goodwill = Average Profit × Number of Years' Purchase\n- Super Profit Method: Goodwill = Super Profit × Number of Years' Purchase\n- Super Profit = Actual Average Profit − Normal Profit\n- Capitalisation Method: Goodwill = (Super Profit / Normal Rate of Return) × 100\n\n**Partnership Ratios**\n- Sacrificing Ratio = Old Ratio − New Ratio\n- Gaining Ratio = New Ratio − Old Ratio\n\n**Accounting Ratios**\n- Current Ratio = Current Assets / Current Liabilities\n- Quick Ratio = Quick Assets / Current Liabilities\n- Debt-Equity Ratio = Long-term Debt / Shareholders' Funds\n- Gross Profit Ratio = (Gross Profit / Net Sales) × 100\n- Net Profit Ratio = (Net Profit after Tax / Net Sales) × 100\n- Return on Investment = (Net Profit after Tax / Capital Employed) × 100\n- Working Capital Turnover = Net Sales / Working Capital\n\n### Journal Entry Formats\n\n**Goodwill raised on admission:**\n> Goodwill A/c Dr. (full value)\n> To Old Partners' Capital A/c (in old ratio)\n\n**Goodwill written off:**\n> All Partners' Capital A/c Dr. (new ratio)\n> To Goodwill A/c\n\n**Realisation Account (Dissolution):**\n1. Dr. all assets (book value) → Cr. Realisation A/c\n2. Dr. all liabilities → Cr. Realisation A/c (extinguished)\n3. Dr. Cash → Cr. Realisation A/c (assets realised)\n4. Dr. Realisation A/c → Cr. Cash (liabilities paid)\n5. Profit/Loss on Realisation transferred to Partners' Capital A/c`,
  },
  {
    slug:             "previous-year-papers",
    page_type:        "previous-year-papers",
    sort_order:       5,
    title:            "CBSE Class 12 Accountancy Previous Year Question Papers",
    meta_title:       "CBSE Class 12 Accountancy Previous Year Papers 2012–2025 | Free PDF",
    meta_description: "Download CBSE Class 12 Accountancy previous year question papers from 2012 to 2025 with solutions and marking scheme. Best resource for board exam preparation.",
    content:          `## CBSE Class 12 Accountancy — Previous Year Papers\n\nSolving previous year question papers is the single most effective strategy for CBSE board exam preparation. Each paper below comes with the official CBSE marking scheme.\n\n### Why Solve Previous Year Papers?\n- Understand the exact question pattern and marks distribution\n- Identify high-frequency topics (Goodwill, Partnership, Cash Flow Statement repeat every year)\n- Practice time management — 3 hours for 80 marks\n- Understand the level of detail expected in answers\n\n### High-Frequency Topics (Appear Every Year)\n| Topic | Average Marks |\n|---|---|\n| Partnership — Admission/Retirement | 16–20 |\n| Not-for-Profit Organisations | 8–10 |\n| Cash Flow Statement | 8 |\n| Accounting Ratios | 6–8 |\n| Share Capital | 6–8 |\n\n### Paper Pattern (2025-26)\n- Section A: Objective / MCQ — 20 marks\n- Section B: Short Answer — 16 marks\n- Section C: Long Answer — 44 marks\n- **Total: 80 marks** (3 hours)`,
  },
  {
    slug:             "sample-papers",
    page_type:        "sample-papers",
    sort_order:       6,
    title:            "CBSE Class 12 Accountancy Sample Papers 2025-26",
    meta_title:       "CBSE Class 12 Accountancy Sample Paper 2025-26 | CBSE Official + Mock Papers",
    meta_description: "CBSE Class 12 Accountancy sample paper 2025-26 with marking scheme. Download the official CBSE sample paper and practice mock tests for board exam preparation.",
    content:          `## CBSE Class 12 Accountancy Sample Papers 2025-26\n\n### About the CBSE Sample Paper\nCBSE releases the official sample paper for Class 12 Accountancy every year in September/October. It reflects the exact pattern, difficulty level, and marking scheme of the actual board exam.\n\n### Pattern of the Sample Paper (2025-26)\n| Section | Type | Marks |\n|---|---|---|\n| A | MCQ / Assertion-Reasoning | 20 |\n| B | Short Answer (2–3 marks) | 16 |\n| C | Long Answer (4–6 marks) | 44 |\n| **Total** | | **80** |\n\n### Tips for Using Sample Papers\n1. Attempt each paper under strict exam conditions (3 hours, no breaks)\n2. Use the official marking scheme to self-evaluate — do not mark yourself generously\n3. Track which chapters cause errors — revise those specifically\n4. Re-attempt the same paper 2 weeks later to test retention`,
  },
  {
    slug:             "ncert-solutions",
    page_type:        "ncert-solutions",
    sort_order:       7,
    title:            "NCERT Solutions for Class 12 Accountancy",
    meta_title:       "NCERT Solutions Class 12 Accountancy 2025-26 | All Chapters Free",
    meta_description: "Free NCERT solutions for Class 12 Accountancy — all chapters of Part 1 and Part 2. Step-by-step solutions to every exercise question in the NCERT textbook.",
    content:          `## NCERT Solutions — Class 12 Accountancy\n\nNCERT textbook solutions are the foundation of CBSE board exam preparation. CBSE questions are directly based on or derived from NCERT exercises.\n\n### Books Covered\n- **Accountancy Part 1** — Not-for-Profit Organisations and Partnership Firms\n- **Accountancy Part 2** — Company Accounts and Analysis of Financial Statements\n\n### Why NCERT First?\n- 60–70% of board exam questions are directly from NCERT exercises\n- CBSE marking scheme follows NCERT solution format\n- Once NCERT is complete, T.S. Grewal adds extra practice\n\n### Part 1 Chapters\n1. Accounting for Not-for-Profit Organisations\n2. Accounting for Partnership — Fundamentals\n3. Reconstitution of Partnership — Change in Profit Sharing Ratio\n4. Reconstitution — Admission of a Partner\n5. Reconstitution — Retirement and Death of a Partner\n6. Dissolution of Partnership Firm\n\n### Part 2 Chapters\n1. Accounting for Share Capital\n2. Issue and Redemption of Debentures\n3. Financial Statements of a Company\n4. Analysis of Financial Statements\n5. Accounting Ratios\n6. Cash Flow Statement`,
  },
  {
    slug:             "ts-grewal-solutions",
    page_type:        "author-solutions",
    sort_order:       8,
    title:            "T.S. Grewal Solutions Class 12 Accountancy",
    meta_title:       "T.S. Grewal Class 12 Accountancy Solutions 2025-26 | All Chapters",
    meta_description: "Step-by-step T.S. Grewal solutions for Class 12 Accountancy — Volume 1 and Volume 2. All chapters solved with journal entries, accounts, and balance sheets.",
    content:          `## T.S. Grewal Class 12 Accountancy Solutions\n\nT.S. Grewal's Double Entry Book Keeping is the most widely used reference book for CBSE Class 12 Accountancy. It contains far more practice problems than NCERT, covering every type of question that appears in board exams.\n\n### Volume 1 — Accounting for Partnership Firms & NPO\n- Chapter 1: Accounting for Not-for-Profit Organisations\n- Chapter 2: Accounting for Partnership — Fundamentals\n- Chapter 3: Goodwill — Nature and Valuation\n- Chapter 4: Change in Profit Sharing Ratio\n- Chapter 5: Admission of a Partner\n- Chapter 6: Retirement and Death of a Partner\n- Chapter 7: Dissolution of Partnership Firm\n\n### Volume 2 — Company Accounts & Financial Analysis\n- Chapter 1: Share Capital\n- Chapter 2: Issue and Redemption of Debentures\n- Chapter 3: Financial Statements of a Company\n- Chapter 4: Financial Statement Analysis\n- Chapter 5: Accounting Ratios\n- Chapter 6: Cash Flow Statement\n\n### How to Use T.S. Grewal Effectively\n1. Solve NCERT exercises first — T.S. Grewal is a supplement, not a replacement\n2. For each chapter, solve all Illustration (worked examples) before attempting exercises\n3. Pay attention to the format of accounts — CBSE deducts marks for incorrect format\n4. Cash Flow Statement and Ratio Analysis need formula memorisation first`,
  },
  {
    slug:             "dk-goel-solutions",
    page_type:        "author-solutions",
    sort_order:       9,
    title:            "D.K. Goel Solutions Class 12 Accountancy",
    meta_title:       "D.K. Goel Class 12 Accountancy Solutions 2025-26 | All Chapters",
    meta_description: "Complete D.K. Goel solutions for Class 12 Accountancy Volume 1 and Volume 2. Solved exercises with full working notes for CBSE board exam preparation.",
    content:          `## D.K. Goel Class 12 Accountancy Solutions\n\nD.K. Goel's Accountancy is an alternative to T.S. Grewal, widely used in CBSE schools. It is known for its clear explanations and comprehensive practice sets.\n\n### Volume 1 — Partnership Accounts\n- Chapter 1: Partnership — Fundamental Concepts\n- Chapter 2: Goodwill\n- Chapter 3: Reconstitution — Change in Profit Sharing Ratio\n- Chapter 4: Reconstitution — Admission of a Partner\n- Chapter 5: Reconstitution — Retirement/Death of a Partner\n- Chapter 6: Dissolution of a Partnership Firm\n\n### Volume 2 — Company Accounts & Financial Statements\n- Chapter 1: Company Accounts — Share Capital\n- Chapter 2: Issue of Debentures\n- Chapter 3: Redemption of Debentures\n- Chapter 4: Financial Statements of a Company\n- Chapter 5: Tools of Financial Analysis\n- Chapter 6: Accounting Ratios\n\n### D.K. Goel vs T.S. Grewal\n| Aspect | D.K. Goel | T.S. Grewal |\n|---|---|---|\n| Explanation depth | More detailed | More concise |\n| Practice problems | Moderate | Extensive |\n| Board alignment | High | Very high |\n| Difficulty | Moderate | Moderate–High |`,
  },
];

async function main() {
  // Find CBSE Class 12 Accountancy syllabus
  const syllabus = await prisma.syllabus.findFirst({
    where: {
      board:   { slug: "cbse" },
      grade:   { slug: "class-12" },
      subject: { slug: "accountancy" },
    },
    select: { id: true, title: true },
  });

  if (!syllabus) {
    console.error("❌  Could not find CBSE Class 12 Accountancy syllabus. Check that the slugs match.");
    process.exit(1);
  }

  console.log(`✅  Found syllabus: "${syllabus.title}" (id=${syllabus.id})`);

  let inserted = 0;
  let skipped  = 0;

  for (const page of SUB_PAGES) {
    const existing = await prisma.syllabusSubPage.findUnique({
      where: { syllabus_id_slug: { syllabus_id: syllabus.id, slug: page.slug } },
    });

    if (existing) {
      console.log(`  ⏭   Skipping "${page.slug}" (already exists)`);
      skipped++;
      continue;
    }

    await prisma.syllabusSubPage.create({
      data: {
        syllabus_id:      syllabus.id,
        slug:             page.slug,
        page_type:        page.page_type,
        sort_order:       page.sort_order,
        title:            page.title,
        meta_title:       page.meta_title,
        meta_description: page.meta_description,
        content:          page.content,
      },
    });

    console.log(`  ✅  Created "${page.slug}"`);
    inserted++;
  }

  console.log(`\nDone — ${inserted} inserted, ${skipped} skipped.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect?.());
