"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormRow } from "@/lib/form-utils";

interface InsightsData {
  summary: string;
  themes: Array<{ name: string; count: number }>;
  complaints: string[];
  actions: string[];
}

export function InsightsPanel({
  form,
  responseCount,
}: {
  form: FormRow;
  responseCount: number;
}) {
  const [insights, setInsights] = useState<InsightsData | null>(null);
  const [analyzedCount, setAnalyzedCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [askAnswer, setAskAnswer] = useState<{
    answer: string;
    found_in_data: boolean;
    responseCount: number;
  } | null>(null);

  const [tasks, setTasks] = useState<
    Array<{ task: string; priority: "high" | "normal"; due: string | null }>
  >([]);
  const [checkedTasks, setCheckedTasks] = useState<Record<number, boolean>>({});
  const [loadingActions, setLoadingActions] = useState(false);
  const [actionsError, setActionsError] = useState<string | null>(null);

  async function handleGenerateActions() {
    if (loadingActions || responseCount === 0) return;
    setActionsError(null);
    setLoadingActions(true);
    try {
      const res = await fetch(`/api/forms/${form.id}/actions`, { method: "POST" });
      const data = (await res.json()) as {
        tasks?: typeof tasks;
        error?: string;
      };
      if (!res.ok || !data.tasks) {
        setActionsError(data.error ?? "Failed to generate action list");
        return;
      }
      setTasks(data.tasks);
      setCheckedTasks({});
    } catch {
      setActionsError("Network error while generating action list");
    } finally {
      setLoadingActions(false);
    }
  }

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim() || asking || responseCount === 0) return;
    setAskError(null);
    setAsking(true);
    try {
      const res = await fetch(`/api/forms/${form.id}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: question.trim() }),
      });
      const data = (await res.json()) as {
        answer?: string;
        found_in_data?: boolean;
        responseCount?: number;
        error?: string;
      };
      if (!res.ok || !data.answer) {
        setAskError(data.error ?? "Failed to answer question");
        return;
      }
      setAskAnswer({
        answer: data.answer,
        found_in_data: Boolean(data.found_in_data),
        responseCount: data.responseCount ?? responseCount,
      });
    } catch {
      setAskError("Network error while asking responses");
    } finally {
      setAsking(false);
    }
  }

  async function handleGenerate() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/forms/${form.id}/insights`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        insights?: InsightsData;
        responseCount?: number;
        error?: string;
      };
      if (!res.ok || !data.insights) {
        setError(data.error ?? "Failed to generate insights");
        return;
      }
      setInsights(data.insights);
      setAnalyzedCount(data.responseCount ?? responseCount);
    } catch {
      setError("Network error while generating insights");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Insights: {form.title}
          </h1>
          <p className="text-sm text-slate-500">
            Summarize up to 100 recent responses (email and phone numbers are excluded).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/forms/${form.id}/responses`}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Responses ({responseCount})
          </Link>
          <button
            type="button"
            disabled={loadingActions || responseCount === 0}
            onClick={handleGenerateActions}
            className="rounded-xl border border-indigo-200 bg-white px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
          >
            {loadingActions ? "Building tasks..." : "Action list (AI)"}
          </button>
          <button
            type="button"
            disabled={loading || responseCount === 0}
            onClick={handleGenerate}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? "Generating..." : insights ? "Regenerate insights" : "Generate insights"}
          </button>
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

      {/* Ask your responses (AI) */}
      <form
        onSubmit={handleAsk}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Ask your responses</h2>
            <p className="text-xs text-slate-500">
              Ask a question answered only from this form&apos;s saved responses (email &amp; phone
              excluded).
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            AI
          </span>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            maxLength={400}
            disabled={responseCount === 0 || asking}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g., Which orders are due this week?"
            className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
          />
          <button
            type="submit"
            disabled={responseCount === 0 || asking || question.trim().length < 2}
            className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {asking ? "Asking..." : "Ask AI"}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            "Which orders are due this week?",
            "Are there any urgent issues or complaints?",
            "What is the most common request?",
          ].map((sample) => (
            <button
              key={sample}
              type="button"
              disabled={responseCount === 0 || asking}
              onClick={() => setQuestion(sample)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            >
              {sample}
            </button>
          ))}
        </div>

        {askError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
          >
            {askError}
          </div>
        )}

        {askAnswer && (
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 text-sm text-slate-800">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-indigo-700">
                AI Answer ({askAnswer.responseCount} responses checked)
              </span>
              {!askAnswer.found_in_data && (
                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs text-slate-700">
                  Not in data
                </span>
              )}
            </div>
            <p className="whitespace-pre-line leading-relaxed">{askAnswer.answer}</p>
          </div>
        )}
      </form>

      {/* Action list (AI) */}
      {(actionsError || tasks.length > 0) && (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Action list</h2>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              AI
            </span>
          </div>
          {actionsError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {actionsError}
            </div>
          )}
          {tasks.length > 0 && (
            <ul className="space-y-2">
              {tasks.map((t, idx) => {
                const checked = Boolean(checkedTasks[idx]);
                return (
                  <li
                    key={idx}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm"
                  >
                    <label className="flex cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setCheckedTasks((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className="h-4 w-4 rounded accent-indigo-600"
                      />
                      <span className={checked ? "text-slate-400 line-through" : "text-slate-800"}>
                        {t.task}
                      </span>
                    </label>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {t.due && (
                        <span className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-600 border border-slate-200">
                          {t.due}
                        </span>
                      )}
                      {t.priority === "high" && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                          High
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {responseCount === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
          <p className="text-base font-medium text-slate-900">No responses to summarize yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Collect at least one response before generating AI insights.
          </p>
        </div>
      ) : !insights ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
          <p className="text-base font-medium text-slate-900">
            Ready to analyze {Math.min(responseCount, 100)} response
            {responseCount === 1 ? "" : "s"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Click &ldquo;Generate insights&rdquo; to extract key themes, complaints, and suggested
            next actions.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Summary</h2>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                AI · {analyzedCount} responses
              </span>
            </div>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {insights.summary}
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900">Top themes (AI)</h3>
              {insights.themes.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No themes identified.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm">
                  {insights.themes.map((t, i) => (
                    <li
                      key={`${t.name}-${i}`}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2"
                    >
                      <span className="text-slate-800">{t.name}</span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 border border-slate-200">
                        {t.count}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900">Complaints (AI)</h3>
              {insights.complaints.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No complaints reported.</p>
              ) : (
                <ul className="mt-3 list-disc space-y-2 pl-4 text-sm text-slate-700">
                  {insights.complaints.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900">Suggested actions (AI)</h3>
              {insights.actions.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No actions suggested.</p>
              ) : (
                <ul className="mt-3 list-disc space-y-2 pl-4 text-sm text-slate-700">
                  {insights.actions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
