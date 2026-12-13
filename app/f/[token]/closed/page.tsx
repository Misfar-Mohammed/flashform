import { notFound } from "next/navigation";
import { computeEffectiveStatus, getBusinessById, getFormByToken } from "@/lib/forms";

export const dynamic = "force-dynamic";

export default async function PublicFormClosedPage({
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
  const status = computeEffectiveStatus(form);

  let headline = "This form is closed";
  let detail = "This link is no longer accepting new responses.";

  if (status === "expired") {
    headline = "This form has expired";
    detail = "The deadline for submitting this form has passed.";
  } else if (status === "full") {
    headline = "This form is full";
    detail = "This form has reached its maximum number of responses.";
  } else if (status === "draft") {
    headline = "This form is not open yet";
    detail = "The owner has not published this form yet.";
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12">
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-lg font-bold text-rose-600">
          !
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-indigo-600">
          {business?.name ?? "FlashForm"}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{headline}</h1>
        <p className="mt-2 text-sm text-slate-600">{detail}</p>
      </div>
    </div>
  );
}
