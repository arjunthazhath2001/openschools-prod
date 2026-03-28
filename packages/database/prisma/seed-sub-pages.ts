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
    content:          `## CBSE Class 12 Accountancy Syllabus 2025-26 (Subject Code 055)

**Theory: 80 Marks | 3 Hours**
**Project: 20 Marks**

### Marks Weightage

| Units | Marks |
|---|---|
| **Part A: Accounting for Partnership Firms and Companies** | |
| Unit 1: Accounting for Partnership Firms | 36 |
| Unit 2: Accounting for Companies | 24 |
| **Part A Total** | **60** |
| **Part B: Financial Statement Analysis** | |
| Unit 3: Analysis of Financial Statements | 12 |
| Unit 4: Cash Flow Statement | 8 |
| **Part B Total** | **20** |
| **Part C: Project Work** | **20** |
| **Grand Total** | **80** |

> Students may opt for **Part B: Computerised Accounting** (20 marks) instead of Financial Statement Analysis.

---

## Part A: Accounting for Partnership Firms and Companies

### Unit 1: Accounting for Partnership Firms

#### Partnership: Basic Concepts and Features

| Units/Topics | Learning Outcomes |
|---|---|
| • Partnership: features, Partnership Deed | • state the meaning of partnership, partnership firm and partnership deed |
| • Provisions of the Indian Partnership Act 1932 in the absence of partnership deed | • describe the characteristic features of partnership and the contents of partnership deed |
| • Fixed v/s fluctuating capital accounts. Preparation of Profit and Loss Appropriation account — division of profit among partners, guarantee of profits | • discuss the significance of provision of Partnership Act in the absence of partnership deed |
| • Past adjustments (relating to interest on capital, interest on drawing, salary and profit sharing ratio) | • differentiate between fixed and fluctuating capital, outline the process and develop the understanding and skill of preparation of Profit and Loss Appropriation Account |
| • Goodwill: meaning, nature, factors affecting and methods of valuation — average profit, super profit and capitalization | • develop the understanding and skill of preparation of profit and loss appropriation account involving guarantee of profits |
| | • develop the understanding and skill of making past adjustments |
| | • state the meaning, nature and factors affecting goodwill |
| | • develop the understanding and skill of valuation of goodwill using different methods |

**Note:** Interest on partner's loan is to be treated as a charge against profits. Goodwill: meaning, factors affecting, need for valuation, methods for calculation (average profits, super profits and capitalization), adjusted through partners capital/current account.

#### Reconstitution and Dissolution of Partnership Firms

| Units/Topics | Learning Outcomes |
|---|---|
| • Change in the Profit Sharing Ratio among the existing partners — sacrificing ratio, gaining ratio, accounting for revaluation of assets and reassessment of liabilities and treatment of reserves, accumulated profits and losses. Preparation of revaluation account and balance sheet | • state the meaning of sacrificing ratio, gaining ratio and the change in profit sharing ratio among existing partners |
| • Admission of a partner — effect of admission of a partner on change in the profit sharing ratio, treatment of goodwill (as per AS 26), treatment for revaluation of assets and reassessment of liabilities, treatment of reserves, accumulated profits and losses | • develop the understanding of accounting treatment of revaluation of assets and reassessment of liabilities and treatment of reserves and accumulated profits by preparing revaluation account and balance sheet |
| • Retirement and death of a partner: effect of retirement/death of a partner on change in profit sharing ratio, treatment of goodwill (as per AS 26), treatment for revaluation of assets and reassessment of liabilities, adjustment of accumulated profits, losses and reserves, adjustment of capital accounts and preparation of capital, current account and balance sheet. Preparation of loan account of the retiring partner | • explain the effect of change in profit sharing ratio on admission of a new partner |
| • Calculation of deceased partner's share of profit till the date of death. Preparation of deceased partner's capital account and his executor's account | • develop the understanding and skill of adjustment of capital accounts and preparation of capital, current account and balance sheet |
| • Dissolution of a partnership firm: meaning of dissolution of partnership and partnership firm, types of dissolution of a firm. Settlement of accounts — preparation of realization account, and other related accounts: capital accounts of partners and cash/bank a/c (excluding piecemeal distribution, sale to a company and insolvency of partner(s)) | • explain the effect of retirement/death of a partner on change in profit sharing ratio |
| | • develop the understanding of accounting treatment of goodwill, revaluation of assets and re-assessment of liabilities and adjustment of accumulated profits, losses and reserves on retirement/death of a partner and capital adjustment |
| | • develop the skill of calculation of deceased partner's share till the time of his death and prepare deceased partner's and executor's account |
| | • discuss the preparation of the capital accounts of the remaining partners and the balance sheet of the firm after retirement/death of a partner |
| | • understand the situations under which a partnership firm can be dissolved |
| | • develop the understanding of preparation of realisation account and other related accounts |

**Notes:**
1. If the realized value of tangible assets is not given it should be considered as realized at book value itself.
2. If the realized value of intangible assets is not given it should be considered as nil (zero value).
3. In case, the realization expenses are borne by a partner, clear indication should be given regarding the payment thereof.

---

### Unit 2: Accounting for Companies

#### Accounting for Share Capital

| Units/Topics | Learning Outcomes |
|---|---|
| • Features and types of companies | • state the meaning of share and share capital and differentiate between equity shares and preference shares and different types of share capital |
| • Share and share capital: nature and types | • understand the meaning of private placement of shares and Employee Stock Option Plan |
| • Accounting for share capital: issue and allotment of equity and preferences shares. Public subscription of shares — over subscription and under subscription of shares; issue at par and at premium, calls in advance and arrears (excluding interest), issue of shares for consideration other than cash | • explain the accounting treatment of share capital transactions regarding issue of shares |
| • Concept of Private Placement and Employee Stock Option Plan (ESOP), Sweat Equity | • develop the understanding of accounting treatment of forfeiture and re-issue of forfeited shares |
| • Accounting treatment of forfeiture and re-issue of shares | • describe the presentation of share capital in the balance sheet of the company as per schedule III part I of the Companies Act 2013 |
| • Disclosure of share capital in the Balance Sheet of a company | |

#### Accounting for Debentures

| Units/Topics | Learning Outcomes |
|---|---|
| • Debentures: Meaning, types, Issue of debentures at par, at a premium and at a discount. Issue of debentures for consideration other than cash; Issue of debentures with terms of redemption; debentures as collateral security — concept, interest on debentures (concept of TDS is excluded). Writing off discount/loss on issue of debentures | • explain the accounting treatment of different categories of transactions related to issue of debentures |
| | • develop the understanding and skill of writing of discount/loss on issue of debentures |
| | • understand the concept of collateral security and its presentation in balance sheet |
| | • develop the skill of calculating interest on debentures and its accounting treatment |
| | • state the meaning of redemption of debentures |

**Note:** Discount or loss on issue of debentures to be written off in the year debentures are allotted from Security Premium Reserve (if it exists) and then from Statement of Profit and Loss as Financial Cost (AS 16).

---

## Part B: Financial Statement Analysis

### Unit 3: Analysis of Financial Statements

#### Financial Statements of a Company: Structure and Format

| Units/Topics | Learning Outcomes |
|---|---|
| Meaning, Nature, Uses and importance of financial statements | • develop the understanding of major headings and sub-headings (as per Schedule III to the Companies Act, 2013) of balance sheet as per the prescribed norms/formats |
| Statement of Profit and Loss and Balance Sheet in prescribed form with major headings and sub headings (as per Schedule III to the Companies Act, 2013) | • state the meaning, objectives and limitations of financial statement analysis |
| **Note:** Exceptional items, extraordinary items and profit (loss) from discontinued operations are excluded | • discuss the meaning of different tools of 'financial statements analysis' |

#### Tools for Financial Statement Analysis and Accounting Ratios

| Units/Topics | Learning Outcomes |
|---|---|
| • **Financial Statement Analysis:** Meaning, Significance, Objectives, importance and limitations | • develop the skill of preparation of comparative and common size statement, understand their uses and difference between the two |
| • **Tools for Financial Statement Analysis:** Comparative statements, common size statements, Ratio analysis, Cash flow analysis | • state the meaning, objectives and significance of different types of ratios |
| • **Accounting Ratios:** Meaning, Objectives, Advantages, classification and computation | • develop the understanding of computation of current ratio and quick ratio |
| • **Liquidity Ratios:** Current ratio and Quick ratio | • develop the skill of computation of debt equity ratio, total asset to debt ratio, proprietary ratio and interest coverage ratio |
| • **Solvency Ratios:** Debt to Equity Ratio, Total Asset to Debt Ratio, Proprietary Ratio and Interest Coverage Ratio. Debt to Capital Employed Ratio | • develop the skill of computation of inventory turnover ratio, trade receivables and trade payables ratio and working capital turnover ratio and others |
| • **Activity Ratios:** Inventory Turnover Ratio, Trade Receivables Turnover Ratio, Trade Payables Turnover Ratio, Fixed Asset Turnover Ratio, Net Asset Turnover Ratio and Working Capital Turnover Ratio | • develop the skill of computation of gross profit ratio, operating ratio, operating profit ratio, net profit ratio and return on investment |
| • **Profitability Ratios:** Gross Profit Ratio, Operating Ratio, Operating Profit Ratio, Net Profit Ratio and Return on Investment | |

**Note:** Net Profit Ratio is to be calculated on the basis of profit before and after tax.

---

### Unit 4: Cash Flow Statement

#### Preparation of Cash Flow Statement (Indirect Method as per AS 3)

| Units/Topics | Learning Outcomes |
|---|---|
| • Meaning, objectives, Benefits, Cash and Cash Equivalents, Classification of Activities and preparation (as per AS 3 (Revised)) (Indirect Method only) | • state the meaning and objectives of cash flow statement |
| | • develop the understanding of preparation of Cash Flow Statement using indirect method as per AS 3 with given adjustments |

**Notes:**
1. Adjustments relating to depreciation and amortization, profit or loss on sale of assets including investments, dividend (both final and interim) and tax.
2. Bank overdraft and cash credit to be treated as short term borrowings.
3. Current Investments to be taken as Marketable securities unless otherwise specified.

**Note:** Previous years' Proposed Dividend to be given effect, as prescribed in AS-4, Events occurring after the Balance Sheet date. Current years' Proposed Dividend will be accounted for in the next year after it is declared by the shareholders.

---

## Part C: Project Work

One specific project based on financial statement analysis of a company covering any two aspects from the following:

1. Comparative and common size financial statements
2. Accounting Ratios
3. Segment Reports
4. Cash Flow Statements

**Project File: 12 Marks | Viva Voce: 8 Marks**

---

## Part B (Alternative): Computerised Accounting

### Unit 4: Computerised Accounting

#### Overview of Computerised Accounting System

- Introduction: Application in Accounting
- Features of Computerised Accounting System
- Structure of CAS
- Software Packages: Generic; Specific; Tailored

#### Accounting Application of Electronic Spreadsheet

- Concept of electronic spreadsheet
- Features offered by electronic spreadsheet
- Application in generating accounting information — bank reconciliation statement; asset accounting; loan repayment of loan schedule, ratio analysis
- Data representation — graphs, charts and diagrams

#### Using Computerized Accounting System

- Steps in installation of CAS, codification and Hierarchy of account heads, creation of accounts
- Data: Entry, validation and verification
- Adjusting entries, preparation of balance sheet, profit and loss account with closing entries and opening entries
- Need and security features of the system

**Practical File: 12 Marks | Viva Voce: 8 Marks**

---

## Prescribed Books

| Book | Class | Publisher |
|---|---|---|
| Financial Accounting -I | Class XI | NCERT Publication |
| Accountancy -II | Class XI | NCERT Publication |
| Accountancy -I | Class XII | NCERT Publication |
| Accountancy -II | Class XII | NCERT Publication |
| Accountancy – Computerised Accounting System | Class XII | NCERT Publication |

---

## Suggested Question Paper Design

**Theory: 80 Marks | 3 Hours | Project: 20 Marks**

| S.N. | Typology of Questions | Marks | Percentage |
|---|---|---|---|
| 1 | **Remembering and Understanding:** Exhibit memory of previously learned material by recalling facts, terms, basic concepts, and answers. Demonstrate understanding of facts and ideas by organizing, comparing, translating, interpreting, giving descriptions, and stating main ideas | 32 | 40% |
| 3 | **Applying:** Solve problems to new situations by applying acquired knowledge, facts, techniques and rules in a different way | 24 | 30% |
| 4 | **Analysing, Evaluating and Creating:** Examine and break information into parts by identifying motives or causes. Make inferences and find evidence to support generalizations. Present and defend opinions by making judgments about information, validity of ideas, or quality of work based on a set of criteria. Compile information together in a different way by combining elements in a new pattern or proposing alternative solutions | 24 | 30% |
| | **TOTAL** | **80** | **100%** |`,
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

