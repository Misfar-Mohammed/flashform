<p align="center">
  <img src="./public/flashform-logo.png" alt="FlashForm Logo" height="64" />
</p>

<h1 align="center">FlashForm: AI-Powered Temporary Forms and Reviews for Small Businesses</h1>

<p align="center">
  Create temporary forms and review pages in seconds, share a link or QR code with automatic expiry or capacity limits, and triage multilingual responses with Gemini AI.
</p>

<p align="center">
  <a href="https://flashform-iota.vercel.app/"><strong>Live Demo</strong></a> ·
  <a href="https://github.com/Misfar-Mohammed/flashform"><strong>GitHub Repository</strong></a> ·
  <strong>Demo Video:</strong> <code>[Demo video link placeholder]</code>
</p>

---

## The Problem

Small sellers (bakeries, salons, event organizers, freelancers) collect orders, bookings, and customer feedback across scattered chat threads. Order details get buried, old links stay open past capacity or deadlines, and mixed-language feedback is slow to translate, prioritize, and act on.

## Working Features

### Owner Workspace & Account Management
- **Business Signup & AI Onboarding (`/signup`):** Register a business account with `scrypt`-hashed password, industry, goal, brand colour, and uploaded logo (`<= 150 KB` or URL), with an in-app AI starter form preview (`POST /api/ai/onboarding`).
- **Session Auth (`/`, `/api/login`, `/api/logout`):** Supports both business email + password login and workspace demo password (`DEMO_PASSWORD`), using an HMAC-signed `httpOnly` cookie (`SameSite=Lax`, `Secure` in production) and server-side redirects for unauthenticated requests.
- **Dashboard & Templates (`/dashboard`, `/templates`, `/forms/new`):** Live metrics (active forms, total responses, average rating, urgent count) and 9 ready-made templates (`Order`, `Booking`, `Event registration`, `Job application`, `Complaint`, `Quote request`, `Restaurant review`, `Salon or service review`, `Freelancer testimonial`).
- **Form Editor (`/forms/[id]/edit`):** Add, edit, delete, and reorder (up/down) questions across 9 field types (`short_text`, `long_text`, `single_choice`, `multi_choice`, `number`, `date`, `email`, `phone`, `rating`), configure `Classic` or `Chat` mode, set expiry timestamps and response limits, and preview live on mobile.
- **Share & QR Code (`/forms/[id]/share`):** Builds links from `PUBLIC_BASE_URL` (or live host), generates downloadable QR code PNGs (`qrcode`), copies links in one click, and lets owners close or reopen forms manually.
- **Responses, Triage & Export (`/forms/[id]/responses`):** Plain-text response table, urgent filter, detail drawer with **Retry AI** and **Draft reply**, plus **Export CSV** and **Export Excel (`.xls`)** with formula-injection protection (`=`, `+`, `-`, `@` prefixed with `'`).
- **Review Flow & Branding (`/settings`, `/f/[token]/done`):** Configure business name, industry, goal, logo, brand accent colour, and HTTPS Google review URL. Every respondent submitting a `review` form sees the same **Leave a Google Review** button regardless of star rating or sentiment.

### Public Respondent Experience (`/f/[token]`)
- **Mobile-First Forms (Classic & Chat Mode):** Single-column touch-friendly layout with client + server Zod validation, double-submit deduplication (`submission_key`), and atomic transactional enforcement of expiry and response limits (`/f/[token]/closed`).
- **Live Form & Chat Translation:** Built-in language selector (`Indonesian`, `Malay`, `Spanish`, `French`, `Arabic`, `Chinese`, `Japanese`, `Tamil`, `Hindi`) translates the form title, description, questions, choice options, and **Chat to fill** flow on demand (`POST /api/public/[token]/translate`).
- **Conversational Chat-to-Fill:** Optional assistant (`POST /api/public/[token]/autofill`) asks unanswered questions **one by one** in the respondent's chosen language and populates fields in real time (disabled on `review` forms to comply with Google review policy).
- **Voice Answers & Smart Follow-up:** Respondents can record short voice answers (`POST /api/public/[token]/transcribe`, audio not stored) and edit the transcript before submitting; vague text answers trigger at most one optional clarifying question with a **Skip** button (`POST /api/public/[token]/follow-up`).

