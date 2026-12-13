<p align="center">
  <img src="./public/flashform-logo.png" alt="FlashForm Logo" height="68" />
</p>

<h1 align="center">FlashForm: AI-Powered Temporary Forms and Reviews for Small Businesses</h1>

<p align="center">
  <em>Turn one sentence or a paper photo into a live, multilingual, auto-closing form or review page in seconds.</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=next.js" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase PostgreSQL" />
  <img src="https://img.shields.io/badge/Gemini_AI-Structured_Outputs-4F46E5?style=flat-square&logo=google&logoColor=white" alt="Gemini AI" />
  <img src="https://img.shields.io/badge/Vercel-Live-000000?style=flat-square&logo=vercel" alt="Vercel Live" />
  <a href="https://youtu.be/oyLXzH4-ANs"><img src="https://img.shields.io/badge/Demo_Video-YouTube-FF0000?style=flat-square&logo=youtube&logoColor=white" alt="Demo Video" /></a>
</p>

<p align="center">
  <a href="https://flashform-iota.vercel.app/"><strong>🚀 Live Demo</strong></a> ·
  <a href="https://youtu.be/oyLXzH4-ANs"><strong>🎬 Watch Video</strong></a> ·
  <a href="./FlashForm_Pitch.pptx"><strong>📊 Pitch Deck</strong></a> ·
  <a href="https://github.com/Misfar-Mohammed/flashform"><strong>💻 GitHub</strong></a> ·
  <a href="#-api-reference"><strong>🔌 API Reference</strong></a> ·
  <a href="#-setup--deployment"><strong>⚙️ Setup</strong></a>
</p>

<p align="center">
  <a href="https://youtu.be/oyLXzH4-ANs">
    <img src="https://img.youtube.com/vi/oyLXzH4-ANs/hqdefault.jpg" alt="Watch FlashForm Demo Video on YouTube" width="600" />
  </a>
  <br />
  <sub><em>▶ Click to watch the full narrated walkthrough of FlashForm (personal &amp; business benefits, live screenshots, and Google Gemini API architecture).</em></sub>
</p>

---

## 💡 The Problem → The FlashForm Fix

Small sellers (bakeries, salons, event organizers, freelancers) lose orders and feedback inside messy chat threads.

| Without FlashForm | With FlashForm |
|---|---|
| ❌ Orders & bookings buried across WhatsApp/DMs | ✅ One shareable link or QR code with structured fields |
| ❌ Old links stay open past stock or deadlines | ✅ Auto-closes at expiry timestamp or max response limit |
| ❌ Mixed-language replies take manual translation | ✅ Instant English translation + sentiment & urgency flags |
| ❌ Hours spent reading long feedback threads | ✅ AI Insights, Q&A ("Ask your responses"), and Action Lists |
| ❌ Risky review gating on public review links | ✅ Equal **Leave a Google Review** button for every reviewer |

---

## 🌟 Why FlashForm? (Benefits for Business & Personal Use)

FlashForm replaces messy chat threads and clunky form builders with one fast, AI-assisted workflow — so anyone can **create, share, fill, and understand** a form in seconds.

### 🏪 For Small Businesses
- **Capture orders & bookings cleanly:** Bakeries, salons, car sellers, and freelancers collect structured orders, dates, and preferences via one link or QR code.
- **Stop managing dead links:** Forms automatically close at a set expiry date/time or response limit.
- **Break language barriers:** Customers fill forms in their own language; owners get English translations, sentiment, and urgency flags automatically.
- **Save hours reading responses:** Generate AI summaries, checkable action lists, editable reply drafts, and CSV/Excel exports in one click.

