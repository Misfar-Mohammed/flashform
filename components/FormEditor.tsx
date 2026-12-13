"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  computeEffectiveStatus,
  type FormRow,
} from "@/lib/form-utils";
import { QUESTION_TYPES, type FormKind, type FormMode, type Question, type QuestionType } from "@/lib/schemas";
import { FormRenderer } from "@/components/FormRenderer";
import { StatusBadge } from "@/components/ui/StatusBadge";

const TYPE_LABELS: Record<QuestionType, string> = {
  short_text: "Short text",
  long_text: "Long text",
  single_choice: "Single choice",
  multi_choice: "Multi choice",
  number: "Number",
  date: "Date",
  email: "Email",
  phone: "Phone",
  rating: "Star rating (1-5)",
};

function toLocalDatetimeInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

function fromLocalDatetimeInput(val: string): string | null {
  if (!val.trim()) return null;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function makeClientQuestionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `q_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `q_${Math.random().toString(36).slice(2, 10)}`;
}

export function FormEditor({
  initialForm,
  businessName,
  logoUrl,
  accentColor,
}: {
  initialForm: FormRow;
  businessName: string;
  logoUrl?: string | null;
  accentColor?: string | null;
}) {
  const router = useRouter();
  const [form, setForm] = useState<FormRow>(initialForm);
  const [title, setTitle] = useState(initialForm.title);
  const [description, setDescription] = useState(initialForm.description);
  const [kind, setKind] = useState<FormKind>(initialForm.kind);
  const [mode, setMode] = useState<FormMode>(initialForm.mode);
  const [questions, setQuestions] = useState<Question[]>(initialForm.questions);
  const [expiresAtInput, setExpiresAtInput] = useState(
    toLocalDatetimeInput(initialForm.expires_at)
  );
  const [maxResponsesInput, setMaxResponsesInput] = useState(
    initialForm.max_responses !== null ? String(initialForm.max_responses) : ""
  );

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [improving, setImproving] = useState(false);
  const [improveError, setImproveError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<
    Array<{
      action: "add" | "edit";
      target_question_id: string | null;
      reason: string;
      question: Omit<Question, "id">;
    }>
  >([]);

  async function handleImproveWithAi() {
    setImproveError(null);
    setImproving(true);
    try {
      const res = await fetch("/api/ai/improve-form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || "Untitled Form",
          description: description.trim(),
          kind,
          questions,
        }),
      });
      const data = (await res.json()) as {
        suggestions?: typeof suggestions;
        error?: string;
      };
      if (!res.ok || !data.suggestions) {
        setImproveError(data.error ?? "Could not generate AI suggestions");
        return;
      }
      setSuggestions(data.suggestions);
    } catch {
      setImproveError("Network error while analyzing form");
    } finally {
      setImproving(false);
    }
  }

  function applySuggestion(idx: number) {
    const item = suggestions[idx];
    if (!item) return;

    if (item.action === "edit" && item.target_question_id) {
      setQuestions((prev) =>
        prev.map((q) =>
          q.id === item.target_question_id
            ? { ...item.question, id: q.id }
            : q
        )
      );
    } else {
      setQuestions((prev) => [
        ...prev,
        { ...item.question, id: makeClientQuestionId() },
      ]);
    }
    setSuggestions((prev) => prev.filter((_, i) => i !== idx));
    setNotice("AI suggestion applied to draft. Click Save changes or Publish when ready.");
  }

  const [rewritingTone, setRewritingTone] = useState<"friendly" | "formal" | null>(null);
  const [toneError, setToneError] = useState<string | null>(null);
  const [tonePreview, setTonePreview] = useState<{
    tone: "friendly" | "formal";
    title: string;
    description: string;
    questions: Array<{ id: string; label: string }>;
  } | null>(null);

  async function handleRewriteTone(tone: "friendly" | "formal") {
    setToneError(null);
    setRewritingTone(tone);
    try {
      const res = await fetch("/api/ai/rewrite-tone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tone,
          title: title.trim() || "Untitled Form",
          description: description.trim(),
          questions: questions.map((q) => ({ id: q.id, label: q.label })),
        }),
      });
      const data = (await res.json()) as {
        rewrite?: {
          title: string;
          description: string;
          questions: Array<{ id: string; label: string }>;
        };
        error?: string;
      };
      if (!res.ok || !data.rewrite) {
        setToneError(data.error ?? "Could not rewrite tone");
        return;
      }
      setTonePreview({ tone, ...data.rewrite });
    } catch {
      setToneError("Network error while rewriting tone");
    } finally {
      setRewritingTone(null);
    }
  }

  function applyTonePreview() {
    if (!tonePreview) return;
    setTitle(tonePreview.title);
    setDescription(tonePreview.description);
    const labelMap = new Map(tonePreview.questions.map((q) => [q.id, q.label]));
    setQuestions((prev) =>
      prev.map((q) => ({ ...q, label: labelMap.get(q.id) ?? q.label }))
    );
    setTonePreview(null);
    setNotice("AI tone rewrite applied to draft. Click Save changes or Publish when ready.");
  }

  const effectiveStatus = computeEffectiveStatus({
    status: form.status,
    expires_at: fromLocalDatetimeInput(expiresAtInput),
    max_responses: maxResponsesInput ? Number(maxResponsesInput) : null,
    response_count: form.response_count,
  });

  function addQuestion(type: QuestionType = "short_text") {
    const isChoice = type === "single_choice" || type === "multi_choice";
    const next: Question = {
      id: makeClientQuestionId(),
      type,
      label: type === "rating" ? "Overall rating" : "New question",
      required: false,
      ...(isChoice ? { options: ["Option 1", "Option 2"] } : {}),
    };
    setQuestions((prev) => [...prev, next]);
  }

  function updateQuestion(index: number, patch: Partial<Question>) {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== index) return q;
        const merged = { ...q, ...patch };
        const isChoice = merged.type === "single_choice" || merged.type === "multi_choice";
        if (isChoice && (!merged.options || merged.options.length === 0)) {
          merged.options = ["Option 1", "Option 2"];
        }
        if (!isChoice) {
          delete merged.options;
        }
        return merged;
      })
    );
  }

  function moveQuestion(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= questions.length) return;
    setQuestions((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  }

  function deleteQuestion(index: number) {
    setQuestions((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function saveForm(nextStatus?: FormRow["status"]) {
    setError(null);
    setNotice(null);

    if (!title.trim()) {
      setError("Form title is required");
      return;
    }

    const parsedMax =
      maxResponsesInput.trim() === "" ? null : Number(maxResponsesInput.trim());
    if (parsedMax !== null && (!Number.isInteger(parsedMax) || parsedMax <= 0)) {
      setError("Max responses must be a positive whole number");
      return;
    }

    for (const q of questions) {
      if (!q.label.trim()) {
        setError("Every question must have a label");
        return;
      }
      if ((q.type === "single_choice" || q.type === "multi_choice") && (!q.options || q.options.length === 0)) {
        setError(`"${q.label}" needs at least one option`);
        return;
      }
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/forms/${form.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          kind,
          mode,
          questions,
          expires_at: fromLocalDatetimeInput(expiresAtInput),
          max_responses: parsedMax,
          ...(nextStatus ? { status: nextStatus } : {}),
        }),
      });
      const data = (await res.json()) as { form?: FormRow; error?: string };
      if (!res.ok || !data.form) {
        setError(data.error ?? "Failed to save form");
        return;
      }
      setForm(data.form);
      setQuestions(data.form.questions);
      if (nextStatus === "published") {
        router.push(`/forms/${form.id}/share`);
        router.refresh();
        return;
      }
      setNotice(nextStatus === "closed" ? "Form closed." : "Changes saved.");
      router.refresh();
    } catch {
      setError("Network error while saving form");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this form and all of its responses?")) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/forms/${form.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Could not delete form");
        setDeleting(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while deleting form");
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & actions */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Edit form</h1>
          <StatusBadge status={effectiveStatus} />
          <div className="flex gap-2 text-xs font-medium">
            <Link href={`/forms/${form.id}/share`} className="text-indigo-600 hover:underline">
              Share
            </Link>
            <span className="text-slate-300">·</span>
            <Link href={`/forms/${form.id}/responses`} className="text-indigo-600 hover:underline">
              Responses ({form.response_count})
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving || deleting}
            onClick={() => saveForm()}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save changes"}
          </button>

          {form.status !== "published" ? (
            <button
              type="button"
              disabled={saving || deleting}
              onClick={() => saveForm("published")}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
            >
              Publish
            </button>
          ) : (
            <button
              type="button"
              disabled={saving || deleting}
              onClick={() => saveForm("closed")}
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
            >
              Close form
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {notice}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Editor column */}
        <div className="space-y-6 lg:col-span-7">
          {/* General settings */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">Form details &amp; limits</h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={rewritingTone !== null}
                  onClick={() => handleRewriteTone("friendly")}
                  className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
                >
                  {rewritingTone === "friendly" ? "Rewriting..." : "Friendly tone (AI)"}
                </button>
                <button
                  type="button"
                  disabled={rewritingTone !== null}
                  onClick={() => handleRewriteTone("formal")}
                  className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
                >
                  {rewritingTone === "formal" ? "Rewriting..." : "Formal tone (AI)"}
                </button>
              </div>
            </div>

            {toneError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700"
              >
                {toneError}
              </div>
            )}

            {tonePreview && (
              <div className="space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-indigo-800">
                    AI {tonePreview.tone === "friendly" ? "Friendly" : "Formal"} Tone Preview
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={applyTonePreview}
                      className="rounded-lg bg-indigo-600 px-2.5 py-1 font-semibold text-white hover:bg-indigo-700"
                    >
                      Apply
                    </button>
                    <button
                      type="button"
                      onClick={() => setTonePreview(null)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-slate-600 hover:bg-slate-50"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
                <p className="font-semibold text-slate-900">{tonePreview.title}</p>
                {tonePreview.description && (
                  <p className="text-slate-600">{tonePreview.description}</p>
                )}
                <ul className="space-y-0.5 text-slate-700">
                  {tonePreview.questions.map((q) => (
                    <li key={q.id}>• {q.label}</li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Form type</label>
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as FormKind)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  <option value="form">Standard form</option>
                  <option value="review">Review page</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Display mode</label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as FormMode)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  <option value="classic">Classic (all questions)</option>
                  <option value="chat">Chat (one at a time)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Expires at</label>
                <input
                  type="datetime-local"
                  value={expiresAtInput}
                  onChange={(e) => setExpiresAtInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Max responses</label>
                <input
                  type="number"
                  min={1}
                  placeholder="Unlimited"
                  value={maxResponsesInput}
                  onChange={(e) => setMaxResponsesInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Questions */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Questions ({questions.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={improving}
                  onClick={handleImproveWithAi}
                  className="rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
                >
                  {improving ? "Analyzing..." : "Improve with AI"}
                </button>
                <button
                  type="button"
                  onClick={() => addQuestion("short_text")}
                  className="rounded-xl bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
                >
                  + Add question
                </button>
              </div>
            </div>

            {improveError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
              >
                {improveError}
              </div>
            )}

            {suggestions.length > 0 && (
              <div className="space-y-2.5 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-indigo-800">
                    AI Suggestions (nothing changes until you click Apply)
                  </span>
                  <button
                    type="button"
                    onClick={() => setSuggestions([])}
                    className="text-xs text-slate-500 hover:text-slate-700"
                  >
                    Dismiss all
                  </button>
                </div>
                {suggestions.map((s, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col gap-2 rounded-xl border border-indigo-100 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-0.5 text-xs">
                      <p className="font-semibold text-slate-900">
                        {s.action === "edit" ? "Improve question:" : "Add question:"}{" "}
                        {s.question.label}{" "}
                        <span className="font-normal text-slate-500">
                          ({TYPE_LABELS[s.question.type]})
                        </span>
                      </p>
                      <p className="text-slate-600">{s.reason}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => applySuggestion(idx)}
                        className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        Apply
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSuggestions((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {questions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                No questions yet. Click &ldquo;+ Add question&rdquo; to start building your form.
              </div>
            ) : (
              <div className="space-y-3">
                {questions.map((q, index) => {
                  const isChoice = q.type === "single_choice" || q.type === "multi_choice";
                  return (
                    <div
                      key={q.id}
                      className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-500">
                          Question {index + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => moveQuestion(index, -1)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                          >
                            Up
                          </button>
                          <button
                            type="button"
                            disabled={index === questions.length - 1}
                            onClick={() => moveQuestion(index, 1)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                          >
                            Down
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteQuestion(index)}
                            className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <input
                            type="text"
                            value={q.label}
                            onChange={(e) => updateQuestion(index, { label: e.target.value })}
                            placeholder="Question label"
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <select
                            value={q.type}
                            onChange={(e) =>
                              updateQuestion(index, { type: e.target.value as QuestionType })
                            }
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                          >
                            {QUESTION_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {TYPE_LABELS[t]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {isChoice && (
                        <div>
                          <label className="block text-xs font-medium text-slate-600">
                            Options (one per line)
                          </label>
                          <textarea
                            rows={3}
                            value={(q.options ?? []).join("\n")}
                            onChange={(e) =>
                              updateQuestion(index, {
                                options: e.target.value
                                  .split("\n")
                                  .map((line) => line.trim())
                                  .filter(Boolean),
                              })
                            }
                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                      )}

                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={q.required}
                          onChange={(e) => updateQuestion(index, { required: e.target.checked })}
                          className="h-4 w-4 rounded accent-indigo-600"
                        />
                        Required
                      </label>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="rounded-xl border border-rose-200 px-4 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
            >
              {deleting ? "Deleting..." : "Delete form"}
            </button>
          </div>
        </div>

        {/* Live preview column */}
        <div className="lg:col-span-5">
          <div className="sticky top-6 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Live mobile preview
            </p>
            <FormRenderer
              title={title}
              description={description}
              businessName={businessName}
              questions={questions}
              kind={kind}
              mode={mode}
              logoUrl={logoUrl}
              accentColor={accentColor}
              previewOnly
            />
          </div>
        </div>
      </div>
    </div>
  );
}
