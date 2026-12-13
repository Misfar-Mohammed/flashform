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
