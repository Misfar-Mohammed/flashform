import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isOwnerAuthenticated } from "@/lib/auth";
import { sql } from "@/lib/db";
import type { ResponseRow } from "@/lib/form-utils";
import { getFormById } from "@/lib/forms";
import { generateActionListWithGemini } from "@/lib/gemini";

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
    return NextResponse.json({ error: "Invalid form ID" }, { status: 400 });
  }

  const form = await getFormById(id);
  if (!form) {
    return NextResponse.json({ error: "Form not found" }, { status: 404 });
  }

  const responses = await sql<ResponseRow[]>`
    SELECT id, form_id, submission_key, answers, rating, ai_status,
           language, translation, sentiment, urgent, urgent_reason, created_at::text
    FROM response
    WHERE form_id = ${id}
    ORDER BY created_at DESC
    LIMIT 100
  `;

  if (responses.length === 0) {
    return NextResponse.json(
      { error: "At least one response is required to build an action list" },
      { status: 400 }
    );
  }

  const redactedQuestionIds = new Set(
    form.questions
      .filter(
        (q) =>
          q.type === "email" ||
          q.type === "phone" ||
          /\b(email|phone|whatsapp|contact)\b/i.test(q.label)
      )
      .map((q) => q.id)
  );

  const sanitizedResponses = responses.map((r) => {
    const cleanAnswers: Record<string, unknown> = {};
    for (const [qId, val] of Object.entries(r.answers ?? {})) {
      if (!redactedQuestionIds.has(qId)) {
        cleanAnswers[qId] = val;
      }
    }

    let cleanTranslation: Record<string, string> | null = null;
    if (r.translation) {
      cleanTranslation = {};
      for (const [qId, val] of Object.entries(r.translation)) {
        if (!redactedQuestionIds.has(qId)) {
          cleanTranslation[qId] = val;
        }
      }
    }

    return {
      created_at: r.created_at,
      rating: r.rating,
      sentiment: r.sentiment,
      urgent: r.urgent,
      answers: cleanAnswers,
      translation: cleanTranslation,
    };
  });

  try {
    const result = await generateActionListWithGemini(
      form.title,
      form.questions,
      sanitizedResponses
    );
    return NextResponse.json({ tasks: result.tasks, responseCount: responses.length });
  } catch (err) {
    console.error("Gemini action list failed:", err);
    return NextResponse.json(
      { error: "Could not generate action list. Please try again." },
      { status: 502 }
    );
  }
}
