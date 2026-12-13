import { notFound, redirect } from "next/navigation";
import { getBusinessById, getFormByToken, isFormOpen } from "@/lib/forms";
import { FormRenderer } from "@/components/FormRenderer";

export const dynamic = "force-dynamic";

export default async function PublicFormPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const form = await getFormByToken(token);
  if (!form) {
    notFound();
  }

  if (!isFormOpen(form)) {
    redirect(`/f/${encodeURIComponent(token)}/closed`);
  }

  const business = await getBusinessById(form.business_id);

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-xl">
        <FormRenderer
          token={form.token}
          title={form.title}
          description={form.description}
          businessName={business?.name ?? "FlashForm"}
          questions={form.questions}
          kind={form.kind}
          mode={form.mode}
          logoUrl={business?.logo_url}
          accentColor={business?.accent_color}
        />
      </div>
    </div>
  );
}
