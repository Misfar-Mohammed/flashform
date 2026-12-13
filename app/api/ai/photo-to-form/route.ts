import { NextRequest, NextResponse } from "next/server";
import { isOwnerAuthenticated } from "@/lib/auth";
import { sql } from "@/lib/db";
import { type FormRow, generateFormToken, getBusiness } from "@/lib/forms";
import { generateFormFromPhotoWithGemini } from "@/lib/gemini";
import { photoToFormInputSchema } from "@/lib/schemas";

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

  const parsed = photoToFormInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid photo payload" },
      { status: 400 }
    );
  }

  const business = await getBusiness();
  if (!business) {
    return NextResponse.json({ error: "Business not initialized" }, { status: 404 });
  }

  let draft: Awaited<ReturnType<typeof generateFormFromPhotoWithGemini>>;
  try {
    draft = await generateFormFromPhotoWithGemini(
      parsed.data.imageBase64,
      parsed.data.mimeType,
      business.name
    );
  } catch (err) {
    console.error("Gemini photo-to-form failed:", err);
    return NextResponse.json(
      { error: "Could not read form from photo. Try a clearer photo or describe it above." },
      { status: 502 }
    );
  }

  const token = generateFormToken();
  const rows = await sql<FormRow[]>`
    INSERT INTO form (
      business_id, title, description, kind, mode, questions, status, token
    )
    VALUES (
      ${business.id},
      ${draft.title},
      ${draft.description},
      ${draft.kind},
      'classic',
      ${sql.json(draft.questions)},
      'draft',
      ${token}
    )
    RETURNING id, business_id, title, description, kind, mode, questions, status, token,
              expires_at::text, max_responses, response_count, created_at::text
  `;

  return NextResponse.json({ form: rows[0] }, { status: 201 });
}
