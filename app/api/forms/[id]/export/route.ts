import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isOwnerAuthenticated } from "@/lib/auth";
import { getFormById, listResponses } from "@/lib/forms";

const uuidSchema = z.string().uuid();

function sanitizeCsvCell(value: unknown): string {
  let str = "";
  if (value === undefined || value === null) {
    str = "";
  } else if (Array.isArray(value)) {
    str = value.join(", ");
  } else {
    str = String(value);
  }

  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }

  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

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

  const responses = await listResponses(id);

  const headers = [
    "Submitted At (UTC)",
    "Rating",
    "AI Status",
    "Language",
    "Sentiment",
    "Urgent",
    "Urgent Reason",
    ...form.questions.flatMap((q) => [q.label, `${q.label} (English AI)`]),
  ];

  const lines = [headers.map(sanitizeCsvCell).join(",")];

  for (const r of responses) {
    const row = [
      r.created_at,
      r.rating ?? "",
      r.ai_status,
      r.language ?? "",
      r.sentiment ?? "",
      r.urgent ? "YES" : "NO",
      r.urgent_reason ?? "",
      ...form.questions.flatMap((q) => [
        r.answers[q.id] ?? "",
        r.translation?.[q.id] ?? "",
      ]),
    ];
    lines.push(row.map(sanitizeCsvCell).join(","));
  }

  const csvBody = `\uFEFF${lines.join("\r\n")}`;
  const slug = form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "responses";

  return new NextResponse(csvBody, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}-responses.csv"`,
    },
  });
}
