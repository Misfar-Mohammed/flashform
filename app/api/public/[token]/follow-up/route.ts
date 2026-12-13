import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getFormByToken, isFormOpen } from "@/lib/forms";
import { generateFollowUpWithGemini } from "@/lib/gemini";
import { checkPublicRateLimit } from "@/lib/rate-limit";

const followUpInputSchema = z.object({
  questionId: z.string().min(1).max(64),
  answer: z.string().trim().min(1).max(1000),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkPublicRateLimit(`follow-up:${token}:${ip}`, 15, 60_000)) {
    return NextResponse.json({ needs_follow_up: false, question: null });
  }
  const form = await getFormByToken(token);
  if (!form) {
    return NextResponse.json({ error: "Form not found" }, { status: 404 });
  }
  if (!isFormOpen(form)) {
    return NextResponse.json({ error: "Form is closed" }, { status: 410 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = followUpInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid follow-up input" },
      { status: 400 }
    );
  }

  const question = form.questions.find((q) => q.id === parsed.data.questionId);
  if (!question || (question.type !== "short_text" && question.type !== "long_text")) {
    return NextResponse.json({ needs_follow_up: false, question: null });
  }

  if (!process.env.GEMINI_API_KEY?.trim()) {
    return NextResponse.json({ needs_follow_up: false, question: null });
  }

  try {
    const result = await generateFollowUpWithGemini(question.label, parsed.data.answer);
    return NextResponse.json(result);
  } catch (err) {
    console.error("Follow-up check failed (falling back cleanly):", err);
    return NextResponse.json({ needs_follow_up: false, question: null });
  }
}