## How Gemini Is Used

All AI calls run strictly on the server via the official `@google/genai` SDK (`client.interactions.create`) with Zod-derived JSON schemas (`z.toJSONSchema`), no SDK retry backoff on `429`, and automatic fallback (`gemini-3.8-flash` → `gemini-3.5-flash-lite`):

| Capability | Endpoint | Purpose |
|---|---|---|
| **Describe to Form** | `POST /api/ai/generate-form` | Generates a 3–10 question editable draft from one sentence, filtering sensitive fields |
| **Photo to Form** | `POST /api/ai/photo-to-form` | Extracts a digital form draft from an uploaded paper form photo (`<= 3 MB`, not stored) |
| **Form Improver & Tone Rewrite** | `POST /api/ai/improve-form`, `POST /api/ai/rewrite-tone` | Suggests up to 3 improvements or friendly/formal rewrites, applied only when clicked |
| **Translation & Urgent Triage** | Next.js `after()` + `POST /api/responses/[id]/analyze` | Saves the response first, then detects language, translates to English, classifies sentiment, and flags urgent items |
| **Insights, Ask & Action List** | `POST /api/forms/[id]/insights`, `/ask`, `/actions` | Summarizes up to 100 responses (email & phone redacted), answers owner questions strictly from saved data, and generates to-do tasks |
| **Private Reply Draft** | `POST /api/responses/[id]/reply-draft` | Drafts an editable reply in the customer's language without promising refunds, prices, or dates, and never sends automatically |
| **Respondent Helpers** | `POST /api/public/[token]/translate`, `/autofill`, `/follow-up`, `/transcribe` | Rate-limited live form translation, one-by-one chat filling, optional follow-up, and voice transcription |

## Tech Stack & Security

- **Framework:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS
- **Database:** Supabase PostgreSQL via `postgres` (`postgres.js`) with plain parameterized SQL, `prepare: false` for Transaction pooler (port `6543`), SSL, and Row-Level Security enabled on all tables with no public policies
- **Validation & Auth:** Zod v4, `scrypt` password hashing, HMAC-SHA256 signed `httpOnly` session cookies (`secure` in production), and in-memory rate limiting on public AI routes
- **AI & QR:** `@google/genai` (server-side only) and `qrcode`

## Setup & Deployment

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure `.env.local`:** Copy `.env.example` to `.env.local` and fill in:
   - `DATABASE_URL` — Supabase Transaction pooler URI (port `6543`)
   - `GEMINI_API_KEY` and `GEMINI_MODEL` (`gemini-3.8-flash`)
   - `DEMO_PASSWORD` and `SESSION_SECRET` (at least 16 characters)
   - `PUBLIC_BASE_URL` (`http://localhost:3000` locally, or `https://flashform-iota.vercel.app` in production)
3. **Initialize Supabase tables:** Run [db/schema.sql](./db/schema.sql) in the **Supabase SQL Editor** (creates `business`, `form`, `response` with RLS enabled).
4. **Seed initial business (optional `--demo` for sample forms & responses):**
   ```bash
   node --env-file=.env.local db/seed.ts
   ```
5. **Run locally or build for production:**
   ```bash
   npm run dev
   npm run build
   ```

## Screenshots & Media

- **Live App:** [https://flashform-iota.vercel.app/](https://flashform-iota.vercel.app/)
- **Demo Video:** `[Demo video link placeholder]`
- **Screenshots:** `[Screenshots placeholder]`

---

<p align="center">Built by <strong>Rahumathulla Misfar Mohammed</strong> (NIM: 20250040208) · MLH x ISA Hack Day</p>
