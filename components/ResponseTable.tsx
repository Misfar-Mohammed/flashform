"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormRow, ResponseRow } from "@/lib/form-utils";
import { UrgentBadge } from "@/components/ui/StatusBadge";

function formatAnswerValue(val: unknown): string {
  if (val === undefined || val === null || val === "") return "—";
  if (Array.isArray(val)) return val.join(", ");
  return String(val);
}

export function ResponseTable({
  form,
  initialResponses,
}: {
  form: FormRow;
  initialResponses: ResponseRow[];
}) {
  const [responses, setResponses] = useState<ResponseRow[]>(initialResponses);
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [retryError, setRetryError] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [draftingId, setDraftingId] = useState<string | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [copiedReply, setCopiedReply] = useState(false);

  const visible = urgentOnly ? responses.filter((r) => r.urgent) : responses;
  const selected =
    visible.find((r) => r.id === selectedId) ??
    responses.find((r) => r.id === selectedId) ??
    null;

  const previewQuestions = form.questions.slice(0, 3);

  async function handleGenerateReplyDraft(responseId: string) {
    setDraftError(null);
    setDraftingId(responseId);
    try {
      const res = await fetch(`/api/responses/${responseId}/reply-draft`, {
        method: "POST",
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        setDraftError(data.error ?? "Failed to generate reply draft");
        return;
      }
      setReplyDrafts((prev) => ({ ...prev, [responseId]: data.reply! }));
    } catch {
      setDraftError("Network error while drafting reply");
    } finally {
      setDraftingId(null);
    }
  }

  async function handleRetryAi(responseId: string) {
    setRetryError(null);
    setRetryingId(responseId);
    try {
      const res = await fetch(`/api/responses/${responseId}/analyze`, {
        method: "POST",
      });
      const data = (await res.json()) as { response?: ResponseRow; error?: string };
      if (!res.ok || !data.response) {
        setRetryError(data.error ?? "AI analysis failed");
        return;
      }
      setResponses((prev) =>
        prev.map((item) => (item.id === responseId ? data.response! : item))
      );
    } catch {
      setRetryError("Network error while retrying AI analysis");
    } finally {
      setRetryingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Responses: {form.title}
          </h1>
          <p className="text-sm text-slate-500">
            {responses.length} total response{responses.length === 1 ? "" : "s"}
            {responses.some((r) => r.urgent)
              ? ` · ${responses.filter((r) => r.urgent).length} urgent`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={`/api/forms/${form.id}/export`}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Export CSV
          </a>
          <a
            href={`/api/forms/${form.id}/export?format=excel`}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Export Excel
          </a>
          <Link
            href={`/forms/${form.id}/insights`}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Insights
          </Link>
          <Link
            href={`/forms/${form.id}/share`}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Share
          </Link>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setUrgentOnly(false)}
          className={`rounded-xl px-3.5 py-1.5 text-sm font-medium transition ${
            !urgentOnly
              ? "bg-indigo-600 text-white"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          All ({responses.length})
        </button>
        <button
          type="button"
          onClick={() => setUrgentOnly(true)}
          className={`rounded-xl px-3.5 py-1.5 text-sm font-medium transition ${
            urgentOnly
              ? "bg-amber-600 text-white"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          Urgent only ({responses.filter((r) => r.urgent).length})
        </button>
      </div>

      {retryError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {retryError}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
          <p className="text-base font-medium text-slate-900">
            {urgentOnly ? "No urgent responses" : "No responses yet"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {urgentOnly
              ? "Switch back to All to see every submitted response."
              : "Share your form link or QR code to start collecting answers."}
          </p>
          {!urgentOnly && (
            <Link
              href={`/forms/${form.id}/share`}
              className="mt-4 inline-block rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Open share page
            </Link>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Submitted</th>
                  {previewQuestions.map((q) => (
                    <th key={q.id} className="px-4 py-3">
                      {q.label}
                    </th>
                  ))}
                  {form.kind === "review" && <th className="px-4 py-3">Rating</th>}
                  <th className="px-4 py-3">AI Triage</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => setSelectedId(row.id)}
                    className="cursor-pointer transition hover:bg-slate-50"
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                      {new Date(row.created_at).toLocaleString()}
                    </td>
                    {previewQuestions.map((q) => {
                      const raw = formatAnswerValue(row.answers[q.id]);
                      const eng = row.translation?.[q.id];
                      return (
                        <td key={q.id} className="max-w-xs px-4 py-3 text-slate-800">
                          <div className="truncate">{raw}</div>
                          {eng && eng !== raw && (
                            <div className="truncate text-xs text-indigo-700">AI: {eng}</div>
                          )}
                        </td>
                      );
                    })}
                    {form.kind === "review" && (
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-amber-600">
                        {row.rating !== null ? `${row.rating} ★` : "—"}
                      </td>
                    )}
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {row.urgent && <UrgentBadge />}
                        {row.ai_status === "done" && (
                          <>
                            {row.language && (
                              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                                AI: {row.language}
                              </span>
                            )}
                            {row.sentiment && (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                                {row.sentiment}
                              </span>
                            )}
                          </>
                        )}
                        {row.ai_status === "pending" && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
                            AI pending…
                          </span>
                        )}
                        {(row.ai_status === "failed" || row.ai_status === "skipped") && (
                          <button
                            type="button"
                            disabled={retryingId === row.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRetryAi(row.id);
                            }}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                          >
                            {retryingId === row.id ? "Analyzing..." : "Retry AI"}
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(row.id);
                            if (replyDrafts[row.id] === undefined && draftingId !== row.id) {
                              handleGenerateReplyDraft(row.id);
                            }
                          }}
                          className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          Draft reply
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(row.id);
                          }}
                          className="text-xs font-semibold text-slate-600 hover:text-indigo-600 hover:underline"
                        >
                          View
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/30"
          onClick={() => setSelectedId(null)}
        >
          <div
            className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Response details</h2>
                <p className="text-xs text-slate-500">
                  {new Date(selected.created_at).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-700">AI analysis:</span>
                <span className="text-slate-600">{selected.ai_status}</span>
                {selected.language && (
                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
                    {selected.language}
                  </span>
                )}
                {selected.sentiment && (
                  <span className="rounded-full bg-white px-2 py-0.5 text-slate-700 border border-slate-200">
                    {selected.sentiment}
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={retryingId === selected.id}
                onClick={() => handleRetryAi(selected.id)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                {retryingId === selected.id ? "Analyzing..." : "Analyze / Retry AI"}
              </button>
            </div>

            {selected.urgent && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                <p className="font-semibold">AI Urgent Suggestion</p>
                {selected.urgent_reason && <p className="mt-1">{selected.urgent_reason}</p>}
              </div>
            )}

            <div className="mt-5 space-y-4">
              {form.questions.map((q) => {
                const rawText = formatAnswerValue(selected.answers[q.id]);
                const translatedText = selected.translation?.[q.id];
                return (
                  <div key={q.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                    <p className="text-xs font-semibold text-slate-500">{q.label}</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-slate-900">{rawText}</p>
                    {translatedText && translatedText !== rawText && (
                      <p className="mt-2 border-t border-slate-200 pt-2 text-xs text-indigo-700">
                        <span className="font-semibold">AI English:</span> {translatedText}
                      </p>
                    )}
                  </div>
                );
              })}

              {typeof selected.answers._follow_up_question === "string" &&
                typeof selected.answers._follow_up_answer === "string" && (
                  <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5">
                    <p className="text-xs font-semibold text-indigo-700">
                      AI Follow-up: {selected.answers._follow_up_question}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-slate-900">
                      {selected.answers._follow_up_answer}
                    </p>
                  </div>
                )}
            </div>

            {/* Private AI Reply Draft (P2) */}
            <div className="mt-6 space-y-3 border-t border-slate-200 pt-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Private reply draft (AI)</h3>
                  <p className="text-xs text-slate-500">
                    Editable suggestion only — nothing is sent automatically.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={draftingId === selected.id}
                  onClick={() => handleGenerateReplyDraft(selected.id)}
                  className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {draftingId === selected.id
                    ? "Drafting..."
                    : replyDrafts[selected.id]
                      ? "Regenerate"
                      : "Draft reply"}
                </button>
              </div>

              {draftError && (
                <p className="text-xs text-rose-600" role="alert">
                  {draftError}
                </p>
              )}

              {replyDrafts[selected.id] !== undefined && (
                <div className="space-y-2">
                  <textarea
                    rows={4}
                    value={replyDrafts[selected.id]}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [selected.id]: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(replyDrafts[selected.id] ?? "");
                      setCopiedReply(true);
                      setTimeout(() => setCopiedReply(false), 1800);
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {copiedReply ? "Copied!" : "Copy reply"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
