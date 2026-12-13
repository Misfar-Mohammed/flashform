"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { computeEffectiveStatus, type FormRow } from "@/lib/form-utils";
import { StatusBadge } from "@/components/ui/StatusBadge";

export function QrCard({
  initialForm,
  publicUrl,
  qrDataUrl,
}: {
  initialForm: FormRow;
  publicUrl: string;
  qrDataUrl: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState<FormRow>(initialForm);
  const [copied, setCopied] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveStatus = computeEffectiveStatus(form);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy automatically. Copy the link text manually.");
    }
  }

  async function setStatus(status: "published" | "closed") {
    setError(null);
    setUpdating(true);
    try {
      const res = await fetch(`/api/forms/${form.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as { form?: FormRow; error?: string };
      if (!res.ok || !data.form) {
        setError(data.error ?? "Could not update form status");
        return;
      }
      setForm(data.form);
      router.refresh();
    } catch {
      setError("Network error while updating form status");
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{form.title}</h1>
            <StatusBadge status={effectiveStatus} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {form.response_count}
            {form.max_responses !== null ? ` / ${form.max_responses}` : ""} responses
            {form.expires_at ? ` · Expires ${new Date(form.expires_at).toLocaleString()}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/forms/${form.id}/edit`}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Edit form
          </Link>
          <Link
            href={`/forms/${form.id}/responses`}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            View responses
          </Link>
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

      {effectiveStatus === "draft" && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          This form is still a draft. Publish it before sharing the link with customers.
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Link & status card */}
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Shareable link</h2>
            <p className="mt-1 text-sm text-slate-500">
              Send this link directly in WhatsApp, Instagram bio, or SMS.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={publicUrl}
              aria-label="Public form link"
              className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-700"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <a
              href={publicUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Open public link
            </a>

            {form.status !== "published" ? (
              <button
                type="button"
                disabled={updating}
                onClick={() => setStatus("published")}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {updating ? "Updating..." : form.status === "closed" ? "Reopen form" : "Publish form"}
              </button>
            ) : (
              <button
                type="button"
                disabled={updating}
                onClick={() => setStatus("closed")}
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
              >
                {updating ? "Closing..." : "Close form now"}
              </button>
            )}
          </div>
        </div>

        {/* QR code card */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">QR Code</h2>
          <p className="mt-1 text-sm text-slate-500">
            Customers can scan this with any phone camera.
          </p>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrDataUrl}
            alt={`QR code for ${form.title}`}
            width={240}
            height={240}
            className="mt-4 rounded-xl border border-slate-100 bg-white p-2"
          />

          <a
            href={qrDataUrl}
            download={`${form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "flashform"}-qr.png`}
            className="mt-4 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Download QR PNG
          </a>
        </div>
      </div>
    </div>
  );
}
