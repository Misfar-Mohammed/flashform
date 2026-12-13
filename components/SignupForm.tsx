"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Question } from "@/lib/schemas";

const INDUSTRIES = [
  "Bakery / Cafe",
  "Restaurant / Food",
  "Salon / Spa",
  "Events & Workshops",
  "Freelancer / Agency",
  "Retail / Shop",
  "Home Services",
  "Other",
];

interface StarterPreview {
  title: string;
  description: string;
  kind: "form" | "review";
  questions: Question[];
}

export function SignupForm() {
  const router = useRouter();
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [industry, setIndustry] = useState(INDUSTRIES[0]);
  const [goal, setGoal] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [accentColor, setAccentColor] = useState("#4f46e5");

  const [preview, setPreview] = useState<StarterPreview | null>(null);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  async function handlePreviewAi() {
    setError(null);
    if (!businessName.trim() || goal.trim().length < 5) {
      setError("Enter your business name and a brief description of your goal first.");
      return;
    }
    setGeneratingAi(true);
    try {
      const res = await fetch("/api/ai/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName: businessName.trim(),
          industry,
          goal: goal.trim(),
        }),
      });
      const data = (await res.json()) as { starterForm?: StarterPreview; error?: string };
      if (!res.ok || !data.starterForm) {
        setError(data.error ?? "Could not generate AI preview right now.");
        return;
      }
      setPreview(data.starterForm);
    } catch {
      setError("Network error while generating AI starter form.");
    } finally {
      setGeneratingAi(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName: businessName.trim(),
          email: email.trim(),
          password,
          industry,
          goal: goal.trim(),
          logo_url: logoUrl.trim() || null,
          accent_color: accentColor,
          ...(preview ? { starterForm: preview } : {}),
        }),
      });
      const rawText = await res.text();
      let data: {
        ok?: boolean;
        starterFormId?: string | null;
        error?: string;
      } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        // non-JSON error body
      }
      if (!res.ok) {
        setError(data.error ?? `Account creation failed (HTTP ${res.status})`);
        setSubmitting(false);
        return;
      }
      router.push(data.starterFormId ? `/forms/${data.starterFormId}/edit` : "/dashboard");
      router.refresh();
    } catch {
      setError("Network error while creating account");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="signup-business" className="block text-sm font-medium text-slate-700">
            Business name
          </label>
          <input
            id="signup-business"
            type="text"
            required
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="e.g., Sari's Bakery"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div>
          <label htmlFor="signup-industry" className="block text-sm font-medium text-slate-700">
            Industry
          </label>
          <select
            id="signup-industry"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          >
            {INDUSTRIES.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="signup-email" className="block text-sm font-medium text-slate-700">
            Email address
          </label>
          <input
            id="signup-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@business.com"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div>
          <label htmlFor="signup-password" className="block text-sm font-medium text-slate-700">
            Password (min 6 characters)
          </label>
          <input
            id="signup-password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a password"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="signup-goal" className="block text-sm font-medium text-slate-700">
            Why are you creating FlashForm?
          </label>
          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
            AI-tailored setup
          </span>
        </div>
        <textarea
          id="signup-goal"
          rows={3}
          required
          minLength={5}
          maxLength={600}
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="e.g., I want to collect weekend custom cake pre-orders with pickup dates and allergy notes."
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="text-xs text-slate-500">
            FlashForm AI will build a custom starter form for your workspace automatically.
          </p>
          <button
            type="button"
            disabled={generatingAi}
            onClick={handlePreviewAi}
            className="shrink-0 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
          >
            {generatingAi ? "Generating..." : "Preview AI starter form"}
          </button>
        </div>
      </div>

      {preview && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-900">{preview.title}</p>
            <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-800">
              AI Preview · {preview.questions.length} questions
            </span>
          </div>
          <p className="text-xs text-slate-600">{preview.description}</p>
          <ul className="mt-1 space-y-1 text-xs text-slate-700">
            {preview.questions.map((q) => (
              <li key={q.id}>
                • {q.label} ({q.type.replace("_", " ")})
                {q.required ? " *" : ""}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Logo upload + colour */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-slate-700">
            Business logo (optional)
          </label>
          <div className="mt-1.5 flex items-center gap-3">
            {logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt="Logo preview"
                className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
              />
            )}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleLogoFile}
              className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
            />
            {logoUrl && (
              <button
                type="button"
                onClick={() => setLogoUrl("")}
                className="text-xs text-slate-500 hover:text-rose-600"
              >
                Clear
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-400">PNG, JPG, WEBP, or SVG up to 150 KB.</p>
        </div>

        <div>
          <label htmlFor="signup-accent" className="block text-sm font-medium text-slate-700">
            Brand colour
          </label>
          <div className="mt-1.5 flex items-center gap-2">
            <input
              type="color"
              aria-label="Choose brand colour"
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
              className="h-10 w-12 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
            />
            <input
              id="signup-accent"
              type="text"
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
              className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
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

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
      >
        {submitting ? "Creating your workspace..." : "Create Account & Launch Workspace"}
      </button>

      <p className="text-center text-xs text-slate-500">
        Already have an account?{" "}
        <Link href="/" className="font-semibold text-indigo-600 hover:underline">
          Sign in here
        </Link>
      </p>
    </form>
  );
}
