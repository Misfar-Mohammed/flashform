import { notFound } from "next/navigation";
import { getBusinessById, getFormByToken } from "@/lib/forms";

export const dynamic = "force-dynamic";

export default async function PublicFormDonePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const form = await getFormByToken(token);
  if (!form) {
    notFound();
  }

  const business = await getBusinessById(form.business_id);
  const safeAccent =
    business?.accent_color && /^#[0-9a-fA-F]{6}$/.test(business.accent_color)
      ? business.accent_color
      : "#4f46e5";
  const googleUrl =
    form.kind === "review" &&
    business?.google_review_url &&
    business.google_review_url.startsWith("https://")
      ? business.google_review_url
      : null;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12">
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-xl font-bold text-emerald-600">
          ✓
        </div>
        {business?.logo_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={business.logo_url}
            alt={`${business.name} logo`}
            className="mx-auto mt-4 h-10 w-10 rounded-lg border border-slate-100 object-cover"
          />
        )}
        <p
          className="mt-4 text-xs font-semibold uppercase tracking-wide"
          style={{ color: safeAccent }}
        >
          {business?.name ?? "FlashForm"}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Thank you!
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Your {form.kind === "review" ? "feedback" : "response"} for{" "}
          <span className="font-medium text-slate-900">{form.title}</span> has been received.
        </p>

        {googleUrl && (
          <div className="mt-6 border-t border-slate-100 pt-6">
            <p className="text-xs text-slate-500">
              If you would also like to share your experience publicly:
            </p>
            <a
              href={googleUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ backgroundColor: safeAccent }}
              className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:opacity-95"
            >
              Leave a Google Review
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
