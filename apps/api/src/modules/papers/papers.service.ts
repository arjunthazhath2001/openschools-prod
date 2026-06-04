import crypto                   from "crypto";
import fs                       from "fs";
import path                     from "path";
import puppeteer                from "puppeteer";
import { marked }               from "marked";
import { papersRepository }     from "./papers.repository.js";
import type { AdminGenerateInput, AdminAutoGenerateInput, MarketingGenerateInput, TeacherGenerateInput, TeacherOrderInput, TeacherAutoOrderInput, TeacherAutoGenerateInput, TeacherFreeGenerateInput, TeacherAutoFreeGenerateInput, AdminMarketingByMarkInput } from "./papers.schema.js";

// ─── Storage ─────────────────────────────────────────────────────────────────

const STORAGE_DIR = path.join(process.cwd(), "storage", "papers");

function ensureStorageDir(sub: string): string {
  const dir = path.join(STORAGE_DIR, sub);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function savePdf(sub: string, filename: string, base64: string): string {
  const dir      = ensureStorageDir(sub);
  const filepath = path.join(dir, filename);
  fs.writeFileSync(filepath, Buffer.from(base64, "base64"));
  return filepath;
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface PaperQuestion {
  id:            number;
  question_text: string;
  answer_text:   string;
  mark:          { value: number } | null;
  chapter:       { name: string } | null;
  subtopic:      { name: string } | null;
  question_type: { name: string } | null;
}

interface PaperDetails {
  school_name:  string;
  exam_title:   string;
  subject:      string;
  class_name:   string;
  time_allowed: string;
  instructions?: string[];
}

// ─── HTML Template ────────────────────────────────────────────────────────────

const SECTION_LABELS = ["A", "B", "C", "D", "E", "F"];

function renderMarkdown(text: string): string {
  return marked.parse(text, { async: false }) as string;
}

const MARKDOWN_CSS = `
  .md p  { margin: 0 0 6px; }
  .md p:last-child { margin-bottom: 0; }
  .md ul, .md ol { padding-left: 20px; margin: 4px 0 6px; }
  .md li { margin-bottom: 2px; }
  .md strong { font-weight: bold; }
  .md em { font-style: italic; }
  .md code { font-family: "Courier New", monospace; font-size: 10pt; background: #f4f4f4; padding: 1px 3px; border-radius: 2px; }
  .md pre { background: #f4f4f4; border: 1px solid #ddd; padding: 6px 10px; margin: 6px 0; font-family: "Courier New", monospace; font-size: 9.5pt; white-space: pre-wrap; border-radius: 3px; }
  .md pre code { background: none; padding: 0; }
  .md table { border-collapse: collapse; width: 100%; margin: 6px 0; font-size: 10pt; }
  .md th, .md td { border: 1px solid #999; padding: 4px 8px; text-align: left; }
  .md th { background: #eee; font-weight: bold; }
  .md blockquote { border-left: 3px solid #aaa; margin: 4px 0; padding: 2px 10px; color: #444; font-style: italic; }
  .md h1, .md h2, .md h3 { font-weight: bold; margin: 6px 0 3px; }
  .md h1 { font-size: 13pt; }
  .md h2 { font-size: 12pt; }
  .md h3 { font-size: 11pt; }
`;

// Groups questions into sections by mark value, sorted ascending (Section A = 1-mark,
// Section B = 2-mark, …). This matches the standard Indian board exam paper format where
// each section carries a uniform mark per question.
function buildSections(questions: PaperQuestion[]): Map<number, PaperQuestion[]> {
  const sections = new Map<number, PaperQuestion[]>();
  for (const q of questions) {
    const marks = q.mark?.value ?? 1;
    if (!sections.has(marks)) sections.set(marks, []);
    sections.get(marks)!.push(q);
  }
  return new Map([...sections.entries()].sort((a, b) => a[0] - b[0]));
}

function buildPaperHtml(details: PaperDetails, questions: PaperQuestion[], isAnswerKey: boolean): string {
  const totalMarks = questions.reduce((s, q) => s + (q.mark?.value ?? 1), 0);
  const sections   = buildSections(questions);

  const defaultInstructions = [
    "All questions are compulsory.",
    "Read the questions carefully before answering.",
    "Write legibly and clearly.",
    "Marks for each question are indicated in brackets.",
  ];
  const instructions = details.instructions?.length ? details.instructions : defaultInstructions;

  let questionNumber = 0;
  let sectionIndex   = 0;
  let sectionsHtml   = "";

  for (const [markValue, qs] of sections) {
    const label       = SECTION_LABELS[sectionIndex] ?? String.fromCharCode(65 + sectionIndex);
    const totalSecMarks = qs.length * markValue;
    sectionsHtml += `
      <div class="section-header">
        SECTION ${label} &mdash; (${qs.length} &times; ${markValue} = ${totalSecMarks} marks)
      </div>`;

    for (const q of qs) {
      questionNumber++;
      const qHtml = renderMarkdown(q.question_text);
      const aHtml = isAnswerKey && q.answer_text ? renderMarkdown(q.answer_text) : "";
      sectionsHtml += `
        <div class="question">
          <span class="q-num">${questionNumber}.</span>
          <div class="q-body">
            <div class="q-text md">${qHtml}</div>
            ${aHtml ? `<div class="q-answer"><strong>Ans:</strong> <span class="md">${aHtml}</span></div>` : ""}
          </div>
          <span class="q-marks">[${markValue}]</span>
        </div>`;
    }
    sectionIndex++;
  }

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: "Times New Roman", Times, serif; font-size: 11pt; color: #000; line-height: 1.45; }
    .header { text-align: center; margin-bottom: 10px; }
    .school-name { font-size: 16pt; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; }
    .exam-title  { font-size: 13pt; font-weight: bold; margin-top: 3px; }
    .subject-line { font-size: 11.5pt; margin-top: 3px; }
    .divider-thick { border-top: 2px solid #000; margin: 7px 0 4px; }
    .divider-thin  { border-top: 1px solid #000; margin: 4px 0 7px; }
    .meta-row { display: flex; justify-content: space-between; font-size: 10.5pt; margin: 4px 0; }
    .instructions-block { margin: 8px 0 12px; }
    .instructions-block h4 { font-size: 10.5pt; font-weight: bold; margin-bottom: 3px; }
    .instructions-block ol { padding-left: 18px; font-size: 10pt; }
    .instructions-block li { margin-bottom: 2px; }
    .section-header { font-size: 11pt; font-weight: bold; text-align: center; margin: 14px 0 8px; letter-spacing: 0.3px; }
    .question { display: flex; align-items: flex-start; gap: 4px; margin-bottom: 10px; page-break-inside: avoid; }
    .q-num  { min-width: 22px; font-weight: bold; flex-shrink: 0; }
    .q-body { flex: 1; min-width: 0; }
    .q-text { }
    .q-answer { margin-top: 4px; padding: 4px 8px; background: #f5f5f5; border-left: 3px solid #888; font-size: 10.5pt; color: #222; }
    .q-marks { min-width: 32px; text-align: right; font-size: 10pt; color: #333; flex-shrink: 0; padding-top: 1px; }
    .answer-key-banner { background: #000; color: #fff; text-align: center; font-size: 11pt; font-weight: bold; letter-spacing: 1px; padding: 4px 0; margin-bottom: 10px; }
    ${MARKDOWN_CSS}
  </style>
</head>
<body>
  ${isAnswerKey ? '<div class="answer-key-banner">ANSWER KEY — NOT FOR DISTRIBUTION</div>' : ""}
  <div class="header">
    <div class="school-name">${details.school_name}</div>
    <div class="exam-title">${details.exam_title}</div>
    <div class="subject-line">Subject: ${details.subject} &nbsp;&nbsp;|&nbsp;&nbsp; Class: ${details.class_name}</div>
  </div>
  <div class="divider-thick"></div>
  <div class="meta-row">
    <span>Time Allowed: ${details.time_allowed}</span>
    <span>Maximum Marks: ${totalMarks}</span>
  </div>
  <div class="divider-thin"></div>
  <div class="instructions-block">
    <h4>General Instructions:</h4>
    <ol>
      ${instructions.map((i) => `<li>${i}</li>`).join("\n      ")}
    </ol>
  </div>
  <div class="divider-thin"></div>
  ${sectionsHtml}
</body>
</html>`;
}

// ─── Marketing paper HTML (questions + per-question answer URL) ───────────────

function buildMarketingPaperHtml(
  details: PaperDetails,
  questions: PaperQuestion[],
  token: string,
  baseUrl: string,
): string {
  const totalMarks = questions.reduce((s, q) => s + (q.mark?.value ?? 1), 0);
  const sections   = buildSections(questions);
  const answerUrl  = `${baseUrl}/practice/paper/${token}`;

  const defaultInstructions = details.instructions ?? [
    "All questions are compulsory.",
    "Read each question carefully before answering.",
  ];

  let questionNumber = 0;
  let sectionIndex   = 0;
  let sectionsHtml   = "";

  for (const [markValue, qs] of sections) {
    const label         = SECTION_LABELS[sectionIndex] ?? String.fromCharCode(65 + sectionIndex);
    const totalSecMarks = qs.length * markValue;
    sectionsHtml += `
      <div class="section-header">
        SECTION ${label} &mdash; (${qs.length} &times; ${markValue} = ${totalSecMarks} marks)
      </div>`;

    for (const q of qs) {
      questionNumber++;
      const qHtml = renderMarkdown(q.question_text);
      const qUrl  = `${answerUrl}?pos=${questionNumber}`;
      sectionsHtml += `
        <div class="question">
          <span class="q-num">${questionNumber}.</span>
          <div class="q-body">
            <div class="q-text md">${qHtml}</div>
            <div class="q-answer-link"><a href="${qUrl}">Click here to view answer</a></div>
          </div>
          <span class="q-marks">[${markValue}]</span>
        </div>`;
    }
    sectionIndex++;
  }

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: "Times New Roman", Times, serif; font-size: 11pt; color: #000; line-height: 1.45; }
    .header { text-align: center; margin-bottom: 10px; }
    .school-name { font-size: 16pt; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; }
    .exam-title  { font-size: 13pt; font-weight: bold; margin-top: 3px; }
    .subject-line { font-size: 11.5pt; margin-top: 3px; }
    .divider-thick { border-top: 2px solid #000; margin: 7px 0 4px; }
    .divider-thin  { border-top: 1px solid #000; margin: 4px 0 7px; }
    .meta-row { display: flex; justify-content: space-between; font-size: 10.5pt; margin: 4px 0; }
    .instructions-block { margin: 8px 0 12px; }
    .instructions-block h4 { font-size: 10.5pt; font-weight: bold; margin-bottom: 3px; }
    .instructions-block ol { padding-left: 18px; font-size: 10pt; }
    .instructions-block li { margin-bottom: 2px; }
    .answer-link-banner {
      text-align: center; font-size: 10pt; padding: 6px 10px; margin-bottom: 10px;
      border: 1px dashed #555; background: #fafafa;
    }
    .answer-link-banner a {
      display: inline-block; background: #2563eb; color: #fff !important;
      text-decoration: none; font-weight: bold; font-size: 10pt;
      padding: 4px 14px; border-radius: 4px; margin-top: 4px;
    }
    .section-header { font-size: 11pt; font-weight: bold; text-align: center; margin: 14px 0 8px; letter-spacing: 0.3px; }
    .question { display: flex; align-items: flex-start; gap: 4px; margin-bottom: 12px; page-break-inside: avoid; }
    .q-num  { min-width: 22px; font-weight: bold; flex-shrink: 0; }
    .q-body { flex: 1; min-width: 0; }
    .q-text { }
    .q-answer-link { margin-top: 5px; }
    .q-answer-link a {
      display: inline-block; background: #2563eb; color: #fff !important;
      text-decoration: none; font-size: 9pt; font-weight: bold;
      padding: 3px 10px; border-radius: 3px;
    }
    .q-marks { min-width: 32px; text-align: right; font-size: 10pt; color: #333; flex-shrink: 0; }
    ${MARKDOWN_CSS}
  </style>
</head>
<body>
  <div class="header">
    <div class="school-name">${details.school_name}</div>
    <div class="exam-title">${details.exam_title}</div>
    <div class="subject-line">Subject: ${details.subject} &nbsp;&nbsp;|&nbsp;&nbsp; Class: ${details.class_name}</div>
  </div>
  <div class="divider-thick"></div>
  <div class="meta-row">
    <span>Time Allowed: ${details.time_allowed}</span>
    <span>Maximum Marks: ${totalMarks}</span>
  </div>
  <div class="divider-thin"></div>
  <div class="answer-link-banner">
    &#128279; View all answers online &mdash; <a href="${answerUrl}">Click here to view all answers</a>
  </div>
  <div class="instructions-block">
    <h4>General Instructions:</h4>
    <ol>
      ${defaultInstructions.slice(0, 2).map((i) => `<li>${i}</li>`).join("\n      ")}
    </ol>
  </div>
  <div class="divider-thin"></div>
  ${sectionsHtml}
</body>
</html>`;
}

// ─── Puppeteer PDF builder ────────────────────────────────────────────────────

// We use Puppeteer (headless Chromium) instead of a PDF layout library (pdfmake, jsPDF)
// because question text is arbitrary Markdown — tables, nested lists, code blocks.
// Chromium's rendering engine handles all Markdown-to-HTML correctly for free.
// The tradeoff is memory: each Puppeteer instance is a full browser process (~200MB).
// For low teacher volume this is fine; at scale this should become a BullMQ job queue.
async function htmlToPdfBase64(html: string): Promise<string> {
  const browser = await puppeteer.launch({
    headless:  true,
    args: [
      "--no-sandbox",           // required when running as root on Linux (VPS/CI)
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage", // /dev/shm is often too small in containers; use /tmp instead
      "--disable-gpu",           // no GPU available on server — avoids render worker crashes
    ],
  });
  try {
    const page = await browser.newPage();
    // networkidle0: wait until no more than 0 network connections for 500ms.
    // Ensures all inline resources (fonts, any external CSS) are fully loaded before printing.
    await page.setContent(html, { waitUntil: "networkidle0" });
    const pdf = await page.pdf({
      format:                "A4",
      printBackground:       true,
      displayHeaderFooter:   true,
      headerTemplate:        "<span></span>",
      // Chromium's built-in .pageNumber and .totalPages spans are injected by the engine —
      // no JavaScript needed to compute page numbers.
      footerTemplate:        `<div style="width:100%;padding:0 20mm;box-sizing:border-box;font-family:'Times New Roman',Times,serif;">
        <div style="border-top:1px solid #000;padding-top:4px;text-align:center;font-size:9pt;color:#000;">
          Page <span class="pageNumber"></span> of <span class="totalPages"></span>
        </div>
      </div>`,
      margin: { top: "18mm", right: "20mm", bottom: "22mm", left: "20mm" },
    });
    return Buffer.from(pdf).toString("base64");
  } finally {
    await browser.close();
  }
}

// ─── Service ─────────────────────────────────────────────────────────────────

export const papersService = {
  // ─── Browse PAPER mode questions ──────────────────────────────────────────
  getQuestions: (filters: { syllabus_id?: number; unit_id?: number; chapter_id?: number }) =>
    papersRepository.getPaperQuestions(filters),

  // ─── Pricing ──────────────────────────────────────────────────────────────
  getPricing: async () => {
    const config = await papersRepository.getActivePricing();
    return { price_per_mark: config ? Number(config.price_per_mark) : 0.5 };
  },

  // ─── Admin: free generation, no payment ───────────────────────────────────
  adminGenerate: async (input: AdminGenerateInput) => {
    const questions = await papersRepository.getQuestionsByIds(input.question_ids);
    if (questions.length === 0) throw new Error("No valid questions found");

    const details: PaperDetails = {
      school_name:  input.school_name,
      exam_title:   input.exam_title,
      subject:      input.subject,
      class_name:   input.class_name,
      time_allowed: input.time_allowed,
      instructions: input.instructions,
    };

    const [questionPdf, answerKeyPdf] = await Promise.all([
      htmlToPdfBase64(buildPaperHtml(details, questions, false)),
      htmlToPdfBase64(buildPaperHtml(details, questions, true)),
    ]);

    return { question_pdf: questionPdf, answer_key_pdf: answerKeyPdf };
  },

  // ─── Teacher: create Razorpay order ───────────────────────────────────────
  teacherCreateOrder: async (input: TeacherOrderInput) => {
    const questions = await papersRepository.getQuestionsByIds(input.question_ids);
    if (questions.length === 0) throw new Error("No valid questions found");

    const totalMarks  = questions.reduce((s: number, q: { mark?: { value: number } | null }) => s + (q.mark?.value ?? 1), 0);
    const pricing     = await papersRepository.getActivePricing();
    const pricePerMark = pricing ? Number(pricing.price_per_mark) : 0.5;
    const totalAmount = parseFloat((totalMarks * pricePerMark).toFixed(2));

    return papersRepository.createOrder({
      user_id:      input.user_id,
      syllabus_id:  input.syllabus_id,
      total_marks:  totalMarks,
      total_amount: totalAmount,
    });
  },

  // ─── Teacher: verify payment + generate PDFs ──────────────────────────────
  teacherGenerate: async (input: TeacherGenerateInput) => {
    // Verify Razorpay signature
    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(`${input.razorpay_order_id}|${input.razorpay_payment_id}`)
      .digest("hex");
    if (expected !== input.razorpay_signature) throw new Error("Invalid payment signature");

    // Verify purchase belongs to this user and hasn't already been fulfilled.
    // The PAID guard prevents double-spending: if the client retries the request
    // (e.g. network blip after payment but before receiving the PDF), the second
    // call is rejected cleanly instead of generating and charging a second PDF.
    const purchase = await papersRepository.getPurchaseById(input.purchase_id);
    if (!purchase || purchase.teacher_id !== input.user_id) throw new Error("Invalid purchase");
    if (purchase.status === "PAID") throw new Error("Purchase already used");

    const questions = await papersRepository.getQuestionsByIds(input.question_ids);
    if (questions.length === 0) throw new Error("No valid questions found");

    const details: PaperDetails = {
      school_name:  input.school_name,
      exam_title:   input.exam_title,
      subject:      input.subject,
      class_name:   input.class_name,
      time_allowed: input.time_allowed,
      instructions: input.instructions,
    };

    const [questionPdf, answerKeyPdf] = await Promise.all([
      htmlToPdfBase64(buildPaperHtml(details, questions, false)),
      htmlToPdfBase64(buildPaperHtml(details, questions, true)),
    ]);

    // Save PDFs to disk for re-download
    const qPath  = savePdf("teacher", `purchase_${input.purchase_id}_question.pdf`,    questionPdf);
    const akPath = savePdf("teacher", `purchase_${input.purchase_id}_answer_key.pdf`,  answerKeyPdf);

    const paper = await papersRepository.completePurchase({
      purchase_id:        input.purchase_id,
      user_id:            input.user_id,
      syllabus_id:        input.syllabus_id,
      question_pdf_url:   qPath,
      answer_key_pdf_url: akPath,
    });

    await papersRepository.recordQuestionUsage(input.user_id, paper.id, input.question_ids);

    return { question_pdf: questionPdf, answer_key_pdf: answerKeyPdf };
  },

  // ─── Teacher paper history ────────────────────────────────────────────────
  getTeacherHistory: (user_id: number) => papersRepository.getTeacherPapers(user_id),

  // ─── Marketing: browse practice questions ─────────────────────────────────
  getPracticeQuestions: (filters: { syllabus_id?: number; unit_id?: number; chapter_id?: number }) =>
    papersRepository.getPracticeQuestions(filters),

  // ─── Marketing: generate marketing paper ──────────────────────────────────
  marketingGenerate: async (input: MarketingGenerateInput) => {
    const questions = await papersRepository.getQuestionsByIds(input.question_ids);
    if (questions.length === 0) throw new Error("No valid questions found");

    const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://openschools.space";

    // Build a temporary paper record to get the token, then generate PDF with that URL.
    // We create the record first with a placeholder pdf_path, then update after PDF is saved.
    const paper = await papersRepository.createMarketingPaper({
      title:        input.title,
      subject:      input.subject,
      class_name:   input.class_name,
      pdf_path:     "pending",
      question_ids: input.question_ids,
    });

    const answerUrl = `${BASE_URL}/practice/paper/${paper.token}`;

    const details: PaperDetails = {
      school_name:  input.title,
      exam_title:   input.exam_title,
      subject:      input.subject,
      class_name:   input.class_name,
      time_allowed: input.time_allowed,
      instructions: [
        "All questions are compulsory.",
        "Read each question carefully before answering.",
      ],
    };

    // Build marketing HTML: questions with per-question answer URL
    const marketingHtml = buildMarketingPaperHtml(details, questions, paper.token, BASE_URL);
    const pdfBase64 = await htmlToPdfBase64(marketingHtml);

    const pdfPath = savePdf("marketing", `marketing_${paper.id}.pdf`, pdfBase64);

    // Update pdf_path now that we have the file
    await papersRepository.updateMarketingPaperPdfPath(paper.id, pdfPath);

    return { pdf: pdfBase64, token: paper.token, answer_url: answerUrl };
  },

  // ─── Marketing: get paper for public sequential view ──────────────────────
  getMarketingPaper: async (token: string) => {
    const paper = await papersRepository.getMarketingPaper(token);
    if (!paper) throw new Error("Paper not found");
    return {
      token:      paper.token,
      title:      paper.title,
      subject:    paper.subject,
      class_name: paper.class_name,
      questions:  paper.questions.map((pq: { question: PaperQuestion }) => pq.question),
    };
  },

  // ─── Marketing: list all papers (admin) ───────────────────────────────────
  listMarketingPapers: () => papersRepository.listMarketingPapers(),

  // ─── Admin: marketing PDF for ALL questions of a single mark type ──────────
  adminMarketingGenerateByMark: async (input: AdminMarketingByMarkInput) => {
    const questions = await papersRepository.getQuestionsByMarkValue(input.syllabus_id, input.mark_value);
    if (questions.length === 0) throw new Error(`No PAPER-mode questions found for ${input.mark_value}-mark questions in this syllabus.`);

    const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://openschools.space";

    const paper = await papersRepository.createMarketingPaper({
      title:        input.title,
      subject:      input.subject,
      class_name:   input.class_name,
      pdf_path:     "pending",
      question_ids: questions.map((q) => q.id),
    });

    const details: PaperDetails = {
      school_name:  input.title,
      exam_title:   input.exam_title,
      subject:      input.subject,
      class_name:   input.class_name,
      time_allowed: input.time_allowed,
      instructions: [
        "All questions are compulsory.",
        "Read each question carefully before answering.",
      ],
    };

    const marketingHtml = buildMarketingPaperHtml(details, questions, paper.token, BASE_URL);
    const pdfBase64     = await htmlToPdfBase64(marketingHtml);
    const pdfPath       = savePdf("marketing", `marketing_${paper.id}.pdf`, pdfBase64);
    await papersRepository.updateMarketingPaperPdfPath(paper.id, pdfPath);

    const answerUrl = `${BASE_URL}/practice/paper/${paper.token}`;
    return { pdf: pdfBase64, token: paper.token, answer_url: answerUrl, question_count: questions.length };
  },

  // ─── Auto-generate: available counts per mark type ────────────────────────
  getAutoCounts: async (syllabus_id: number, teacher_id?: number, include_used?: boolean) => {
    if (teacher_id !== undefined && !include_used) {
      const usedIds = await papersRepository.getUsedQuestionIds(teacher_id, syllabus_id);
      return papersRepository.getAutoCountsBySyllabus(syllabus_id, usedIds.length ? usedIds : undefined);
    }
    return papersRepository.getAutoCountsBySyllabus(syllabus_id);
  },

  // ─── Auto-generate: admin (no payment) ────────────────────────────────────
  adminAutoGenerate: async (input: AdminAutoGenerateInput) => {
    // Randomly pick requested count of each mark type
    const allQuestions: PaperQuestion[] = [];
    for (const { mark_value, count } of input.mark_counts) {
      const pool = await papersRepository.getQuestionsByMarkValue(input.syllabus_id, mark_value);
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      const picked   = shuffled.slice(0, Math.min(count, shuffled.length));
      allQuestions.push(...picked);
      if (picked.length < count) {
        throw new Error(`Only ${picked.length} approved PAPER questions available for ${mark_value}-mark in this syllabus (requested ${count}).`);
      }
    }
    if (allQuestions.length === 0) throw new Error("No questions found for the requested mark counts.");

    const details: PaperDetails = {
      school_name:  input.school_name,
      exam_title:   input.exam_title,
      subject:      input.subject,
      class_name:   input.class_name,
      time_allowed: input.time_allowed,
      instructions: input.instructions,
    };

    const [questionPdf, answerKeyPdf] = await Promise.all([
      htmlToPdfBase64(buildPaperHtml(details, allQuestions, false)),
      htmlToPdfBase64(buildPaperHtml(details, allQuestions, true)),
    ]);

    return { question_pdf: questionPdf, answer_key_pdf: answerKeyPdf };
  },

  // ─── Auto-generate: teacher create Razorpay order ─────────────────────────
  teacherAutoOrder: async (input: TeacherAutoOrderInput) => {
    const totalMarks   = input.mark_counts.reduce((s, { mark_value, count }) => s + mark_value * count, 0);
    const pricing      = await papersRepository.getActivePricing();
    const pricePerMark = pricing ? Number(pricing.price_per_mark) : 0.5;
    const totalAmount  = parseFloat((totalMarks * pricePerMark).toFixed(2));

    return papersRepository.createOrder({
      user_id:      input.user_id,
      syllabus_id:  input.syllabus_id,
      total_marks:  totalMarks,
      total_amount: totalAmount,
    });
  },

  // ─── Auto-generate: teacher verify payment + generate PDFs ───────────────
  teacherAutoGenerate: async (input: TeacherAutoGenerateInput) => {
    // Verify Razorpay signature
    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(`${input.razorpay_order_id}|${input.razorpay_payment_id}`)
      .digest("hex");
    if (expected !== input.razorpay_signature) throw new Error("Invalid payment signature");

    const purchase = await papersRepository.getPurchaseById(input.purchase_id);
    if (!purchase || purchase.teacher_id !== input.user_id) throw new Error("Invalid purchase");
    if (purchase.status === "PAID") throw new Error("Purchase already used");

    // Exclude previously-used questions unless teacher opted in
    const usedIds = input.include_used
      ? []
      : await papersRepository.getUsedQuestionIds(input.user_id, input.syllabus_id);

    // Randomly pick questions
    const allQuestions: PaperQuestion[] = [];
    for (const { mark_value, count } of input.mark_counts) {
      const pool     = await papersRepository.getQuestionsByMarkValue(input.syllabus_id, mark_value, usedIds.length ? usedIds : undefined);
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      allQuestions.push(...shuffled.slice(0, Math.min(count, shuffled.length)));
    }
    if (allQuestions.length === 0) throw new Error("No questions found for the requested mark counts.");

    const details: PaperDetails = {
      school_name:  input.school_name,
      exam_title:   input.exam_title,
      subject:      input.subject,
      class_name:   input.class_name,
      time_allowed: input.time_allowed,
      instructions: input.instructions,
    };

    const [qHtml, aHtml] = [
      buildPaperHtml(details, allQuestions, false),
      buildPaperHtml(details, allQuestions, true),
    ];
    const [questionPdfB64, answerKeyPdfB64] = await Promise.all([
      htmlToPdfBase64(qHtml),
      htmlToPdfBase64(aHtml),
    ]);

    const sub  = `teacher_${input.user_id}`;
    const base = `auto_${input.purchase_id}`;
    const qPath = savePdf(sub, `${base}_question.pdf`,    questionPdfB64);
    const aPath = savePdf(sub, `${base}_answer_key.pdf`,  answerKeyPdfB64);

    const paper = await papersRepository.completePurchase({
      purchase_id:        input.purchase_id,
      user_id:            input.user_id,
      syllabus_id:        input.syllabus_id,
      question_pdf_url:   qPath,
      answer_key_pdf_url: aPath,
    });

    await papersRepository.recordQuestionUsage(input.user_id, paper.id, allQuestions.map((q) => q.id));

    return { question_pdf: questionPdfB64, answer_key_pdf: answerKeyPdfB64 };
  },

  // ─── Teacher: re-download saved PDF ───────────────────────────────────────
  getTeacherPdfPath: async (paper_id: number, user_id: number, type: "question" | "answer_key") => {
    const papers = await papersRepository.getTeacherPapers(user_id);
    const paper  = papers.find((p: { id: number }) => p.id === paper_id);
    if (!paper) throw new Error("Paper not found");
    const filepath = type === "question" ? paper.question_pdf_url : paper.answer_key_pdf_url;
    if (!filepath || filepath === "generated") throw new Error("PDF not available for re-download");
    return filepath;
  },

  // ─── Teacher: free first paper (chapter-wise) ─────────────────────────────
  teacherFreeGenerate: async (input: TeacherFreeGenerateInput) => {
    const already = await papersRepository.hasGeneratedPaper(input.user_id);
    if (already) throw new Error("Free paper already used");

    const questions = await papersRepository.getQuestionsByIds(input.question_ids);
    if (questions.length === 0) throw new Error("No valid questions found");

    const totalMarks = questions.reduce((s: number, q: { mark?: { value: number } | null }) => s + (q.mark?.value ?? 1), 0);

    const details: PaperDetails = {
      school_name:  input.school_name,
      exam_title:   input.exam_title,
      subject:      input.subject,
      class_name:   input.class_name,
      time_allowed: input.time_allowed,
      instructions: input.instructions,
    };

    const [questionPdf, answerKeyPdf] = await Promise.all([
      htmlToPdfBase64(buildPaperHtml(details, questions, false)),
      htmlToPdfBase64(buildPaperHtml(details, questions, true)),
    ]);

    const purchase = await papersRepository.createFreePurchase({
      user_id:     input.user_id,
      syllabus_id: input.syllabus_id,
      total_marks: totalMarks,
    });

    const qPath  = savePdf(`teacher_${input.user_id}`, `free_${purchase.id}_question.pdf`,    questionPdf);
    const akPath = savePdf(`teacher_${input.user_id}`, `free_${purchase.id}_answer_key.pdf`,  answerKeyPdf);

    const paper = await papersRepository.completePurchase({
      purchase_id:        purchase.id,
      user_id:            input.user_id,
      syllabus_id:        input.syllabus_id,
      question_pdf_url:   qPath,
      answer_key_pdf_url: akPath,
    });

    await papersRepository.recordQuestionUsage(input.user_id, paper.id, input.question_ids);

    return { question_pdf: questionPdf, answer_key_pdf: answerKeyPdf };
  },

  // ─── Teacher: free first paper (full-exam / auto) ──────────────────────────
  teacherAutoFreeGenerate: async (input: TeacherAutoFreeGenerateInput) => {
    const already = await papersRepository.hasGeneratedPaper(input.user_id);
    if (already) throw new Error("Free paper already used");

    const usedIds = input.include_used
      ? []
      : await papersRepository.getUsedQuestionIds(input.user_id, input.syllabus_id);

    const allQuestions: PaperQuestion[] = [];
    for (const { mark_value, count } of input.mark_counts) {
      const pool     = await papersRepository.getQuestionsByMarkValue(input.syllabus_id, mark_value, usedIds.length ? usedIds : undefined);
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      const picked   = shuffled.slice(0, Math.min(count, shuffled.length));
      allQuestions.push(...picked);
      if (picked.length < count) {
        throw new Error(`Only ${picked.length} questions available for ${mark_value}-mark (requested ${count}).`);
      }
    }
    if (allQuestions.length === 0) throw new Error("No questions found for the requested mark counts.");

    const totalMarks = allQuestions.reduce((s, q) => s + (q.mark?.value ?? 1), 0);

    const details: PaperDetails = {
      school_name:  input.school_name,
      exam_title:   input.exam_title,
      subject:      input.subject,
      class_name:   input.class_name,
      time_allowed: input.time_allowed,
      instructions: input.instructions,
    };

    const [questionPdf, answerKeyPdf] = await Promise.all([
      htmlToPdfBase64(buildPaperHtml(details, allQuestions, false)),
      htmlToPdfBase64(buildPaperHtml(details, allQuestions, true)),
    ]);

    const purchase = await papersRepository.createFreePurchase({
      user_id:     input.user_id,
      syllabus_id: input.syllabus_id,
      total_marks: totalMarks,
    });

    const qPath  = savePdf(`teacher_${input.user_id}`, `free_auto_${purchase.id}_question.pdf`,    questionPdf);
    const akPath = savePdf(`teacher_${input.user_id}`, `free_auto_${purchase.id}_answer_key.pdf`,  answerKeyPdf);

    const paper = await papersRepository.completePurchase({
      purchase_id:        purchase.id,
      user_id:            input.user_id,
      syllabus_id:        input.syllabus_id,
      question_pdf_url:   qPath,
      answer_key_pdf_url: akPath,
    });

    await papersRepository.recordQuestionUsage(input.user_id, paper.id, allQuestions.map((q) => q.id));

    return { question_pdf: questionPdf, answer_key_pdf: answerKeyPdf };
  },
};
