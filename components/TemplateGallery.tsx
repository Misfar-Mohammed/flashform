"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { FormTemplate } from "@/lib/templates";

export function TemplateGallery({ templates }: { templates: FormTemplate[] }) {
  const router = useRouter();
  const [creatingSlug, setCreatingSlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSelect(slug: string) {
    setError(null);
    setCreatingSlug(slug);
    try {
      const res = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateSlug: slug }),
      });
      const data = (await res.json()) as { form?: { id: string }; error?: string };
      if (!res.ok || !data.form) {
        setError(data.error ?? "Failed to create draft from template");
        setCreatingSlug(null);
        return;
      }
      router.push(`/forms/${data.form.id}/edit`);
    } catch {
      setError("Network error while creating draft");
      setCreatingSlug(null);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map((tpl) => {
          const busy = creatingSlug === tpl.slug;
          return (
            <div
              key={tpl.slug}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-slate-900">{tpl.name}</h2>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {tpl.kind === "review" ? "Review" : "Form"}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{tpl.summary}</p>
                <p className="mt-3 text-xs text-slate-400">
                  {tpl.questions.length} questions:{" "}
                  {tpl.questions.map((q) => q.label).slice(0, 3).join(", ")}
                  {tpl.questions.length > 3 ? "…" : ""}
                </p>
              </div>

              <button
                type="button"
                disabled={creatingSlug !== null}
                onClick={() => handleSelect(tpl.slug)}
                className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {busy ? "Creating draft..." : "Use template"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
