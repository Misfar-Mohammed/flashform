"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { type FormMode, type Question, validateSubmissionAnswers } from "@/lib/schemas";

interface FormRendererProps {
  token?: string;
  title: string;
  description: string;
  businessName: string;
  questions: Question[];
  mode?: FormMode;
  logoUrl?: string | null;
  accentColor?: string | null;
  previewOnly?: boolean;
}

export function FormRenderer({
  token,
  title,
  description,
  businessName,
  questions,
  mode = "classic",
  logoUrl = null,
  accentColor = null,
  previewOnly = false,
}: FormRendererProps) {
  const router = useRouter();
  const submissionKeyRef = useRef<string>(
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : "00000000-0000-4000-8000-000000000000"
  );

  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [stepIndex, setStepIndex] = useState(0);
  const [followUpPrompt, setFollowUpPrompt] = useState<string | null>(null);
  const [followUpAnswer, setFollowUpAnswer] = useState("");
  const [inFollowUpStep, setInFollowUpStep] = useState(false);
  const [checkingFollowUp, setCheckingFollowUp] = useState(false);
  const followUpAskedRef = useRef(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorFieldId, setErrorFieldId] = useState<string | null>(null);

  const safeAccent =
    accentColor && /^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : "#4f46e5";

  function setFieldValue(questionId: string, value: unknown) {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    if (errorFieldId === questionId) {
      setError(null);
      setErrorFieldId(null);
    }
  }

  function toggleMultiChoice(questionId: string, option: string) {
    const current = Array.isArray(answers[questionId]) ? (answers[questionId] as string[]) : [];
    const exists = current.includes(option);
    const next = exists ? current.filter((item) => item !== option) : [...current, option];
    setFieldValue(questionId, next);
  }

  async function maybeCheckFollowUp(candidateQuestions: Question[]): Promise<boolean> {
    if (previewOnly || !token || followUpAskedRef.current) return false;

    const textQuestions = candidateQuestions.filter(
      (q) =>
        (q.type === "long_text" || q.type === "short_text") &&
        typeof answers[q.id] === "string" &&
        (answers[q.id] as string).trim().length > 0 &&
        (answers[q.id] as string).trim().length <= 120
    );

    const target = textQuestions[textQuestions.length - 1];
    if (!target) return false;

    followUpAskedRef.current = true;
    setCheckingFollowUp(true);
    try {
      const res = await fetch(`/api/public/${encodeURIComponent(token)}/follow-up`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: target.id,
          answer: (answers[target.id] as string).trim(),
        }),
      });
      if (!res.ok) return false;
      const data = (await res.json()) as { needs_follow_up?: boolean; question?: string | null };
      if (data.needs_follow_up && data.question) {
        setFollowUpPrompt(data.question);
        setInFollowUpStep(true);
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      setCheckingFollowUp(false);
    }
  }

  async function submitFinal(finalAnswers: Record<string, unknown>) {
    if (previewOnly || !token || submitting) return;

    const validation = validateSubmissionAnswers(questions, finalAnswers);
    if (!validation.ok) {
      setError(validation.message);
      setErrorFieldId(validation.fieldId);
      return;
    }

    const payloadAnswers: Record<string, unknown> = { ...validation.answers };
    if (followUpPrompt && followUpAnswer.trim()) {
      payloadAnswers._follow_up_question = followUpPrompt;
      payloadAnswers._follow_up_answer = followUpAnswer.trim();
    }

    setError(null);
    setErrorFieldId(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/public/${encodeURIComponent(token)}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionKey: submissionKeyRef.current,
          answers: payloadAnswers,
        }),
      });

      if (res.status === 410) {
        router.push(`/f/${encodeURIComponent(token)}/closed`);
        return;
      }

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not submit your response. Please try again.");
        setSubmitting(false);
        return;
      }

      router.push(`/f/${encodeURIComponent(token)}/done`);
    } catch {
      setError("Network error while submitting. Please check your connection and try again.");
      setSubmitting(false);
    }
  }

  async function handleSubmitClassic(e: React.FormEvent) {
    e.preventDefault();
    if (previewOnly || !token || submitting || checkingFollowUp) return;

    const validation = validateSubmissionAnswers(questions, answers);
    if (!validation.ok) {
      setError(validation.message);
      setErrorFieldId(validation.fieldId);
      return;
    }
    setError(null);
    setErrorFieldId(null);

    if (!inFollowUpStep && !followUpAskedRef.current) {
      const asked = await maybeCheckFollowUp(questions);
      if (asked) return;
    }

    await submitFinal(answers);
  }

  async function handleChatNext() {
    if (previewOnly) {
      if (stepIndex < questions.length - 1) setStepIndex((i) => i + 1);
      return;
    }

    const currentQ = questions[stepIndex];
    if (!currentQ) return;

    const stepValidation = validateSubmissionAnswers([currentQ], answers);
    if (!stepValidation.ok) {
      setError(stepValidation.message);
      setErrorFieldId(stepValidation.fieldId);
      return;
    }
    setError(null);
    setErrorFieldId(null);

    const isLast = stepIndex >= questions.length - 1;
    if (!isLast) {
      setStepIndex((i) => i + 1);
      return;
    }

    if (!followUpAskedRef.current) {
      const asked = await maybeCheckFollowUp(questions);
      if (asked) return;
    }

    await submitFinal(answers);
  }

  function renderQuestion(q: Question) {
    const hasFieldError = errorFieldId === q.id;
    const inputBase = `mt-2 w-full rounded-xl border bg-white px-3.5 py-2.5 text-base text-slate-900 shadow-xs outline-none transition focus:ring-2 min-h-[44px] ${
      hasFieldError
        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
        : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20"
    }`;

    return (
      <div key={q.id}>
        <label className="block text-sm font-medium text-slate-900">
          {q.label}
          {q.required && <span className="ml-1 text-rose-600">*</span>}
        </label>

        {q.type === "short_text" && (
          <input
            type="text"
            value={typeof answers[q.id] === "string" ? (answers[q.id] as string) : ""}
            onChange={(e) => setFieldValue(q.id, e.target.value)}
            disabled={previewOnly}
            className={inputBase}
            placeholder="Type your answer"
          />
        )}

        {q.type === "email" && (
          <input
            type="email"
            value={typeof answers[q.id] === "string" ? (answers[q.id] as string) : ""}
            onChange={(e) => setFieldValue(q.id, e.target.value)}
            disabled={previewOnly}
            className={inputBase}
            placeholder="name@example.com"
          />
        )}

        {q.type === "phone" && (
          <input
            type="tel"
            value={typeof answers[q.id] === "string" ? (answers[q.id] as string) : ""}
            onChange={(e) => setFieldValue(q.id, e.target.value)}
            disabled={previewOnly}
            className={inputBase}
            placeholder="+62 812..."
          />
        )}

        {q.type === "number" && (
          <input
            type="number"
            value={
              typeof answers[q.id] === "number" || typeof answers[q.id] === "string"
                ? String(answers[q.id])
                : ""
            }
            onChange={(e) => setFieldValue(q.id, e.target.value)}
            disabled={previewOnly}
            className={inputBase}
            placeholder="0"
          />
        )}

        {q.type === "date" && (
          <input
            type="date"
            value={typeof answers[q.id] === "string" ? (answers[q.id] as string) : ""}
            onChange={(e) => setFieldValue(q.id, e.target.value)}
            disabled={previewOnly}
            className={inputBase}
          />
        )}

        {q.type === "long_text" && (
          <textarea
            rows={4}
            value={typeof answers[q.id] === "string" ? (answers[q.id] as string) : ""}
            onChange={(e) => setFieldValue(q.id, e.target.value)}
            disabled={previewOnly}
            className={inputBase}
            placeholder="Write your details here"
          />
        )}

        {q.type === "single_choice" && (
          <div className="mt-2 space-y-2">
            {(q.options ?? []).map((opt) => {
              const selected = answers[q.id] === opt;
              return (
                <label
                  key={opt}
                  className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                    selected
                      ? "border-indigo-500 bg-indigo-50/70 text-indigo-950"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name={`q_${q.id}`}
                    checked={selected}
                    onChange={() => setFieldValue(q.id, opt)}
                    disabled={previewOnly}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  <span>{opt}</span>
                </label>
              );
            })}
          </div>
        )}

        {q.type === "multi_choice" && (
          <div className="mt-2 space-y-2">
            {(q.options ?? []).map((opt) => {
              const current = Array.isArray(answers[q.id]) ? (answers[q.id] as string[]) : [];
              const selected = current.includes(opt);
              return (
                <label
                  key={opt}
                  className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                    selected
                      ? "border-indigo-500 bg-indigo-50/70 text-indigo-950"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleMultiChoice(q.id, opt)}
                    disabled={previewOnly}
                    className="h-4 w-4 rounded accent-indigo-600"
                  />
                  <span>{opt}</span>
                </label>
              );
            })}
          </div>
        )}

        {q.type === "rating" && (
          <div className="mt-2 flex gap-2" role="radiogroup" aria-label={q.label}>
            {[1, 2, 3, 4, 5].map((star) => {
              const currentRating = typeof answers[q.id] === "number" ? (answers[q.id] as number) : 0;
              const active = star <= currentRating;
              return (
                <button
                  key={star}
                  type="button"
                  disabled={previewOnly}
                  onClick={() => setFieldValue(q.id, star)}
                  aria-label={`${star} star${star === 1 ? "" : "s"}`}
                  aria-checked={currentRating === star}
                  role="radio"
                  className={`flex h-12 w-12 items-center justify-center rounded-xl border text-xl transition ${
                    active
                      ? "border-amber-300 bg-amber-50 text-amber-500"
                      : "border-slate-200 bg-white text-slate-300 hover:border-slate-300 hover:text-slate-400"
                  }`}
                >
                  ★
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const totalSteps = questions.length + (inFollowUpStep ? 1 : 0);
  const currentStepNumber = inFollowUpStep ? totalSteps : Math.min(stepIndex + 1, questions.length);
  const progressPercent =
    totalSteps > 0 ? Math.round((currentStepNumber / totalSteps) * 100) : 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      <div className="border-b border-slate-100 pb-5">
        <div className="flex items-center gap-3">
          {logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={`${businessName} logo`}
              className="h-9 w-9 rounded-lg border border-slate-100 object-cover"
            />
          )}
          <p
            className="text-xs font-semibold uppercase tracking-wide"
            style={{ color: safeAccent }}
          >
            {businessName}
          </p>
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          {title || "Untitled Form"}
        </h1>
        {description && (
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
            {description}
          </p>
        )}
      </div>

      {questions.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">No questions added yet.</p>
      ) : mode === "chat" ? (
        <div className="mt-6 space-y-6">
          {/* Progress bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-slate-500">
              <span>
                Question {currentStepNumber} of {totalSteps}
              </span>
              <span>{progressPercent}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${progressPercent}%`, backgroundColor: safeAccent }}
              />
            </div>
          </div>

          {inFollowUpStep && followUpPrompt ? (
            <div className="space-y-2 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
              <span className="inline-block rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                AI quick follow-up (optional)
              </span>
              <label className="block text-sm font-medium text-slate-900">
                {followUpPrompt}
              </label>
              <textarea
                rows={3}
                value={followUpAnswer}
                onChange={(e) => setFollowUpAnswer(e.target.value)}
                placeholder="Add any quick details (optional)"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          ) : (
            questions[stepIndex] && renderQuestion(questions[stepIndex])
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          {!previewOnly && (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={stepIndex === 0 && !inFollowUpStep}
                onClick={() => {
                  setError(null);
                  if (inFollowUpStep) {
                    setInFollowUpStep(false);
                  } else {
                    setStepIndex((i) => Math.max(0, i - 1));
                  }
                }}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Back
              </button>

              {inFollowUpStep ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitFinal(answers)}
                  style={{ backgroundColor: safeAccent }}
                  className="min-h-[48px] flex-1 rounded-xl px-5 py-3 text-base font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
                >
                  {submitting ? "Submitting..." : "Submit"}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting || checkingFollowUp}
                  onClick={handleChatNext}
                  style={{ backgroundColor: safeAccent }}
                  className="min-h-[48px] flex-1 rounded-xl px-5 py-3 text-base font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
                >
                  {checkingFollowUp
                    ? "Checking..."
                    : submitting
                      ? "Submitting..."
                      : stepIndex >= questions.length - 1
                        ? "Submit"
                        : "Next"}
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmitClassic} noValidate className="mt-6 space-y-6">
          {questions.map((q) => renderQuestion(q))}

          {inFollowUpStep && followUpPrompt && (
            <div className="space-y-2 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
              <span className="inline-block rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                AI quick follow-up (optional)
              </span>
              <label className="block text-sm font-medium text-slate-900">
                {followUpPrompt}
              </label>
              <textarea
                rows={3}
                value={followUpAnswer}
                onChange={(e) => setFollowUpAnswer(e.target.value)}
                placeholder="Add any quick details (optional)"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          {!previewOnly && (
            <button
              type="submit"
              disabled={submitting || checkingFollowUp}
              style={{ backgroundColor: safeAccent }}
              className="min-h-[48px] w-full rounded-xl px-5 py-3 text-base font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
            >
              {checkingFollowUp
                ? "Checking..."
                : submitting
                  ? "Submitting..."
                  : inFollowUpStep
                    ? "Confirm & Submit"
                    : "Submit"}
            </button>
          )}
        </form>
      )}
    </div>
  );
}