### 👤 For Personal & Community Use
- **Event RSVPs & meetups:** Spin up a registration form in one sentence and close it once seats are full.
- **Group orders & polls:** Collect preferences for team lunches, gifts, or trips without losing messages in group chats.
- **Zero friction for guests:** Anyone can open the link on their phone with **no account needed**, reply using **Chat-to-Fill**, or dictate **voice answers**.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
  U[Owner / Customer Browser] -->|HTTPS| N[Next.js 16 App Router<br/>Pages & Route Handlers]
  N -->|Plain SQL · prepare: false · SSL<br/>Transaction Pooler :6543| DB[(Supabase PostgreSQL<br/>RLS Enabled)]
  N -->|Structured JSON · Zod Schema<br/>Fallback: 3.8-flash → 3.5-flash-lite| AI[Gemini Interactions API<br/>@google/genai]
```

---

## ✨ Working Features

### 🧑‍💼 Owner Workspace
- **Business Signup & AI Onboarding (`/signup`):** Register with `scrypt`-hashed password, industry, goal, brand colour, and uploaded logo (`<= 150 KB` or URL), with an in-app AI starter form preview (`POST /api/ai/onboarding`).
- **Session Auth (`/`, `/api/login`, `/api/logout`):** Supports business email + password login and workspace demo password (`DEMO_PASSWORD`) with HMAC-signed `httpOnly` cookies (`SameSite=Lax`, `Secure` in production).
- **Dashboard & 9 Templates (`/dashboard`, `/templates`, `/forms/new`):** Live metrics (active forms, total responses, average rating, urgent count) plus `Order`, `Booking`, `Event registration`, `Job application`, `Complaint`, `Quote request`, `Restaurant review`, `Salon or service review`, and `Freelancer testimonial`.
- **Smart Form Editor (`/forms/[id]/edit`):** Add, edit, delete, and reorder (up/down) questions across 9 field types (`short_text`, `long_text`, `single_choice`, `multi_choice`, `number`, `date`, `email`, `phone`, `rating`), switch `Classic` / `Chat` mode, set expiry & response limits, and preview live on mobile.
- **Share & QR Code (`/forms/[id]/share`):** Generates links from `PUBLIC_BASE_URL` (or live host), downloadable QR PNGs (`qrcode`), one-click copy, and manual close/reopen controls.
- **Responses, Triage & Exports (`/forms/[id]/responses`):** Plain-text response table, urgent filter, detail drawer with **Retry AI** and **Draft reply**, plus **Export CSV** and **Export Excel (`.xls`)** with formula-injection protection (`=`, `+`, `-`, `@` prefixed with `'`).
- **Review Flow & Branding (`/settings`, `/f/[token]/done`):** Configure business name, industry, goal, uploaded logo, brand colour, and HTTPS Google review URL. Every reviewer sees the exact same **Leave a Google Review** button regardless of rating.

### 📱 Public Respondent Experience (`/f/[token]`)
- **Zero-Account Mobile Forms (Classic & Chat Mode):** Touch-friendly single-column layout with client + server Zod validation, double-submit deduplication (`submission_key`), and atomic transactional enforcement of expiry and response limits (`/f/[token]/closed`).
- **Live Language Translation Everywhere:** Built-in language selector (`Indonesian`, `Malay`, `Spanish`, `French`, `Arabic`, `Chinese`, `Japanese`, `Tamil`, `Hindi`) translates the form title, description, questions, choice options, and **Chat to fill** conversation on demand (`POST /api/public/[token]/translate`).
- **One-by-One Chat-to-Fill:** Conversational assistant (`POST /api/public/[token]/autofill`) asks unanswered questions **one at a time** in the respondent's language and populates fields in real time (disabled on `review` forms to comply with review policy).
- **Voice Answers & Smart Follow-up:** Record short voice answers (`POST /api/public/[token]/transcribe`, audio never stored) and edit the transcript before submitting; vague text answers trigger at most one optional clarifying question with a **Skip** button (`POST /api/public/[token]/follow-up`).

---

## 🤖 How Google Gemini API Powers FlashForm

