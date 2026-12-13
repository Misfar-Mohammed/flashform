import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getFormByToken, isFormOpen } from "@/lib/forms";
import { autofillFormWithGemini } from "@/lib/gemini";
import { checkPublicRateLimit } from "@/lib/rate-limit";

const autofillInputSchema = z.object({
  message: z.string().trim().min(1, "Write a short message to auto-fill").max(1000),
  currentAnswers: z.record(z.string(), z.unknown()).optional(),
  preferredLanguage: z.string().trim().max(60).optional(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkPublicRateLimit(`autofill:${token}:${ip}`, 10, 60_000)) {
    return NextResponse.json(
      { error: "Too many AI requests. Please wait a minute or fill the form manually." },
      { status: 429 }
    );
  }
  const form = await getFormByToken(token);
  if (!form) {
    return NextResponse.json({ error: "Form not found" }, { status: 404 });
  }
  if (!isFormOpen(form)) {
    return NextResponse.json({ error: "This form is closed" }, { status: 410 });
  }
  if (form.kind === "review") {
    return NextResponse.json(
      { error: "AI auto-fill is disabled on review forms" },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = autofillInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid message" },
      { status: 400 }
    );
  }

  try {
    const result = await autofillFormWithGemini(
      form.questions,
      parsed.data.message,
      parsed.data.currentAnswers ?? {},
      parsed.data.preferredLanguage
    );
    return NextResponse.json(result);
  } catch (err) {
    console.error("Gemini autofill failed:", err);
    return NextResponse.json(
      { error: "Could not auto-fill from message. Please fill the fields manually." },
      { status: 502 }
    );
  }
}
