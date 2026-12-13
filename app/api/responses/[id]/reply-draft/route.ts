import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isOwnerAuthenticated } from "@/lib/auth";
import { sql } from "@/lib/db";
import type { ResponseRow } from "@/lib/form-utils";
import { getBusiness, getFormById } from "@/lib/forms";
import { generateReplyDraftWithGemini } from "@/lib/gemini";

const uuidSchema = z.string().uuid();
export const maxDuration = 60;

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isOwnerAuthenticated())) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid response ID" }, { status: 400 });
  }

  const rows = await sql<ResponseRow[]>`
    SELECT id, form_id, submission_key, answers, rating, ai_status,
           language, translation, sentiment, urgent, urgent_reason, created_at::text
    FROM response
    WHERE id = ${id}
    LIMIT 1
  `;
  const resp = rows[0];
  if (!resp) {
    return NextResponse.json({ error: "Response not found" }, { status: 404 });
  }

  const [form, business] = await Promise.all([getFormById(resp.form_id), getBusiness()]);
  if (!form || !business) {
    return NextResponse.json({ error: "Form or business not found" }, { status: 404 });
  }

  try {
    const draft = await generateReplyDraftWithGemini(
      business.name,
      form.questions,
      resp.answers,
      resp.translation,
      resp.language
    );
    return NextResponse.json({ reply: draft.reply });
  } catch (err) {
    console.error("Gemini reply-draft failed:", err);
    return NextResponse.json(
      { error: "Failed to generate reply draft. Please try again." },
      { status: 502 }
    );
  }
}
