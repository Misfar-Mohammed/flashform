import crypto from "node:crypto";
import { getSessionBusinessId } from "@/lib/auth";
import { sql } from "@/lib/db";
import type { Question } from "@/lib/schemas";
import {
  type BusinessRow,
  type EffectiveFormStatus,
  type FormRow,
  type ResponseRow,
  computeEffectiveStatus,
  isFormOpen,
} from "@/lib/form-utils";

export type { BusinessRow, EffectiveFormStatus, FormRow, ResponseRow };
export { computeEffectiveStatus, isFormOpen };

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
  const configured = process.env.PUBLIC_BASE_URL?.trim().replace(/\/+$/, "");
  const isConfiguredLocal =
    !configured ||
    configured.includes("localhost") ||
    configured.includes("127.0.0.1");

  if (configured && !isConfiguredLocal) {
    return configured;
  }

  if (hostHeader && !hostHeader.includes("localhost") && !hostHeader.includes("127.0.0.1")) {
    const proto = protoHeader || (hostHeader.endsWith(".vercel.app") ? "https" : "http");
    return `${proto}://${hostHeader}`.replace(/\/+$/, "");
  }

  if (configured) {
    return configured;
  }
  if (hostHeader) {
    const proto = protoHeader || "http";
    return `${proto}://${hostHeader}`.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
}

export async function getBusiness(): Promise<BusinessRow | null> {
  const sessionBusinessId = await getSessionBusinessId();
  if (sessionBusinessId) {
    const rows = await sql<BusinessRow[]>`
      SELECT id, name, owner_email, industry, goal, google_review_url, logo_url, accent_color
      FROM business
      WHERE id = ${sessionBusinessId}
      LIMIT 1
    `;
    if (rows[0]) return rows[0];
  }

  const rows = await sql<BusinessRow[]>`
    SELECT id, name, owner_email, industry, goal, google_review_url, logo_url, accent_color
    FROM business
    ORDER BY id ASC
    LIMIT 1
  `;
  return rows[0] ?? null;
}

export async function getBusinessById(id: string): Promise<BusinessRow | null> {
  const rows = await sql<BusinessRow[]>`
    SELECT id, name, owner_email, industry, goal, google_review_url, logo_url, accent_color
    FROM business
    WHERE id = ${id}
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

export async function listResponses(formId: string, urgentOnly = false): Promise<ResponseRow[]> {
  if (urgentOnly) {
    return sql<ResponseRow[]>`
      SELECT id, form_id, submission_key, answers, rating, ai_status,
             language, translation, sentiment, urgent, urgent_reason, created_at::text
      FROM response
      WHERE form_id = ${formId} AND urgent = true
      ORDER BY created_at DESC
    `;
  }

  return sql<ResponseRow[]>`
    SELECT id, form_id, submission_key, answers, rating, ai_status,
           language, translation, sentiment, urgent, urgent_reason, created_at::text
    FROM response
    WHERE form_id = ${formId}
    ORDER BY created_at DESC
  `;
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
