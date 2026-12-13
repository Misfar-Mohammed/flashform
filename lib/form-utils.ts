import type { FormKind, FormMode, FormStatus, Question } from "@/lib/schemas";

export interface BusinessRow {
  id: string;
  name: string;
  owner_email: string | null;
  industry: string | null;
  goal: string | null;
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

export function computeEffectiveStatus(
  form: Pick<FormRow, "status" | "expires_at" | "max_responses" | "response_count">
): EffectiveFormStatus {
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

export function isFormOpen(
  form: Pick<FormRow, "status" | "expires_at" | "max_responses" | "response_count">
): boolean {
  return computeEffectiveStatus(form) === "live";
}
