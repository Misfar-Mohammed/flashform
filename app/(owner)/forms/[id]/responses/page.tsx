import { notFound } from "next/navigation";
import { z } from "zod";
import { getFormById, listResponses } from "@/lib/forms";
import { ResponseTable } from "@/components/ResponseTable";

export const dynamic = "force-dynamic";

export default async function FormResponsesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    notFound();
  }

  const form = await getFormById(id);
  if (!form) {
    notFound();
  }

  const responses = await listResponses(id);

  return <ResponseTable form={form} initialResponses={responses} />;
}
