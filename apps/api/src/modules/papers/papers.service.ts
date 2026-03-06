import crypto                   from "crypto";
import puppeteer                from "puppeteer";
import { papersRepository }     from "./papers.repository.js";
import type { AdminGenerateInput, TeacherGenerateInput, TeacherOrderInput } from "./papers.schema.js";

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

function stripMarkdown(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/`(.+?)`/g, "$1")
    .replace(/#{1,6}\s*/g, "")
    .replace(/\[(.+?)\]\(.+?\)/g, "$1")
    .replace(/!\[.*?\]\(.+?\)/g, "[image]")
    .trim();
}

function buildSections(questions: PaperQuestion[]): Map<number, PaperQuestion[]> {
  const sections = new Map<number, PaperQuestion[]>();
  for (const q of questions) {
    const marks = q.mark?.value ?? 1;
    if (!sections.has(marks)) sections.set(marks, []);
    sections.get(marks)!.push(q);
  }
  // Return sorted by mark value ascending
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
      const qText = stripMarkdown(q.question_text);
      sectionsHtml += `
        <div class="question">
          <span class="q-num">${questionNumber}.</span>
          <div class="q-body">
            <div class="q-text">${qText}</div>
            ${isAnswerKey && q.answer_text ? `<div class="q-answer"><strong>Ans:</strong> ${stripMarkdown(q.answer_text)}</div>` : ""}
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
    body {
      font-family: "Times New Roman", Times, serif;
      font-size: 11pt;
      color: #000;
      padding: 18mm 20mm;
      line-height: 1.45;
    }
    .header { text-align: center; margin-bottom: 10px; }
    .school-name {
      font-size: 16pt;
      font-weight: bold;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .exam-title {
      font-size: 13pt;
      font-weight: bold;
      margin-top: 3px;
    }
    .subject-line {
      font-size: 11.5pt;
      margin-top: 3px;
    }
    .divider-thick { border-top: 2px solid #000; margin: 7px 0 4px; }
    .divider-thin  { border-top: 1px solid #000; margin: 4px 0 7px; }
    .meta-row {
      display: flex;
      justify-content: space-between;
      font-size: 10.5pt;
      margin: 4px 0;
    }
    .instructions-block { margin: 8px 0 12px; }
    .instructions-block h4 { font-size: 10.5pt; font-weight: bold; margin-bottom: 3px; }
    .instructions-block ol { padding-left: 18px; font-size: 10pt; }
    .instructions-block li { margin-bottom: 2px; }
    .section-header {
      font-size: 11pt;
      font-weight: bold;
      text-align: center;
      margin: 14px 0 8px;
      letter-spacing: 0.3px;
    }
    .question {
      display: flex;
      align-items: flex-start;
      gap: 4px;
      margin-bottom: 10px;
      page-break-inside: avoid;
    }
    .q-num  { min-width: 22px; font-weight: bold; flex-shrink: 0; padding-top: 0; }
    .q-body { flex: 1; }
    .q-text { }
    .q-answer {
      margin-top: 4px;
      padding: 4px 8px;
      background: #f5f5f5;
      border-left: 3px solid #888;
      font-size: 10.5pt;
      color: #222;
    }
    .q-marks {
      min-width: 32px;
      text-align: right;
      font-size: 10pt;
      color: #333;
      flex-shrink: 0;
      padding-top: 1px;
    }
    .answer-key-banner {
      background: #000;
      color: #fff;
      text-align: center;
      font-size: 11pt;
      font-weight: bold;
      letter-spacing: 1px;
      padding: 4px 0;
      margin-bottom: 10px;
    }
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

// ─── Puppeteer PDF builder ────────────────────────────────────────────────────

async function htmlToPdfBase64(html: string): Promise<string> {
  const browser = await puppeteer.launch({
    headless:  true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
    ],
  });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });
    const pdf = await page.pdf({
      format:            "A4",
      printBackground:   true,
      margin:            { top: "0mm", bottom: "0mm", left: "0mm", right: "0mm" },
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

    const totalMarks  = questions.reduce((s, q) => s + (q.mark?.value ?? 1), 0);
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

    // Verify purchase belongs to this user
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

    await papersRepository.completePurchase({
      purchase_id:        input.purchase_id,
      user_id:            input.user_id,
      syllabus_id:        input.syllabus_id,
      question_pdf_url:   "generated",
      answer_key_pdf_url: "generated",
    });

    return { question_pdf: questionPdf, answer_key_pdf: answerKeyPdf };
  },

  // ─── Teacher paper history ────────────────────────────────────────────────
  getTeacherHistory: (user_id: number) => papersRepository.getTeacherPapers(user_id),
};
