import { NextRequest, NextResponse } from "next/server";
import { isOwnerAuthenticated } from "@/lib/auth";
import { improveFormWithGemini } from "@/lib/gemini";
import { improveFormInputSchema } from "@/lib/schemas";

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

  const parsed = improveFormInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid form data" },
      { status: 400 }
    );
  }

  try {
    const suggestions = await improveFormWithGemini(
      parsed.data.title,
      parsed.data.description,
      parsed.data.kind,
      parsed.data.questions
    );
    return NextResponse.json({ suggestions });
  } catch (err) {
    console.error("Gemini improve-form failed:", err);
    return NextResponse.json(
      { error: "Could not generate form suggestions. Please try again." },
      { status: 502 }
    );
  }
}