const WEB_URL = process.env.NEXT_PUBLIC_WEB_URL ?? "https://openschools.space";

async function revalidatePaths(paths: string[]) {
  try {
    const res = await fetch(`${WEB_URL}/api/revalidate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paths }),
    });
    if (res.ok) {
      console.log(`  🔄  Revalidated ${paths.length} path(s)`);
    } else {
      console.warn(`  ⚠️   Revalidate returned ${res.status}`);
    }
  } catch (e) {
    console.warn("  ⚠️   Could not reach revalidation endpoint:", e);
  }
}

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

  let upserted = 0;
  const changedPaths: string[] = [];

  for (const page of SUB_PAGES) {
    await prisma.syllabusSubPage.upsert({
      where: { syllabus_id_slug: { syllabus_id: syllabus.id, slug: page.slug } },
      create: {
        syllabus_id:      syllabus.id,
        slug:             page.slug,
        page_type:        page.page_type,
        sort_order:       page.sort_order,
        title:            page.title,
        meta_title:       page.meta_title,
        meta_description: page.meta_description,
        content:          page.content,
      },
      update: {
        page_type:        page.page_type,
        sort_order:       page.sort_order,
        title:            page.title,
        meta_title:       page.meta_title,
        meta_description: page.meta_description,
        content:          page.content,
      },
    });

    console.log(`  ✅  Upserted "${page.slug}"`);
    changedPaths.push(`/school/cbse/class-12/accountancy/${page.slug}`);
    upserted++;
  }

  console.log(`\nDone — ${upserted} upserted.`);

  if (changedPaths.length > 0) {
    await revalidatePaths(changedPaths);
  }
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect?.());
