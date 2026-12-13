import { after, NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { getFormByToken, isFormOpen } from "@/lib/forms";
import { analyzeResponseWithGemini } from "@/lib/gemini";
import { submitPayloadSchema, validateSubmissionAnswers } from "@/lib/schemas";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length > 128) {
    return NextResponse.json({ error: "Form not found" }, { status: 404 });
  }

  const form = await getFormByToken(token);
  if (!form) {
    return NextResponse.json({ error: "Form not found" }, { status: 404 });
  }

  if (form.status === "draft") {
    return NextResponse.json({ error: "This form is not published yet" }, { status: 410 });
  }

  if (!isFormOpen(form)) {
    return NextResponse.json(
      { error: "This form is no longer accepting responses" },
      { status: 410 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = submitPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid submission" },
      { status: 400 }
    );
  }

  const validated = validateSubmissionAnswers(form.questions, parsed.data.answers);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.message }, { status: 400 });
  }

  try {
    const result = await sql.begin(async (tx) => {
      const q = tx as unknown as typeof sql;

      const existing = await q<Array<{ id: string }>>`
        SELECT id FROM response
        WHERE submission_key = ${parsed.data.submissionKey}
        LIMIT 1
      `;
      if (existing.length > 0) {
        return { kind: "duplicate" as const, id: existing[0].id };
      }

      const incremented = await q<Array<{ id: string }>>`
        UPDATE form
        SET response_count = response_count + 1
        WHERE id = ${form.id}
          AND status = 'published'
          AND (expires_at IS NULL OR expires_at > NOW())
          AND (max_responses IS NULL OR response_count < max_responses)
        RETURNING id
      `;

      if (incremented.length === 0) {
        return { kind: "closed" as const };
      }

      const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
      const inserted = await q<Array<{ id: string }>>`
        INSERT INTO response (form_id, submission_key, answers, rating, ai_status)
        VALUES (
          ${form.id},
          ${parsed.data.submissionKey},
          ${sql.json(validated.answers)},
          ${validated.rating},
          ${hasGemini ? "pending" : "skipped"}
        )
        RETURNING id
      `;

      return { kind: "created" as const, id: inserted[0].id, hasGemini };
    });

    if (result.kind === "closed") {
      return NextResponse.json(
        { error: "This form is no longer accepting responses" },
        { status: 410 }
      );
    }

    if (result.kind === "created" && result.hasGemini) {
      const responseId = result.id;
      const questions = form.questions;
      const cleanAnswers = validated.answers;

      after(async () => {
        try {
          const analysis = await analyzeResponseWithGemini(questions, cleanAnswers);
          await sql`
            UPDATE response
            SET
              ai_status = 'done',
              language = ${analysis.language},
              translation = ${sql.json(analysis.translation)},
              sentiment = ${analysis.sentiment},
              urgent = ${analysis.urgent},
              urgent_reason = ${analysis.urgent_reason}
            WHERE id = ${responseId}
          `;
        } catch (err) {
          console.error("Background Gemini response analysis failed:", err);
          try {
            await sql`
              UPDATE response
              SET ai_status = 'failed'
              WHERE id = ${responseId}
            `;
          } catch (dbErr) {
            console.error("Failed to mark ai_status=failed:", dbErr);
          }
        }
      });
    }

    return NextResponse.json(
      { ok: true, id: result.id, duplicate: result.kind === "duplicate" },
      { status: result.kind === "duplicate" ? 200 : 201 }
    );
  } catch (err) {
    console.error("Failed to save response:", err);
    return NextResponse.json(
      { error: "Could not save your response. Please try again." },
      { status: 500 }
    );
  }
}
