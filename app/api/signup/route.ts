import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  hashPassword,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  shouldUseSecureCookie,
} from "@/lib/auth";
import { sql } from "@/lib/db";
import { type BusinessRow, generateFormToken } from "@/lib/forms";
import { generateOnboardingStarterForm } from "@/lib/gemini";
import { questionSchema, signupSchema } from "@/lib/schemas";
import { z } from "zod";

const signupWithStarterSchema = signupSchema.extend({
  starterForm: z
    .object({
      title: z.string().trim().min(1).max(160),
      description: z.string().trim().max(1000).default(""),
      kind: z.enum(["form", "review"]).default("form"),
      questions: z.array(questionSchema).min(1).max(15),
    })
    .optional(),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = signupWithStarterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid signup details" },
      { status: 400 }
    );
  }

  const emailLower = parsed.data.email.toLowerCase();
  const existing = await sql<Array<{ id: string }>>`
    SELECT id FROM business WHERE LOWER(owner_email) = ${emailLower} LIMIT 1
  `;
  if (existing.length > 0) {
    return NextResponse.json(
      { error: "An account with this email already exists" },
      { status: 400 }
    );
  }

  const passwordHash = hashPassword(parsed.data.password);
  const logoUrl =
    parsed.data.logo_url && parsed.data.logo_url.length > 0 ? parsed.data.logo_url : null;
  const accentColor =
    parsed.data.accent_color && parsed.data.accent_color.length > 0
      ? parsed.data.accent_color
      : "#4f46e5";

  const created = await sql<BusinessRow[]>`
    INSERT INTO business (
      name, owner_email, password_hash, industry, goal, logo_url, accent_color
    )
    VALUES (
      ${parsed.data.businessName},
      ${emailLower},
      ${passwordHash},
      ${parsed.data.industry},
      ${parsed.data.goal},
      ${logoUrl},
      ${accentColor}
    )
    RETURNING id, name, owner_email, industry, goal, google_review_url, logo_url, accent_color
  `;
  const business = created[0];

  // Create an AI-tailored starter draft form inside the same app
  let starter = parsed.data.starterForm;
  if (!starter && process.env.GEMINI_API_KEY?.trim()) {
    try {
      starter = await generateOnboardingStarterForm(
        business.name,
        parsed.data.industry,
        parsed.data.goal
      );
    } catch (err) {
      console.error("Onboarding starter form generation failed (non-blocking):", err);
    }
  }

  let starterFormId: string | null = null;
  if (starter) {
    const token = generateFormToken();
    const formRows = await sql<Array<{ id: string }>>`
      INSERT INTO form (
        business_id, title, description, kind, mode, questions, status, token
      )
      VALUES (
        ${business.id},
        ${starter.title},
        ${starter.description},
        ${starter.kind},
        'classic',
        ${sql.json(starter.questions)},
        'draft',
        ${token}
      )
      RETURNING id
    `;
    starterFormId = formRows[0]?.id ?? null;
  }

  const sessionToken = createSessionToken(business.id);
  const isHttps = shouldUseSecureCookie();

  const response = NextResponse.json(
    { ok: true, business, starterFormId },
    { status: 201 }
  );
  response.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttps,
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  return response;
}
