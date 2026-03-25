/**
 * Seed: TS Grewal Class 12 Accountancy — chapter-level sub-pages
 * Run: cd packages/database && npx tsx prisma/seed-ts-grewal-chapters.ts
 */
import { prisma } from "../src/index.js";

const CHAPTERS = [
  {
    slug:             "ts-grewal-ch-1-not-for-profit",
    page_type:        "author-solutions",
    sort_order:       10,
    title:            "TS Grewal Class 12 Chapter 1 — Not-for-Profit Organisations Solutions (2025-26)",
    meta_title:       "TS Grewal Class 12 Accountancy Chapter 1 Solutions 2025-26 | Not-for-Profit Organisations",
    meta_description: "Step-by-step solutions to all questions in TS Grewal Class 12 Accountancy Chapter 1 — Not-for-Profit Organisations. Updated for 2025-26 CBSE board exam.",
    content:          "## TS Grewal Class 12 — Chapter 1: Not-for-Profit Organisations\n\nThis chapter covers the preparation of Receipts and Payments Account, Income and Expenditure Account, and Balance Sheet for Not-for-Profit Organisations (NPOs).\n\n### Key Concepts\n- Receipts and Payments Account: Summary of cash transactions\n- Income and Expenditure Account: Similar to Profit and Loss Account for NPOs\n- Treatment of subscriptions, life membership fees, entrance fees, legacies\n- Distinction between capital and revenue items for NPOs\n\nSelect a question below to view its complete step-by-step solution.",
  },
  {
    slug:             "ts-grewal-ch-2-fundamentals",
    page_type:        "author-solutions",
    sort_order:       11,
    title:            "TS Grewal Class 12 Chapter 2 — Fundamentals of Partnership Solutions (2025-26)",
    meta_title:       "TS Grewal Class 12 Accountancy Chapter 2 Solutions 2025-26 | Fundamentals of Partnership",
    meta_description: "Complete solutions to TS Grewal Class 12 Accountancy Chapter 2 — Fundamentals of Partnership Firms. All questions solved step-by-step for CBSE 2025-26.",
    content:          "## TS Grewal Class 12 — Chapter 2: Fundamentals of Partnership\n\nThis chapter introduces partnership accounts — capital accounts (fixed and fluctuating), profit sharing, interest on capital and drawings, salary, commission, and the Profit & Loss Appropriation Account.\n\n### Key Concepts\n- Fixed vs Fluctuating Capital Accounts\n- Profit & Loss Appropriation Account format\n- Interest on Capital = Capital × Rate × Time\n- Interest on Drawings (simple and product method)\n- Partner's salary and commission treatment\n\nSelect a question below to view its complete step-by-step solution.",
  },
  {
    slug:             "ts-grewal-ch-3-goodwill",
    page_type:        "author-solutions",
    sort_order:       12,
    title:            "TS Grewal Class 12 Chapter 3 — Goodwill Solutions (2025-26)",
    meta_title:       "TS Grewal Class 12 Accountancy Chapter 3 Solutions 2025-26 | Goodwill Nature and Valuation",
    meta_description: "Solutions to all TS Grewal Class 12 Chapter 3 questions on Goodwill — Average Profit, Super Profit, and Capitalisation methods. CBSE 2025-26.",
    content:          "## TS Grewal Class 12 — Chapter 3: Goodwill — Nature and Valuation\n\nGoodwill is the value of a firm's reputation. This chapter covers three methods of valuing goodwill.\n\n### Valuation Methods\n- **Average Profit Method**: Goodwill = Average Profit × Years of Purchase\n- **Super Profit Method**: Super Profit = Actual Profit − Normal Profit; Goodwill = Super Profit × Years\n- **Capitalisation Method**: Goodwill = (Super Profit / Normal Rate) × 100\n\n### Key Formulas\n- Normal Profit = Capital Employed × Normal Rate of Return / 100\n- Weighted Average = (P₁×W₁ + P₂×W₂ + ...) / (W₁+W₂+...)\n\nSelect a question below to view its complete step-by-step solution.",
  },
  {
    slug:             "ts-grewal-ch-4-change-in-ratio",
    page_type:        "author-solutions",
    sort_order:       13,
    title:            "TS Grewal Class 12 Chapter 4 — Change in Profit Sharing Ratio Solutions (2025-26)",
    meta_title:       "TS Grewal Class 12 Accountancy Chapter 4 Solutions 2025-26 | Change in Profit Sharing Ratio",
    meta_description: "Step-by-step solutions to TS Grewal Class 12 Chapter 4 — Change in Profit Sharing Ratio. Sacrificing ratio, gaining ratio, goodwill treatment. CBSE 2025-26.",
    content:          "## TS Grewal Class 12 — Chapter 4: Change in Profit Sharing Ratio\n\nWhen existing partners decide to alter their profit sharing ratio, there is a need to calculate sacrificing and gaining ratios and treat goodwill accordingly.\n\n### Key Formulas\n- Sacrificing Ratio = Old Ratio − New Ratio\n- Gaining Ratio = New Ratio − Old Ratio\n- Goodwill treatment: gaining partner compensates sacrificing partner\n\n### Journal Entries\n- Gaining Partner's Capital A/c Dr → Sacrificing Partner's Capital A/c Cr (for goodwill)\n- Revaluation of assets and liabilities if required\n\nSelect a question below to view its complete step-by-step solution.",
  },
  {
    slug:             "ts-grewal-ch-5-admission",
    page_type:        "author-solutions",
    sort_order:       14,
    title:            "TS Grewal Class 12 Chapter 5 — Admission of a Partner Solutions (2025-26)",
    meta_title:       "TS Grewal Class 12 Accountancy Chapter 5 Solutions 2025-26 | Admission of a Partner",
    meta_description: "Complete solutions to TS Grewal Class 12 Chapter 5 — Admission of a Partner. New ratio, sacrificing ratio, goodwill, revaluation, capital adjustment. CBSE 2025-26.",
    content:          "## TS Grewal Class 12 — Chapter 5: Admission of a Partner\n\nWhen a new partner is admitted, the firm needs to recalculate profit sharing ratios, value goodwill, revalue assets/liabilities, and adjust capitals.\n\n### Steps on Admission\n1. Calculate New Profit Sharing Ratio and Sacrificing Ratio\n2. Value and adjust Goodwill\n3. Prepare Revaluation Account\n4. Adjust accumulated profits/reserves\n5. Adjust capitals if required\n\n### Key Formula\n- New Ratio = Old Ratio − Sacrifice\n- Sacrificing Ratio = Old Ratio − New Ratio\n\nSelect a question below to view its complete step-by-step solution.",
  },
  {
    slug:             "ts-grewal-ch-6-retirement",
    page_type:        "author-solutions",
    sort_order:       15,
    title:            "TS Grewal Class 12 Chapter 6 — Retirement and Death of a Partner Solutions (2025-26)",
    meta_title:       "TS Grewal Class 12 Accountancy Chapter 6 Solutions 2025-26 | Retirement and Death of a Partner",
    meta_description: "Step-by-step solutions to TS Grewal Class 12 Chapter 6 — Retirement and Death of a Partner. Gaining ratio, goodwill, executor's account. CBSE 2025-26.",
    content:          "## TS Grewal Class 12 — Chapter 6: Retirement and Death of a Partner\n\nOn retirement or death of a partner, the firm must calculate the gaining ratio, treat goodwill, revalue assets, and settle the outgoing partner's account.\n\n### Key Concepts\n- Gaining Ratio = New Ratio − Old Ratio\n- Goodwill: continuing partners' capital debited in gaining ratio\n- Joint Life Policy (JLP) treatment\n- Executor's Account on death of a partner\n- Amount due = Capital + Share of Goodwill + Share of Revaluation Profit + Share of Reserves − Drawings\n\nSelect a question below to view its complete step-by-step solution.",
  },
  {
    slug:             "ts-grewal-ch-7-dissolution",
    page_type:        "author-solutions",
    sort_order:       16,
    title:            "TS Grewal Class 12 Chapter 7 — Dissolution of Partnership Firm Solutions (2025-26)",
    meta_title:       "TS Grewal Class 12 Accountancy Chapter 7 Solutions 2025-26 | Dissolution of Partnership Firm",
    meta_description: "Complete solutions to TS Grewal Class 12 Chapter 7 — Dissolution of Partnership. Realisation Account, piecemeal distribution, Garner vs Murray. CBSE 2025-26.",
    content:          "## TS Grewal Class 12 — Chapter 7: Dissolution of Partnership Firm\n\nDissolution involves closing all accounts of the firm through the Realisation Account.\n\n### Steps in Dissolution\n1. Open Realisation Account — debit all assets\n2. Extinguish liabilities (credit Realisation, debit Cash)\n3. Realise assets (debit Cash, credit Realisation)\n4. Pay liabilities\n5. Transfer profit/loss on Realisation to partners' capital in profit ratio\n6. Pay off partners\n\n### Garner vs Murray Rule\nApplies when a partner is insolvent — deficiency borne by solvent partners in capital ratio (not profit ratio).\n\nSelect a question below to view its complete step-by-step solution.",
  },
  {
    slug:             "ts-grewal-ch-8-share-capital",
    page_type:        "author-solutions",
    sort_order:       17,
    title:            "TS Grewal Class 12 Chapter 8 — Share Capital Solutions (2025-26)",
    meta_title:       "TS Grewal Class 12 Accountancy Chapter 8 Solutions 2025-26 | Accounting for Share Capital",
    meta_description: "Solutions to TS Grewal Class 12 Chapter 8 — Share Capital. Issue at par, premium, discount, forfeiture and reissue of shares. CBSE 2025-26.",
    content:          "## TS Grewal Class 12 — Chapter 8: Accounting for Share Capital\n\nThis chapter (Volume 2, Chapter 1) covers the issue of equity shares and preference shares by a company.\n\n### Key Topics\n- Types of shares: Equity and Preference\n- Issue at par, at premium (Sec 52), at discount\n- Pro-rata allotment when over-subscribed\n- Calls in arrears and calls in advance\n- Forfeiture of shares and reissue after forfeiture\n- Minimum subscription rule\n\n### Important Journal Entries\n- On application: Bank A/c Dr → Share Application A/c Cr\n- On allotment: Share Application A/c Dr → Share Capital / Securities Premium A/c Cr\n\nSelect a question below to view its complete step-by-step solution.",
  },
  {
    slug:             "ts-grewal-ch-9-debentures",
    page_type:        "author-solutions",
    sort_order:       18,
    title:            "TS Grewal Class 12 Chapter 9 — Issue and Redemption of Debentures Solutions (2025-26)",
    meta_title:       "TS Grewal Class 12 Accountancy Chapter 9 Solutions 2025-26 | Issue and Redemption of Debentures",
    meta_description: "Step-by-step solutions to TS Grewal Class 12 Chapter 9 — Debentures. Issue, interest, and redemption methods including purchase in open market. CBSE 2025-26.",
    content:          "## TS Grewal Class 12 — Chapter 9: Issue and Redemption of Debentures\n\nDebentures are debt instruments issued by companies. This chapter covers their issue and various methods of redemption.\n\n### Issue of Debentures\n- At par, at premium, at discount\n- Issue as collateral security\n- Interest on debentures (charged to P&L)\n\n### Redemption Methods\n1. Payment in lump sum\n2. Purchase in open market\n3. Conversion into shares\n4. By draw of lots\n\n### Debenture Redemption Reserve\nCompanies must transfer 25% of debenture value to DRR before redemption.\n\nSelect a question below to view its complete step-by-step solution.",
  },
  {
    slug:             "ts-grewal-ch-10-cash-flow",
    page_type:        "author-solutions",
    sort_order:       19,
    title:            "TS Grewal Class 12 Chapter 10 — Cash Flow Statement Solutions (2025-26)",
    meta_title:       "TS Grewal Class 12 Accountancy Chapter 10 Solutions 2025-26 | Cash Flow Statement",
    meta_description: "Complete solutions to TS Grewal Class 12 Chapter 10 — Cash Flow Statement. Operating, investing and financing activities. Indirect method. CBSE 2025-26.",
    content:          "## TS Grewal Class 12 — Chapter 10: Cash Flow Statement\n\nCash Flow Statement (AS-3 / Ind AS-7) classifies cash flows into three activities.\n\n### Three Activities\n- **Operating Activities**: Core business operations (indirect method adjusts net profit)\n- **Investing Activities**: Purchase/sale of fixed assets and investments\n- **Financing Activities**: Issue/redemption of shares and debentures, dividends paid\n\n### Indirect Method — Operating Activities\nNet Profit before Tax\n+ Non-cash charges (depreciation, amortisation)\n+ Non-operating losses\n− Non-operating gains\n± Changes in Working Capital\n= Cash from Operating Activities\n\nSelect a question below to view its complete step-by-step solution.",
  },
];

async function main() {
  const syllabus = await prisma.syllabus.findFirst({
    where: {
      board:   { slug: "cbse" },
      grade:   { slug: "class-12" },
      subject: { slug: "accountancy" },
    },
    select: { id: true },
  });

  if (!syllabus) {
    console.error("❌  Could not find CBSE Class 12 Accountancy syllabus.");
    process.exit(1);
  }

  let inserted = 0, skipped = 0;

  for (const ch of CHAPTERS) {
    const existing = await prisma.syllabusSubPage.findUnique({
      where: { syllabus_id_slug: { syllabus_id: syllabus.id, slug: ch.slug } },
    });
    if (existing) { console.log(`  ⏭   Skipping "${ch.slug}"`); skipped++; continue; }

    await prisma.syllabusSubPage.create({
      data: { syllabus_id: syllabus.id, ...ch },
    });
    console.log(`  ✅  Created "${ch.slug}"`);
    inserted++;
  }

  console.log(`\nDone — ${inserted} inserted, ${skipped} skipped.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect?.());
