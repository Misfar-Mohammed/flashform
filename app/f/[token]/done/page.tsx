import { notFound } from "next/navigation";
import { getBusiness, getFormByToken } from "@/lib/forms";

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

  const business = await getBusiness();

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12">
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-xl font-bold text-emerald-600">
          ✓
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-indigo-600">
          {business?.name ?? "FlashForm"}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Thank you!
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Your response to <span className="font-medium text-slate-900">{form.title}</span> has been
          received.
        </p>
      </div>
    </div>
  );
}
