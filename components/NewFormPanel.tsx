"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function NewFormPanel() {
  const router = useRouter();
  const [creatingBlank, setCreatingBlank] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStartBlank() {
    setError(null);
    setCreatingBlank(true);
    try {
      const res = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blank: true }),
      });
      const data = (await res.json()) as { form?: { id: string }; error?: string };
      if (!res.ok || !data.form) {
        setError(data.error ?? "Failed to create blank draft");
        setCreatingBlank(false);
        return;
      }
      router.push(`/forms/${data.form.id}/edit`);
    } catch {
      setError("Network error while creating draft");
      setCreatingBlank(false);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Quick start cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Start blank</h2>
            <p className="mt-1 text-sm text-slate-600">
              Open the editor with an empty form and add your own questions.
            </p>
          </div>
          <button
            type="button"
            onClick={handleStartBlank}
            disabled={creatingBlank}
            className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {creatingBlank ? "Creating..." : "Create blank form"}
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Use a template</h2>
            <p className="mt-1 text-sm text-slate-600">
              Pick from 9 ready-made order, booking, event, complaint, or review templates.
            </p>
          </div>
          <Link
            href="/templates"
            className="mt-5 block rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Browse templates
          </Link>
        </div>
      </div>
    </div>
  );
}
