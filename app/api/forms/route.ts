import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isOwnerAuthenticated } from "@/lib/auth";
import { sql } from "@/lib/db";
import {
  type FormRow,
  generateFormToken,
  generateQuestionId,
  getBusiness,
  listForms,
  sanitizeQuestions,
} from "@/lib/forms";
import { createFormSchema, type Question } from "@/lib/schemas";
import { getTemplateBySlug } from "@/lib/templates";

const postBodySchema = z.union([
  z.object({ templateSlug: z.string().trim().min(1) }),
  z.object({ blank: z.literal(true) }),
  createFormSchema,
]);

export async function GET() {
  if (!(await isOwnerAuthenticated())) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }

  const business = await getBusiness();
  if (!business) {
    return NextResponse.json({ error: "Business not initialized" }, { status: 404 });
  }

  const forms = await listForms(business.id);
  return NextResponse.json({ forms });
}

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

  const parsed = postBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid form payload" },
      { status: 400 }
    );
  }

  const business = await getBusiness();
  if (!business) {
    return NextResponse.json({ error: "Business not initialized" }, { status: 404 });
  }

  let title = "Untitled Form";
  let description = "";
  let kind: "form" | "review" = "form";
  let mode: "classic" | "chat" = "classic";
  let questions: Question[] = [
    {
      id: generateQuestionId(),
      type: "short_text",
      label: "Your name",
      required: true,
    },
  ];
  let expiresAt: string | null = null;
  let maxResponses: number | null = null;

  if ("templateSlug" in parsed.data) {
    const tpl = getTemplateBySlug(parsed.data.templateSlug);
    if (!tpl) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }
    title = tpl.title;
    description = tpl.description;
    kind = tpl.kind;
    questions = tpl.questions.map((q) => ({
      ...q,
      id: generateQuestionId(),
    }));
  } else if (!("blank" in parsed.data)) {
    title = parsed.data.title;
    description = parsed.data.description;
    kind = parsed.data.kind;
    mode = parsed.data.mode;
    questions = sanitizeQuestions(parsed.data.questions);
    expiresAt = parsed.data.expires_at ?? null;
    maxResponses = parsed.data.max_responses ?? null;
  }

  const token = generateFormToken();
  const rows = await sql<FormRow[]>`
    INSERT INTO form (
      business_id, title, description, kind, mode, questions, status, token, expires_at, max_responses
    )
    VALUES (
      ${business.id},
      ${title},
      ${description},
      ${kind},
      ${mode},
      ${sql.json(questions)},
      'draft',
      ${token},
      ${expiresAt},
      ${maxResponses}
    )
    RETURNING id, business_id, title, description, kind, mode, questions, status, token,
              expires_at::text, max_responses, response_count, created_at::text
  `;

  return NextResponse.json({ form: rows[0] }, { status: 201 });
}
