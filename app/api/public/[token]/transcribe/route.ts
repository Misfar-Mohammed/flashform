import { NextRequest, NextResponse } from "next/server";
import { getFormByToken, isFormOpen } from "@/lib/forms";
import { transcribeAudioWithGemini } from "@/lib/gemini";
import { checkPublicRateLimit } from "@/lib/rate-limit";
import { transcribeInputSchema } from "@/lib/schemas";

export const maxDuration = 60;

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkPublicRateLimit(`transcribe:${token}:${ip}`, 10, 60_000)) {
    return NextResponse.json(
      { error: "Too many voice requests. Please wait a minute or type your answer." },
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

  const parsed = transcribeInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid audio payload" },
      { status: 400 }
    );
  }

  const baseMime = parsed.data.mimeType.split(";")[0]?.trim().toLowerCase();
  if (!baseMime?.startsWith("audio/")) {
    return NextResponse.json({ error: "Unsupported audio format" }, { status: 400 });
  }

  try {
    const result = await transcribeAudioWithGemini(
      parsed.data.audioBase64,
      baseMime,
      parsed.data.questionLabel
    );
    return NextResponse.json({ transcript: result.transcript });
  } catch (err) {
    console.error("Gemini voice transcription failed:", err);
    return NextResponse.json(
      { error: "Could not transcribe voice recording. Please type your answer." },
      { status: 502 }
    );
  }
}
