import crypto from "node:crypto";
import { sql } from "@/lib/db";
import type { FormKind, FormMode, FormStatus, Question } from "@/lib/schemas";

export interface BusinessRow {
  id: string;
  name: string;
  google_review_url: string | null;
  logo_url: string | null;
  accent_color: string | null;
}

export interface FormRow {
  id: string;
  business_id: string;
  title: string;
  description: string;
  kind: FormKind;
  mode: FormMode;
  questions: Question[];
  status: FormStatus;
  token: string;
  expires_at: string | null;
  max_responses: number | null;
  response_count: number;
  created_at: string;
}

export interface ResponseRow {
  id: string;
  form_id: string;
  submission_key: string;
  answers: Record<string, unknown>;
  rating: number | null;
  ai_status: "pending" | "done" | "failed" | "skipped";
  language: string | null;
  translation: Record<string, string> | null;
  sentiment: "positive" | "neutral" | "negative" | null;
  urgent: boolean;
  urgent_reason: string | null;
  created_at: string;
}

export type EffectiveFormStatus = "draft" | "live" | "closed" | "expired" | "full";

export function computeEffectiveStatus(form: Pick<FormRow, "status" | "expires_at" | "max_responses" | "response_count">): EffectiveFormStatus {
  if (form.status === "draft") return "draft";
  if (form.status === "closed") return "closed";
  if (form.expires_at && new Date(form.expires_at).getTime() <= Date.now()) {
    return "expired";
  }
  if (form.max_responses !== null && form.response_count >= form.max_responses) {
    return "full";
  }
  return "live";
}

export function isFormOpen(form: Pick<FormRow, "status" | "expires_at" | "max_responses" | "response_count">): boolean {
  return computeEffectiveStatus(form) === "live";
}

export function generateFormToken(): string {
  return crypto.randomBytes(16).toString("base64url");
}

export function generateQuestionId(): string {
  return `q_${crypto.randomBytes(4).toString("hex")}`;
}

export function sanitizeQuestions(questions: Question[]): Question[] {
  return questions.map((q) => {
    const isChoice = q.type === "single_choice" || q.type === "multi_choice";
    return {
      id: q.id || generateQuestionId(),
      type: q.type,
      label: q.label.trim(),
      required: Boolean(q.required),
      ...(isChoice ? { options: (q.options ?? []).map((o) => o.trim()).filter(Boolean) } : {}),
    };
  });
}

export function getPublicBaseUrl(hostHeader?: string | null, protoHeader?: string | null): string {
  const configured = process.env.PUBLIC_BASE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  if (hostHeader) {
    const proto = protoHeader || "http";
    return `${proto}://${hostHeader}`.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
}

export async function getBusiness(): Promise<BusinessRow | null> {
  const rows = await sql<BusinessRow[]>`
    SELECT id, name, google_review_url, logo_url, accent_color
    FROM business
    ORDER BY id ASC
    LIMIT 1
  `;
  return rows[0] ?? null;
}

export async function listForms(businessId: string): Promise<FormRow[]> {
  const rows = await sql<FormRow[]>`
    SELECT id, business_id, title, description, kind, mode, questions, status, token,
           expires_at::text, max_responses, response_count, created_at::text
    FROM form
    WHERE business_id = ${businessId}
    ORDER BY created_at DESC
  `;
  return rows;
}

export async function getFormById(id: string): Promise<FormRow | null> {
  const rows = await sql<FormRow[]>`
    SELECT id, business_id, title, description, kind, mode, questions, status, token,
           expires_at::text, max_responses, response_count, created_at::text
    FROM form
    WHERE id = ${id}
    LIMIT 1
  `;
  return rows[0] ?? null;
}

export async function getFormByToken(token: string): Promise<FormRow | null> {
  const rows = await sql<FormRow[]>`
    SELECT id, business_id, title, description, kind, mode, questions, status, token,
           expires_at::text, max_responses, response_count, created_at::text
    FROM form
    WHERE token = ${token}
    LIMIT 1
  `;
  return rows[0] ?? null;
}

export interface DashboardMetrics {
  activeForms: number;
  totalResponses: number;
  averageRating: number | null;
  urgentCount: number;
}

export async function getDashboardMetrics(businessId: string, forms: FormRow[]): Promise<DashboardMetrics> {
  const activeForms = forms.filter((f) => isFormOpen(f)).length;
  const agg = await sql<Array<{ total_responses: string; avg_rating: string | null; urgent_count: string }>>`
    SELECT
      COUNT(r.id)::text AS total_responses,
      ROUND(AVG(r.rating)::numeric, 1)::text AS avg_rating,
      COUNT(r.id) FILTER (WHERE r.urgent = true)::text AS urgent_count
    FROM response r
    INNER JOIN form f ON f.id = r.form_id
    WHERE f.business_id = ${businessId}
  `;
  const row = agg[0];
  return {
    activeForms,
    totalResponses: row ? Number(row.total_responses) : 0,
    averageRating: row && row.avg_rating !== null ? Number(row.avg_rating) : null,
    urgentCount: row ? Number(row.urgent_count) : 0,
  };
}
