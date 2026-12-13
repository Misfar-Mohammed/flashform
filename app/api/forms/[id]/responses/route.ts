import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isOwnerAuthenticated } from "@/lib/auth";
import { getFormById, listResponses } from "@/lib/forms";

const uuidSchema = z.string().uuid();

export async function GET(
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

  const form = await getFormById(id);
  if (!form) {
    return NextResponse.json({ error: "Form not found" }, { status: 404 });
  }

  const urgentOnly = request.nextUrl.searchParams.get("urgent") === "true";
  const responses = await listResponses(id, urgentOnly);

  return NextResponse.json({ form, responses });
}
