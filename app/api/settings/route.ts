import { NextRequest, NextResponse } from "next/server";
import { isOwnerAuthenticated } from "@/lib/auth";
import { sql } from "@/lib/db";
import { type BusinessRow, getBusiness } from "@/lib/forms";
import { settingsSchema } from "@/lib/schemas";

export async function GET() {
  if (!(await isOwnerAuthenticated())) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }

  const business = await getBusiness();
  if (!business) {
    return NextResponse.json({ error: "Business not found" }, { status: 404 });
  }

  return NextResponse.json({ business });
}

export async function PATCH(request: NextRequest) {
  if (!(await isOwnerAuthenticated())) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid settings" },
      { status: 400 }
    );
  }

  const business = await getBusiness();
  if (!business) {
    return NextResponse.json({ error: "Business not found" }, { status: 404 });
  }

  const nextGoogleUrl =
    parsed.data.google_review_url && parsed.data.google_review_url.length > 0
      ? parsed.data.google_review_url
      : null;
  const nextLogoUrl =
    parsed.data.logo_url && parsed.data.logo_url.length > 0
      ? parsed.data.logo_url
      : null;
  const nextAccentColor =
    parsed.data.accent_color && parsed.data.accent_color.length > 0
      ? parsed.data.accent_color
      : null;
  const nextIndustry =
    parsed.data.industry !== undefined ? parsed.data.industry || null : business.industry;
  const nextGoal =
    parsed.data.goal !== undefined ? parsed.data.goal || null : business.goal;

  const rows = await sql<BusinessRow[]>`
    UPDATE business
    SET
      name = ${parsed.data.name},
      industry = ${nextIndustry},
      goal = ${nextGoal},
      google_review_url = ${nextGoogleUrl},
      logo_url = ${nextLogoUrl},
      accent_color = ${nextAccentColor}
    WHERE id = ${business.id}
    RETURNING id, name, owner_email, industry, goal, google_review_url, logo_url, accent_color
  `;

  return NextResponse.json({ business: rows[0] });
}
