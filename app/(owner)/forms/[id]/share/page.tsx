import { headers } from "next/headers";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { z } from "zod";
import { getFormById, getPublicBaseUrl } from "@/lib/forms";
import { QrCard } from "@/components/QrCard";

export const dynamic = "force-dynamic";

export default async function ShareFormPage({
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

  const hdrs = await headers();
  const baseUrl = getPublicBaseUrl(hdrs.get("host"), hdrs.get("x-forwarded-proto"));
  const publicUrl = `${baseUrl}/f/${form.token}`;
  const qrDataUrl = await QRCode.toDataURL(publicUrl, {
    width: 280,
    margin: 2,
    color: {
      dark: "#0f172a",
      light: "#ffffff",
    },
  });

  return <QrCard initialForm={form} publicUrl={publicUrl} qrDataUrl={qrDataUrl} />;
}
