import { NextRequest, NextResponse } from "next/server";
import { getFormByToken, isFormOpen } from "@/lib/forms";
import { translateFormWithGemini } from "@/lib/gemini";
import { checkPublicRateLimit } from "@/lib/rate-limit";
import { translateFormInputSchema } from "@/lib/schemas";

export const maxDuration = 60;

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkPublicRateLimit(`translate:${token}:${ip}`, 10, 60_000)) {
    return NextResponse.json(
      { error: "Too many translation requests. Please wait a minute." },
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = translateFormInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid target language" },
      { status: 400 }
    );
  }

  try {
    const translated = await translateFormWithGemini(
      parsed.data.targetLanguage,
      form.title,
      form.description,
      form.questions
    );
    return NextResponse.json({ translated });
  } catch (err) {
    console.error("Gemini form translation failed:", err);
    return NextResponse.json(
      { error: "Could not translate form right now." },
      { status: 502 }
    );
  }
}
