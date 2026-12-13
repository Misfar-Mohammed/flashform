# FlashForm: AI-Powered Temporary Forms and Reviews for Small Businesses

## Problem

Small sellers (bakers, salons, event organizers, freelancers) collect orders, bookings, and customer feedback through scattered chat threads. Order details get buried, old links remain open past capacity or deadlines, and mixed-language feedback is hard to triage and act on.

## Working Features

- **Business Account Creation & AI Onboarding:** `/signup` lets new businesses register with email, password (`scrypt`-hashed), industry, goal, brand colour, and uploaded logo (`<= 150 KB` image or URL), using Gemini inside the app (`POST /api/ai/onboarding` + `POST /api/signup`) to generate a tailored starter draft form automatically.
- **Owner Sign In & Session Auth:** Sign in with business email + password or the demo workspace password (`DEMO_PASSWORD`); sets an HMAC-signed `httpOnly` cookie (`SameSite=Lax`, `Secure` in production) and protects all owner pages, redirecting unauthenticated visitors to `/`.
- **Owner Dashboard Shell:** Responsive layout (desktop sidebar, mobile top navigation) displaying active form counts, response metrics, and form status badges.
- **Templates & Form Editor:** 9 ready-made templates (`Order`, `Booking`, `Event registration`, `Job application`, `Complaint`, `Quote request`, `Restaurant review`, `Salon or service review`, `Freelancer testimonial`), blank form creation, question editor (add, edit, delete, up/down reorder, required toggle, expiry time, response limit) with live mobile preview, and one-click publish/close.
- **Describe to Form (Gemini AI):** `/forms/new` generates a 3–10 question editable draft from a single sentence via `POST /api/ai/generate-form` using `@google/genai` structured output (`client.interactions.create`), with server-assigned question IDs and automatic filtering of sensitive fields.
- **Review Flow & Branding Settings:** `/settings` configures business name, HTTPS Google review URL, optional logo URL, and custom accent colour; every customer submitting a `review` form sees the same Google review button on `/f/[token]/done` regardless of rating or sentiment.
- **Public Classic & Chat Forms with Atomic Limits:** Mobile-friendly `/f/[token]` page supporting Classic mode and Chat mode (one question at a time with a progress bar + up to one optional AI follow-up when a text answer is vague + optional Quick-fill with AI on standard forms), all 9 question types (`short_text`, `long_text`, `single_choice`, `multi_choice`, `number`, `date`, `email`, `phone`, `rating`), client + server validation, double-submit prevention (`submission_key`), and atomic transactional limit/expiry checks.
- **Share Page & QR Code:** `/forms/[id]/share` builds links from `PUBLIC_BASE_URL`, generates downloadable QR code PNGs (`qrcode`), copies links in one click, and lets owners close or reopen forms manually.
- **Response Table, Translation, Urgency Flags, Reply Draft & CSV Export:** `/forms/[id]/responses` displays submitted answers safely as plain text, runs background Gemini analysis via Next.js `after()` (language detection, English translation, sentiment, urgency flag with reason) with a **Retry AI** button on failure, filters by urgent responses, opens a detail drawer with private editable AI reply drafts (`POST /api/responses/[id]/reply-draft`), and exports CSV (`GET /api/forms/[id]/export`) and Excel (`.xls`, `?format=excel`) with formula-injection protection.
- **AI Insights Summary:** `/forms/[id]/insights` summarizes up to 100 recent responses (with email and phone numbers redacted) into top themes, complaints, and suggested next actions.
- **Database Schema & Row-Level Security:** PostgreSQL schema in `db/schema.sql` (`business`, `form`, `response`) with RLS enabled on all tables and no public policies; all database access runs server-side via `postgres.js` (`prepare: false`, SSL) against Supabase Transaction pooler (port `6543`).

## How Gemini Is Used

FlashForm uses the official `@google/genai` SDK strictly on the server with structured JSON outputs (`client.interactions.create` + Zod `z.toJSONSchema`), a 20-second timeout, and single fallback retry (`gemini-3.8-flash` → `gemini-3.5-flash-lite`):
- **AI Onboarding (`POST /api/ai/onboarding` & `POST /api/signup`):** Generates a tailored starter draft form from the new business's name, industry, and goal during signup.
- **Describe to Form (`POST /api/ai/generate-form`):** Turns a one-sentence description into a 3–10 question editable draft with server-assigned IDs and sensitive-field filtering.
- **Response Translation & Triage (`after()` + `POST /api/responses/[id]/analyze`):** Saves the response first, then detects language, translates answers to English, classifies sentiment, and flags urgent items (safety issues, complaints, or deadlines within 48 hours).
- **Insights Summary & Ask Your Responses (`POST /api/forms/[id]/insights`, `POST /api/forms/[id]/ask`):** Summarizes up to 100 recent responses (excluding contact fields) into themes, complaints, and suggested owner actions, and lets the owner ask natural-language questions answered strictly from saved responses.
- **Improve My Form (`POST /api/ai/improve-form`):** Suggests up to 3 improvements in the editor (clarifying or adding missing questions) that only apply when the owner clicks **Apply**.
- **Smart Follow-up (`POST /api/public/[token]/follow-up`):** Checks if a text answer is vague and asks at most one optional clarifying question.
- **Quick-fill with AI (`POST /api/public/[token]/autofill`):** Lets respondents paste a natural message in any language to pre-fill standard (`form`) fields for review before submitting (disabled on `review` forms to comply with review policy).
- **Private Reply Draft (`POST /api/responses/[id]/reply-draft`):** Drafts an editable private reply in the customer's language with a Copy button without promising refunds, prices, or dates, and without sending anything automatically.

## Tech Stack

- **Framework:** Next.js 16 (App Router), TypeScript
- **Styling:** Tailwind CSS
- **Database:** Supabase PostgreSQL (`postgres` / `postgres.js` with plain SQL, Transaction pooler port `6543`, no ORM, no `supabase-js`)
- **Validation:** Zod v4
- **AI:** `@google/genai` (server-side only)
- **QR Codes:** `qrcode`

## Setup Steps

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your values:
   - `DATABASE_URL`: Supabase Transaction pooler connection string (port `6543`)
   - `GEMINI_API_KEY` and `GEMINI_MODEL` (`gemini-3.8-flash`)
   - `DEMO_PASSWORD` and `SESSION_SECRET`
   - `PUBLIC_BASE_URL` (`http://localhost:3000` locally, or your Vercel URL in production)
3. **Create tables in Supabase:**
   Run the contents of `db/schema.sql` in the **Supabase SQL Editor** (creates `business`, `form`, `response` and enables RLS with no public policies).
4. **Seed initial business data:**
   ```bash
   node --env-file=.env.local db/seed.ts
   ```
5. **Run locally:**
   ```bash
   npm run dev
   ```
6. **Production build & Vercel deploy:**
   ```bash
   npm run build
   ```
   Set the same environment variables in Vercel (setting `PUBLIC_BASE_URL` to your `https://...` Vercel URL).

## Links & Media

- **Live Demo:** [https://flashform-iota.vercel.app/](https://flashform-iota.vercel.app/)
- **Demo Video:** `[Demo video link placeholder]`
- **Screenshots:** `[Screenshots placeholder]`
