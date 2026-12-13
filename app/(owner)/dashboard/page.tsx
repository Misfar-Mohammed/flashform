import Link from "next/link";
import {
  computeEffectiveStatus,
  getBusiness,
  getDashboardMetrics,
  listForms,
} from "@/lib/forms";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const business = await getBusiness();
  if (!business) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        No business profile found. Run the database seed script to initialize your workspace.
      </div>
    );
  }

  const forms = await listForms(business.id);
  const metrics = await getDashboardMetrics(business.id, forms);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500">
            Manage temporary forms, review pages, and incoming customer responses.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/templates"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Browse templates
          </Link>
          <Link
            href="/forms/new"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          >
            New form
          </Link>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Active forms</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{metrics.activeForms}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Total responses</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{metrics.totalResponses}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Average rating</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {metrics.averageRating !== null ? `${metrics.averageRating} / 5` : "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Urgent count</p>
          <p className="mt-2 text-3xl font-bold text-amber-600">{metrics.urgentCount}</p>
        </div>
      </div>

      {/* Forms list */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Your forms</h2>
        </div>

        {forms.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-base font-medium text-slate-900">No forms yet</p>
            <p className="mt-1 text-sm text-slate-500">
              Describe what you need or start from a ready-made template.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link
                href="/forms/new"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Create with AI or blank
              </Link>
              <Link
                href="/templates"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Use a template
              </Link>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {forms.map((form) => {
              const effStatus = computeEffectiveStatus(form);
              return (
                <li
                  key={form.id}
                  className="flex flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/forms/${form.id}/edit`}
                        className="truncate text-base font-semibold text-slate-900 hover:text-indigo-600"
                      >
                        {form.title}
                      </Link>
                      <StatusBadge status={effStatus} />
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                        {form.kind === "review" ? "Review" : "Form"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {form.response_count}
                      {form.max_responses !== null ? ` / ${form.max_responses}` : ""} responses
                      {form.expires_at
                        ? ` · Expires ${new Date(form.expires_at).toLocaleString()}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/forms/${form.id}/edit`}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </Link>
                    <Link
                      href={`/forms/${form.id}/share`}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Share
                    </Link>
                    <Link
                      href={`/forms/${form.id}/responses`}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Responses
                    </Link>
                    <Link
                      href={`/forms/${form.id}/insights`}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Insights
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
