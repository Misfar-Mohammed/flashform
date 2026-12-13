import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import postgres from "postgres";

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("DATABASE_URL is not set. Make sure .env.local is loaded.");
    process.exit(1);
  }

  const withDemo = process.argv.includes("--demo");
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

    let businessId: string;
    const existing = await sql<Array<{ id: string; name: string }>>`
      SELECT id, name FROM business LIMIT 1
    `;

    if (existing.length === 0) {
      const inserted = await sql<Array<{ id: string; name: string }>>`
        INSERT INTO business (name, google_review_url)
        VALUES ('Sari''s Bakery', 'https://g.page/r/example-saris-bakery/review')
        RETURNING id, name
      `;
      businessId = inserted[0].id;
      console.log(`Seeded business: ${inserted[0].name} (${businessId})`);
    } else {
      businessId = existing[0].id;
      console.log(`Business already exists: ${existing[0].name} (${businessId})`);
    }

    if (!withDemo) {
      return;
    }

    const existingForms = await sql<Array<{ id: string }>>`
      SELECT id FROM form WHERE business_id = ${businessId} LIMIT 1
    `;
    if (existingForms.length > 0) {
      console.log("Forms already exist; skipping --demo sample records.");
      return;
    }

    const orderQuestions = [
      { id: "q_name", type: "short_text", label: "Name", required: true },
      { id: "q_phone", type: "phone", label: "Phone or WhatsApp", required: true },
      { id: "q_item", type: "short_text", label: "Cake or pastry item", required: true },
      { id: "q_qty", type: "number", label: "Quantity", required: true },
      { id: "q_date", type: "date", label: "Pickup date", required: true },
      { id: "q_notes", type: "long_text", label: "Notes", required: false },
    ];

    const reviewQuestions = [
      { id: "q_rating", type: "rating", label: "Overall rating", required: true },
      { id: "q_item", type: "short_text", label: "What did you try?", required: false },
      { id: "q_comment", type: "long_text", label: "Your feedback", required: false },
    ];

    const orderToken = crypto.randomBytes(16).toString("base64url");
    const reviewToken = crypto.randomBytes(16).toString("base64url");

    const orderRows = await sql<Array<{ id: string }>>`
      INSERT INTO form (business_id, title, description, kind, mode, questions, status, token, max_responses, response_count)
      VALUES (
        ${businessId},
        'Weekend Cake Pre-Order',
        'Reserve fresh cakes and pastries for pickup.',
        'form',
        'classic',
        ${sql.json(orderQuestions)},
        'published',
        ${orderToken},
        20,
        4
      )
      RETURNING id
    `;

    const reviewRows = await sql<Array<{ id: string }>>`
      INSERT INTO form (business_id, title, description, kind, mode, questions, status, token, response_count)
      VALUES (
        ${businessId},
        'Sari''s Bakery Customer Feedback',
        'Tell us how your pastries and visit were today!',
        'review',
        'classic',
        ${sql.json(reviewQuestions)},
        'published',
        ${reviewToken},
        3
      )
      RETURNING id
    `;

    const orderFormId = orderRows[0].id;
    const reviewFormId = reviewRows[0].id;

    const demoOrders = [
      {
        answers: {
          q_name: "Ayu Lestari",
          q_phone: "+62 812 1111 2222",
          q_item: "Kue coklat ulang tahun tanpa kacang",
          q_qty: 1,
          q_date: new Date(Date.now() + 24 * 3600_000).toISOString().slice(0, 10),
          q_notes: "Tolong cepat besok pagi untuk acara anak, alergi kacang berat.",
        },
        language: "Indonesian",
        translation: {
          q_name: "Ayu Lestari",
          q_phone: "+62 812 1111 2222",
          q_item: "Nut-free chocolate birthday cake",
          q_qty: "1",
          q_date: new Date(Date.now() + 24 * 3600_000).toISOString().slice(0, 10),
          q_notes: "Please make it ready tomorrow morning for a kids event, severe nut allergy.",
        },
        sentiment: "neutral",
        urgent: true,
        urgent_reason: "Deadline within 24 hours and severe nut allergy safety requirement.",
      },
      {
        answers: {
          q_name: "Budi Santoso",
          q_phone: "+62 813 3333 4444",
          q_item: "Box isi 12 croissant mentega",
          q_qty: 2,
          q_date: new Date(Date.now() + 5 * 24 * 3600_000).toISOString().slice(0, 10),
          q_notes: "Ambil jam 10 pagi ya kak.",
        },
        language: "Indonesian",
        translation: {
          q_name: "Budi Santoso",
          q_phone: "+62 813 3333 4444",
          q_item: "Box of 12 butter croissants",
          q_qty: "2",
          q_date: new Date(Date.now() + 5 * 24 * 3600_000).toISOString().slice(0, 10),
          q_notes: "Pickup at 10 AM please.",
        },
        sentiment: "positive",
        urgent: false,
        urgent_reason: null,
      },
      {
        answers: {
          q_name: "Maya Tan",
          q_phone: "+62 815 5555 6666",
          q_item: "Pandan chiffon cake",
          q_qty: 1,
          q_date: new Date(Date.now() + 4 * 24 * 3600_000).toISOString().slice(0, 10),
          q_notes: "Less sweet if possible.",
        },
        language: "English",
        translation: {
          q_name: "Maya Tan",
          q_phone: "+62 815 5555 6666",
          q_item: "Pandan chiffon cake",
          q_qty: "1",
          q_date: new Date(Date.now() + 4 * 24 * 3600_000).toISOString().slice(0, 10),
          q_notes: "Less sweet if possible.",
        },
        sentiment: "positive",
        urgent: false,
        urgent_reason: null,
      },
      {
        answers: {
          q_name: "Rina Wijaya",
          q_phone: "+62 817 7777 8888",
          q_item: "Lapis legit",
          q_qty: 1,
          q_date: new Date(Date.now() + 6 * 24 * 3600_000).toISOString().slice(0, 10),
          q_notes: "Pesanan kemarin agak gosong di bagian pinggir, tolong dicek kali ini ya.",
        },
        language: "Indonesian",
        translation: {
          q_name: "Rina Wijaya",
          q_phone: "+62 817 7777 8888",
          q_item: "Lapis legit",
          q_qty: "1",
          q_date: new Date(Date.now() + 6 * 24 * 3600_000).toISOString().slice(0, 10),
          q_notes: "Yesterday's order was slightly burnt on the edges, please check carefully this time.",
        },
        sentiment: "negative",
        urgent: true,
        urgent_reason: "Customer complaint about previous burnt order.",
      },
    ];

    for (const item of demoOrders) {
      await sql`
        INSERT INTO response (
          form_id, submission_key, answers, rating, ai_status, language, translation, sentiment, urgent, urgent_reason
        )
        VALUES (
          ${orderFormId},
          ${crypto.randomUUID()},
          ${sql.json(item.answers)},
          ${null},
          'done',
          ${item.language},
          ${sql.json(item.translation)},
          ${item.sentiment},
          ${item.urgent},
          ${item.urgent_reason}
        )
      `;
    }

    const demoReviews = [
      {
        rating: 5,
        answers: {
          q_rating: 5,
          q_item: "Almond croissant",
          q_comment: "Rotinya hangat dan renyah sekali! Pelayanan ramah.",
        },
        language: "Indonesian",
        translation: {
          q_rating: "5",
          q_item: "Almond croissant",
          q_comment: "The pastry was warm and very crispy! Friendly service.",
        },
        sentiment: "positive",
        urgent: false,
        urgent_reason: null,
      },
      {
        rating: 2,
        answers: {
          q_rating: 2,
          q_item: "Iced matcha & cheesecake",
          q_comment: "Waited 25 minutes at pickup even though I pre-ordered, and my cake box was crushed.",
        },
        language: "English",
        translation: {
          q_rating: "2",
          q_item: "Iced matcha & cheesecake",
          q_comment: "Waited 25 minutes at pickup even though I pre-ordered, and my cake box was crushed.",
        },
        sentiment: "negative",
        urgent: true,
        urgent_reason: "Serious pickup delay and damaged product complaint.",
      },
      {
        rating: 4,
        answers: {
          q_rating: 4,
          q_item: "Cinnamon roll",
          q_comment: "Delicious frosting, would love decaf coffee on the menu too.",
        },
        language: "English",
        translation: {
          q_rating: "4",
          q_item: "Cinnamon roll",
          q_comment: "Delicious frosting, would love decaf coffee on the menu too.",
        },
        sentiment: "positive",
        urgent: false,
        urgent_reason: null,
      },
    ];

    for (const rev of demoReviews) {
      await sql`
        INSERT INTO response (
          form_id, submission_key, answers, rating, ai_status, language, translation, sentiment, urgent, urgent_reason
        )
        VALUES (
          ${reviewFormId},
          ${crypto.randomUUID()},
          ${sql.json(rev.answers)},
          ${rev.rating},
          'done',
          ${rev.language},
          ${sql.json(rev.translation)},
          ${rev.sentiment},
          ${rev.urgent},
          ${rev.urgent_reason}
        )
      `;
    }

    console.log("Seeded demo forms and 7 sample responses.");
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