All AI features run securely on the server through **Google's Gemini Interactions API** (`@google/genai`, `client.interactions.create`) with Zod-derived JSON schemas (`z.toJSONSchema`), no slow `429` retry backoff, and instant fallback (`gemini-3.8-flash` → `gemini-3.5-flash-lite`).

**Why the Google Gemini API is essential here:**
- **One API for text, vision, audio & translation:** Generates forms from one sentence, reads paper-form photos, transcribes voice answers, and translates live between languages without juggling multiple AI vendors.
- **Reliable structured outputs:** JSON schemas ensure every draft form, triage flag, insight summary, and action item matches our exact app format before rendering.
- **Speed & resilience:** Automatic fallback keeps forms fast, and responses are always saved *before* background AI analysis runs — so nothing is ever lost.

| Feature | Endpoint | What It Does |
|---|---|---|
| **Describe to Form** | `POST /api/ai/generate-form` | Turns one sentence into a 3–10 question editable draft, filtering sensitive fields |
| **Photo to Form** | `POST /api/ai/photo-to-form` | Converts a paper form photo (`<= 3 MB`, not stored) into a digital draft |
| **Form Improver & Tone Rewrite** | `POST /api/ai/improve-form`, `/rewrite-tone` | Suggests up to 3 improvements or friendly/formal rewrites, applied only on **Apply** |
| **Translation & Urgent Triage** | Next.js `after()` + `/api/responses/[id]/analyze` | Saves responses first, then detects language, translates to English, and flags urgent items |
| **Insights, Ask & Action List** | `POST /api/forms/[id]/insights`, `/ask`, `/actions` | Summarizes up to 100 responses (email & phone redacted), answers questions strictly from saved data, and builds a to-do list |
| **Private Reply Draft** | `POST /api/responses/[id]/reply-draft` | Drafts an editable reply in the customer's language without promising refunds, prices, or dates |
| **Respondent Helpers** | `POST /api/public/[token]/translate`, `/autofill`, `/follow-up`, `/transcribe` | Rate-limited live translation, one-by-one chat filling, optional follow-up, and voice transcription |

---

## 🔌 API Reference

FlashForm connects to **Google's Gemini Interactions API** (`@google/genai`, `client.interactions.create`) strictly from server-side **Next.js App Router REST API routes** (23 endpoints total — 14 AI-powered). All keys stay on the server; outputs are validated with Zod (`z.toJSONSchema`).

### Auth & Workspace Settings
| Route | Purpose |
|---|---|
| `POST /api/signup` | Create business account (`scrypt` password hash, logo, brand colour) |
| `POST /api/login` | Sign in with business email + password or `DEMO_PASSWORD` |
| `POST /api/logout` | Clear HMAC-signed session cookie |
| `GET / PATCH /api/settings` | Read or update business profile, logo, brand colour, and Google review URL |

### Owner Forms, Responses & Exports
| Route | Purpose |
|---|---|
| `GET / POST /api/forms` | List or create forms |
| `GET / PATCH / DELETE /api/forms/[id]` | Manage a single form, expiry, response limit, and open/closed state |
| `GET /api/forms/[id]/responses` | Fetch saved responses for a form |
| `GET /api/forms/[id]/export` | Export responses as CSV or Excel (`.xls`) with formula-injection protection |

### Owner AI APIs (Login Required · Gemini Interactions API)
| Route | Purpose |
|---|---|
| `POST /api/ai/onboarding` | Preview an AI-tailored starter form during business signup |
| `POST /api/ai/generate-form` | Describe-to-form draft from a single sentence |
| `POST /api/ai/photo-to-form` | Photo-to-form draft from a paper form image (`<= 3 MB`, not stored) |
| `POST /api/ai/improve-form` | Suggest up to 3 clearer or missing questions |
| `POST /api/ai/rewrite-tone` | Rewrite form text as friendly or formal with preview |
| `POST /api/forms/[id]/insights` | Summarize up to 100 responses (email & phone redacted) |
| `POST /api/forms/[id]/ask` | Answer owner questions strictly from saved responses |
| `POST /api/forms/[id]/actions` | Turn responses into a checkable, prioritized action list |
| `POST /api/responses/[id]/analyze` | Retry translation, sentiment, and urgency triage on a response |
| `POST /api/responses/[id]/reply-draft` | Draft an editable reply in the customer's language (never auto-sent) |

