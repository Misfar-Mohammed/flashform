import { NextRequest, NextResponse } from "next/server";
import { isOwnerAuthenticated } from "@/lib/auth";
import { rewriteFormToneWithGemini } from "@/lib/gemini";
import { rewriteToneInputSchema } from "@/lib/schemas";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  if (!(await isOwnerAuthenticated())) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = rewriteToneInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid tone rewrite request" },
      { status: 400 }
    );
  }

  try {
    const rewrite = await rewriteFormToneWithGemini(
      parsed.data.tone,
      parsed.data.title,
      parsed.data.description,
      parsed.data.questions
    );
    return NextResponse.json({ rewrite });
  } catch (err) {
    console.error("Gemini rewrite-tone failed:", err);
    return NextResponse.json(
      { error: "Could not rewrite form tone. Please try again." },
      { status: 502 }
    );
  }
}
