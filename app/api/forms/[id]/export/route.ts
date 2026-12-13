import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isOwnerAuthenticated } from "@/lib/auth";
import { getFormById, listResponses } from "@/lib/forms";

const uuidSchema = z.string().uuid();

function normalizeCell(value: unknown): string {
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
  return str;
}

function sanitizeCsvCell(value: unknown): string {
  const str = normalizeCell(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildExcelXml(headers: string[], rows: unknown[][], sheetName: string): string {
  const safeSheet = escapeXml(sheetName.replace(/[\\/?*[\]:]/g, " ").slice(0, 31) || "Responses");
  const headerXml = `<Row>${headers
    .map((h) => `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(normalizeCell(h))}</Data></Cell>`)
    .join("")}</Row>`;

  const bodyXml = rows
    .map(
      (r) =>
        `<Row>${r
          .map(
            (cell) =>
              `<Cell><Data ss:Type="String">${escapeXml(normalizeCell(cell))}</Data></Cell>`
          )
          .join("")}</Row>`
    )
    .join("");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<?mso-application progid="Excel.Sheet"?>',
    '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">',
    "<Styles>",
    '<Style ss:ID="Header"><Font ss:Bold="1"/><Interior ss:Color="#EEF2FF" ss:Pattern="Solid"/></Style>',
    "</Styles>",
    `<Worksheet ss:Name="${safeSheet}">`,
    `<Table>${headerXml}${bodyXml}</Table>`,
    "</Worksheet>",
    "</Workbook>",
  ].join("");
}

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

  const rows = responses.map((r) => [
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
  ]);

  const slug =
    form.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "responses";

  const format = request.nextUrl.searchParams.get("format");
  if (format === "excel") {
    const xml = buildExcelXml(headers, rows, form.title);
    return new NextResponse(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.ms-excel; charset=utf-8",
        "Content-Disposition": `attachment; filename="${slug}-responses.xls"`,
      },
    });
  }

  const lines = [
    headers.map(sanitizeCsvCell).join(","),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(",")),
  ];
  const csvBody = `\uFEFF${lines.join("\r\n")}`;

  return new NextResponse(csvBody, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}-responses.csv"`,
    },
  });
}
