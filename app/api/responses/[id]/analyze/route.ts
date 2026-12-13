import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isOwnerAuthenticated } from "@/lib/auth";
import { sql } from "@/lib/db";
import type { ResponseRow } from "@/lib/form-utils";
import { getFormById } from "@/lib/forms";
import { analyzeResponseWithGemini } from "@/lib/gemini";

const uuidSchema = z.string().uuid();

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

  const form = await getFormById(resp.form_id);
  if (!form) {
    return NextResponse.json({ error: "Form not found" }, { status: 404 });
  }

  try {
    const analysis = await analyzeResponseWithGemini(form.questions, resp.answers);
    const updated = await sql<ResponseRow[]>`
      UPDATE response
      SET
        ai_status = 'done',
        language = ${analysis.language},
        translation = ${sql.json(analysis.translation)},
        sentiment = ${analysis.sentiment},
        urgent = ${analysis.urgent},
        urgent_reason = ${analysis.urgent_reason}
      WHERE id = ${id}
      RETURNING id, form_id, submission_key, answers, rating, ai_status,
                language, translation, sentiment, urgent, urgent_reason, created_at::text
    `;
    return NextResponse.json({ response: updated[0] });
  } catch (err) {
    console.error("Retry Gemini analysis failed:", err);
    await sql`
      UPDATE response SET ai_status = 'failed' WHERE id = ${id}
    `;
    return NextResponse.json(
      { error: "AI analysis failed. Check GEMINI_API_KEY and try again." },
      { status: 502 }
    );
  }
}
