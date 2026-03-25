import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { question_text, context } = await req.json();

    if (!question_text?.trim()) {
      return NextResponse.json({ error: "question_text is required" }, { status: 400 });
    }

    const message = await client.messages.create({
      model:      "claude-opus-4-6",
      max_tokens: 2048,
      messages: [
        {
          role:    "user",
          content: `You are an expert CBSE Class 12 Accountancy teacher preparing solutions for students in India.

Context: ${context || "CBSE Class 12 Accountancy textbook exercise question"}

Question:
${question_text}

Write a complete, step-by-step solution in the format expected by CBSE board examiners. Follow these rules:
- Show every working step clearly
- Use proper accounting format for journal entries, accounts, and balance sheets (use markdown tables)
- Label each step (Step 1, Step 2, etc.)
- For numerical problems, show all calculations
- End with a clear final answer
- Use markdown formatting (## for section headers, **bold** for key terms, tables for accounts)
- Do not include any introduction or preamble — start directly with Step 1 or the first working`,
        },
      ],
    });

    const answer = message.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { type: "text"; text: string }).text)
      .join("\n");

    return NextResponse.json({ answer });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Failed" }, { status: 500 });
  }
}
