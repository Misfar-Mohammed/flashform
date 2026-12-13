"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

const EXAMPLE_PROMPTS = [
  "Birthday cake pre-order form with flavour, size, pickup date, and delivery notes",
  "Weekend haircut booking form with service type, preferred date, and time slot",
  "Customer review page for our bakery with star rating and comment",
];

export function NewFormPanel() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [creatingBlank, setCreatingBlank] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || generating || creatingBlank || uploadingPhoto) return;
    setError(null);

    const allowed = new Set(["image/png", "image/jpeg", "image/webp"]);
    if (!allowed.has(file.type)) {
      setError("Please upload a PNG, JPG, or WEBP photo.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError("Photo must be 3 MB or smaller.");
      return;
    }

    setUploadingPhoto(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const str = typeof reader.result === "string" ? reader.result : "";
          const idx = str.indexOf(",");
          resolve(idx >= 0 ? str.slice(idx + 1) : str);
        };
        reader.onerror = () => reject(new Error("Read failed"));
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/ai/photo-to-form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64, mimeType: file.type }),
      });
      const data = (await res.json()) as { form?: { id: string }; error?: string };
      if (!res.ok || !data.form) {
        setError(data.error ?? "Could not extract form from photo.");
        setUploadingPhoto(false);
        return;
      }
      router.push(`/forms/${data.form.id}/edit`);
    } catch {
      setError("Network error while reading photo.");
      setUploadingPhoto(false);
    }
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim() || generating || creatingBlank) return;

    setError(null);
    setGenerating(true);
    try {
      const res = await fetch("/api/ai/generate-form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim() }),
      });
      const raw = await res.text();
      let data: { form?: { id: string }; error?: string } = {};
      try {
        data = JSON.parse(raw);
      } catch {
        // non-JSON response
      }
      if (!res.ok || !data.form) {
        setError(data.error ?? `Could not generate form (HTTP ${res.status}). Try again or use a template.`);
        setGenerating(false);
        return;
      }
      router.push(`/forms/${data.form.id}/edit`);
    } catch {
      setError("Network error while generating form");
      setGenerating(false);
    }
  }

  async function handleStartBlank() {
    if (generating || creatingBlank) return;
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

      {/* Describe to form (AI) */}
      <form
        onSubmit={handleGenerate}
        className="space-y-4 rounded-2xl border border-indigo-100 bg-white p-6 shadow-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Describe what you need</h2>
            <p className="mt-1 text-sm text-slate-600">
              Write one sentence and AI will create an editable draft (3–10 questions) for you to
              review before publishing.
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            AI
          </span>
        </div>

        <textarea
          rows={3}
          required
          maxLength={600}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g., Custom cake order form with flavour, size, pickup date, and allergies"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />

        <div className="flex flex-wrap gap-2">
          {EXAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setPrompt(sample)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-left text-xs text-slate-600 hover:bg-slate-100"
            >
              {sample}
            </button>
          ))}
        </div>

        <button
          type="submit"
          disabled={generating || creatingBlank || uploadingPhoto || !prompt.trim()}
          className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
        >
          {generating ? "Generating draft..." : "Generate draft"}
        </button>
      </form>

      {/* Photo to form (AI) */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">Photo to form</h2>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
              AI
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Upload a photo of a paper form (PNG, JPG, WEBP up to 3 MB) to create an editable draft.
            The photo is not stored.
          </p>
        </div>
        <label className="shrink-0 cursor-pointer rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-center text-sm font-semibold text-indigo-700 hover:bg-indigo-100">
          {uploadingPhoto ? "Reading photo..." : "Upload form photo"}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={uploadingPhoto || generating || creatingBlank}
            onChange={handlePhotoUpload}
            className="hidden"
          />
        </label>
      </div>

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
            disabled={creatingBlank || generating}
            className="mt-5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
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
