import { notFound } from "next/navigation";
import { z } from "zod";
import { getBusiness, getFormById } from "@/lib/forms";
import { FormEditor } from "@/components/FormEditor";

export const dynamic = "force-dynamic";

export default async function EditFormPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    notFound();
  }

  const [form, business] = await Promise.all([getFormById(id), getBusiness()]);
  if (!form) {
    notFound();
  }

  return (
    <FormEditor
      initialForm={form}
      businessName={business?.name ?? "FlashForm Business"}
      logoUrl={business?.logo_url}
      accentColor={business?.accent_color}
    />
  );
}
