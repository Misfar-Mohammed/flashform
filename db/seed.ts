import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("DATABASE_URL is not set. Make sure .env.local is loaded.");
    process.exit(1);
  }

  const isLocal =
    databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1");
  const sql = postgres(databaseUrl, {
    max: 1,
    prepare: false,
    ssl: isLocal ? false : "require",
  });

  try {
    const schemaPath = path.join(process.cwd(), "db", "schema.sql");
    const schemaSql = fs.readFileSync(schemaPath, "utf8");
    await sql.unsafe(schemaSql);

    const existing = await sql<Array<{ id: string; name: string }>>`
      SELECT id, name FROM business LIMIT 1
    `;

    if (existing.length === 0) {
      const inserted = await sql<Array<{ id: string; name: string }>>`
        INSERT INTO business (name, google_review_url)
        VALUES ('Sari''s Bakery', 'https://g.page/r/example-saris-bakery/review')
        RETURNING id, name
      `;
      console.log(`Seeded business: ${inserted[0].name} (${inserted[0].id})`);
    } else {
      console.log(`Business already exists: ${existing[0].name} (${existing[0].id})`);
    }
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
