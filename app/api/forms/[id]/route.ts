import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isOwnerAuthenticated } from "@/lib/auth";
import { sql } from "@/lib/db";
import { type FormRow, getFormById, sanitizeQuestions } from "@/lib/forms";
import { updateFormSchema } from "@/lib/schemas";

const uuidSchema = z.string().uuid();

export async function GET(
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

  return NextResponse.json({ form });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isOwnerAuthenticated())) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid form ID" }, { status: 400 });
  }

  const existing = await getFormById(id);
  if (!existing) {
    return NextResponse.json({ error: "Form not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = updateFormSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid update payload" },
      { status: 400 }
    );
  }

  const nextTitle = parsed.data.title ?? existing.title;
  const nextDescription =
    parsed.data.description !== undefined ? parsed.data.description : existing.description;
  const nextKind = parsed.data.kind ?? existing.kind;
  const nextMode = parsed.data.mode ?? existing.mode;
  const nextQuestions =
    parsed.data.questions !== undefined
      ? sanitizeQuestions(parsed.data.questions)
      : existing.questions;
  const nextStatus = parsed.data.status ?? existing.status;
  const nextExpiresAt =
    parsed.data.expires_at !== undefined ? parsed.data.expires_at : existing.expires_at;
  const nextMaxResponses =
    parsed.data.max_responses !== undefined ? parsed.data.max_responses : existing.max_responses;

  if (nextStatus === "published" && nextQuestions.length === 0) {
    return NextResponse.json(
      { error: "Add at least one question before publishing" },
      { status: 400 }
    );
  }

  const rows = await sql<FormRow[]>`
    UPDATE form
    SET
      title = ${nextTitle},
      description = ${nextDescription},
      kind = ${nextKind},
      mode = ${nextMode},
      questions = ${sql.json(nextQuestions)},
      status = ${nextStatus},
      expires_at = ${nextExpiresAt},
      max_responses = ${nextMaxResponses}
    WHERE id = ${id}
    RETURNING id, business_id, title, description, kind, mode, questions, status, token,
              expires_at::text, max_responses, response_count, created_at::text
  `;

  return NextResponse.json({ form: rows[0] });
}

export async function DELETE(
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

  const deleted = await sql<Array<{ id: string }>>`
    DELETE FROM form WHERE id = ${id} RETURNING id
  `;

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Form not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
