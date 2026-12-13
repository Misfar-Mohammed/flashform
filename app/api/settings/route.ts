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

  const rows = await sql<BusinessRow[]>`
    UPDATE business
    SET
      name = ${parsed.data.name},
      google_review_url = ${nextGoogleUrl}
    WHERE id = ${business.id}
    RETURNING id, name, google_review_url, logo_url, accent_color
  `;

  return NextResponse.json({ business: rows[0] });
}
