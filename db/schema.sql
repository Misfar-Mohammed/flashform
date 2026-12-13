CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS business (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  owner_email text UNIQUE,
  password_hash text,
  industry text,
  goal text,
  google_review_url text,
  logo_url text,
  accent_color text
);

CREATE TABLE IF NOT EXISTS form (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES business(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  kind text NOT NULL CHECK (kind IN ('form', 'review')),
  mode text NOT NULL DEFAULT 'classic' CHECK (mode IN ('classic', 'chat')),
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'closed')),
  token text UNIQUE NOT NULL,
  expires_at timestamptz,
  max_responses int CHECK (max_responses IS NULL OR max_responses > 0),
  response_count int NOT NULL DEFAULT 0 CHECK (response_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_form_business_created ON form (business_id, created_at DESC);

CREATE TABLE IF NOT EXISTS response (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id uuid NOT NULL REFERENCES form(id) ON DELETE CASCADE,
  submission_key uuid UNIQUE NOT NULL,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  rating int CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
  ai_status text NOT NULL DEFAULT 'pending' CHECK (ai_status IN ('pending', 'done', 'failed', 'skipped')),
  language text,
  translation jsonb,
  sentiment text CHECK (sentiment IS NULL OR sentiment IN ('positive', 'neutral', 'negative')),
  urgent boolean NOT NULL DEFAULT false,
  urgent_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_response_form_created ON response (form_id, created_at DESC);

ALTER TABLE business ENABLE ROW LEVEL SECURITY;
ALTER TABLE form ENABLE ROW LEVEL SECURITY;
ALTER TABLE response ENABLE ROW LEVEL SECURITY;
