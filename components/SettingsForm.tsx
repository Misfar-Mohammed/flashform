"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { BusinessRow } from "@/lib/form-utils";

export function SettingsForm({ initialBusiness }: { initialBusiness: BusinessRow }) {
  const router = useRouter();
  const [name, setName] = useState(initialBusiness.name);
  const [industry, setIndustry] = useState(initialBusiness.industry ?? "");
  const [goal, setGoal] = useState(initialBusiness.goal ?? "");
  const [googleReviewUrl, setGoogleReviewUrl] = useState(
    initialBusiness.google_review_url ?? ""
  );
  const [logoUrl, setLogoUrl] = useState(initialBusiness.logo_url ?? "");
  const [accentColor, setAccentColor] = useState(initialBusiness.accent_color ?? "#4f46e5");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function handleLogoFile(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 150 * 1024) {
      setError("Logo image must be 150 KB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setSaving(true);

    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          industry: industry.trim() || null,
          goal: goal.trim() || null,
          google_review_url: googleReviewUrl.trim() || null,
          logo_url: logoUrl.trim() || null,
          accent_color: accentColor.trim() || null,
        }),
      });
      const data = (await res.json()) as { business?: BusinessRow; error?: string };
      if (!res.ok || !data.business) {
        setError(data.error ?? "Failed to update settings");
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError("Network error while saving settings");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
    >
      <div>
        <label htmlFor="business-name" className="block text-sm font-medium text-slate-700">
          Business name
        </label>
        <input
          id="business-name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      <div>
        <label htmlFor="google-review-url" className="block text-sm font-medium text-slate-700">
          Google review link (HTTPS)
        </label>
        <input
          id="google-review-url"
          type="url"
          value={googleReviewUrl}
          onChange={(e) => setGoogleReviewUrl(e.target.value)}
          placeholder="https://g.page/r/..."
          className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <p className="mt-1.5 text-xs text-slate-500">
          Shown equally to every customer who submits a review form, regardless of rating.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="business-industry" className="block text-sm font-medium text-slate-700">
            Industry
          </label>
          <input
            id="business-industry"
            type="text"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            placeholder="e.g., Bakery / Cafe"
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="logo-url" className="block text-sm font-medium text-slate-700">
            Logo (upload image or paste URL)
          </label>
          <div className="mt-1.5 flex items-center gap-2">
            {logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt="Business logo"
                className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover"
              />
            )}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleLogoFile}
              className="block w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700"
            />
          </div>
          <input
            id="logo-url"
            type="text"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            placeholder="https://example.com/logo.png"
            className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="business-goal" className="block text-sm font-medium text-slate-700">
          What you use FlashForm for
        </label>
        <textarea
          id="business-goal"
          rows={2}
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="e.g., Weekend cake orders and customer feedback"
          className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="accent-color" className="block text-sm font-medium text-slate-700">
          Public form accent colour
        </label>
        <div className="mt-1.5 flex items-center gap-2">
          <input
            type="color"
            aria-label="Choose accent colour"
            value={/^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : "#4f46e5"}
            onChange={(e) => setAccentColor(e.target.value)}
            className="h-10 w-12 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
          />
          <input
            id="accent-color"
            type="text"
            value={accentColor}
            onChange={(e) => setAccentColor(e.target.value)}
            placeholder="#4f46e5"
            className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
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

      {saved && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          Settings saved.
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save settings"}
      </button>
    </form>
  );
}
