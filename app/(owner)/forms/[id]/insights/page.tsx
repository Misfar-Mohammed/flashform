import { notFound } from "next/navigation";
import { z } from "zod";
import { getFormById, listResponses } from "@/lib/forms";
import { InsightsPanel } from "@/components/InsightsPanel";

export const dynamic = "force-dynamic";

export default async function FormInsightsPage({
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

  return <InsightsPanel form={form} responseCount={responses.length} />;
}
