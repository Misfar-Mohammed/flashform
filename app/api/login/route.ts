import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  shouldUseSecureCookie,
  verifyDemoPassword,
  verifyPassword,
} from "@/lib/auth";
import { sql } from "@/lib/db";
import { loginSchema } from "@/lib/schemas";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Password is required" },
      { status: 400 }
    );
  }

  let businessId: string | undefined;

  if (parsed.data.email) {
    const emailLower = parsed.data.email.toLowerCase();
    const rows = await sql<Array<{ id: string; password_hash: string | null }>>`
      SELECT id, password_hash
      FROM business
      WHERE LOWER(owner_email) = ${emailLower}
      LIMIT 1
    `;
    const account = rows[0];
    if (!account || !verifyPassword(parsed.data.password, account.password_hash)) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }
    businessId = account.id;
  } else {
    if (!process.env.DEMO_PASSWORD) {
      return NextResponse.json(
        { error: "Workspace login is not configured on the server" },
        { status: 500 }
      );
    }
    if (!verifyDemoPassword(parsed.data.password)) {
      return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
    }
  }

  const token = createSessionToken(businessId);
  const isHttps = shouldUseSecureCookie();

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttps,
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  return response;
}