### Public Respondent APIs (No Account Needed · Rate-Limited)
| Route | Purpose |
|---|---|
| `POST /api/public/[token]/submit` | Validate and save submission atomically (enforces expiry & limit) |
| `POST /api/public/[token]/translate` | Live-translate form title, description, questions, options, and chat |
| `POST /api/public/[token]/autofill` | One-by-one Chat-to-Fill assistant (disabled on `review` forms) |
| `POST /api/public/[token]/follow-up` | One optional clarifying question for vague text answers (with Skip) |
| `POST /api/public/[token]/transcribe` | Voice-to-text answer transcription (audio never stored) |

---

## 🔒 Security & Reliability

- **Row-Level Security:** RLS enabled on `business`, `form`, and `response` in [db/schema.sql](./db/schema.sql) with no public policies; all database access runs server-side with parameterized SQL (`postgres.js`, `prepare: false`, SSL).
- **Auth & Input Safety:** `scrypt` password hashing, HMAC-SHA256 `httpOnly` session cookies (`secure` in production), Zod v4 validation, plain-text answer rendering, untrusted-data prompt rules, and rate-limited public AI endpoints.
- **Fault Tolerance:** Responses are saved *before* background AI analysis (`after()`); if AI fails or is rate-limited, submissions still succeed and owners can click **Retry AI**.

---

## ⚙️ Setup & Deployment

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure `.env.local`:** Copy `.env.example` to `.env.local` and set:
   - `DATABASE_URL` — Supabase Transaction pooler URI (port `6543`)
   - `GEMINI_API_KEY` and `GEMINI_MODEL` (`gemini-3.8-flash`)
   - `DEMO_PASSWORD` and `SESSION_SECRET` (at least 16 characters)
   - `PUBLIC_BASE_URL` (`http://localhost:3000` locally, or `https://flashform-iota.vercel.app` in production)
3. **Create Supabase tables:** Run [db/schema.sql](./db/schema.sql) in the **Supabase SQL Editor**.
4. **Seed initial business (optional `--demo` for sample forms & responses):**
   ```bash
   node --env-file=.env.local db/seed.ts
   ```
5. **Run locally or build for production:**
   ```bash
   npm run dev
   npm run build
   ```

---

## 📸 Screenshots, Presentation & Links

| Owner Dashboard | Smart Editor & AI Tone Rewrite |
|---|---|
| ![Owner Dashboard](./docs/screenshots/dashboard.png) | ![Smart Editor](./docs/screenshots/editor.png) |

| Public Form (Translate + Chat-to-Fill) | AI Insights & Ask Your Responses |
|---|---|
| ![Public Form](./docs/screenshots/public-form.png) | ![AI Insights](./docs/screenshots/insights.png) |

- **🚀 Live App:** [https://flashform-iota.vercel.app/](https://flashform-iota.vercel.app/)
- **🎬 Demo Video (YouTube):** [https://youtu.be/oyLXzH4-ANs](https://youtu.be/oyLXzH4-ANs)
- **📊 Pitch Deck (8 slides):** [FlashForm_Pitch.pptx](./FlashForm_Pitch.pptx) — covers the small-business problem, 3-step workflow, owner & customer features, Gemini AI triage/actions, system architecture, and live links.
- **💻 Source Code:** [https://github.com/Misfar-Mohammed/flashform](https://github.com/Misfar-Mohammed/flashform)

---

<p align="center">Built by <strong>Rahumathulla Misfar Mohammed</strong> (NIM: 20250040208) · MLH x ISA Hack Day</p>
