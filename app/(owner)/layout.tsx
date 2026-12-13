import { requireOwnerSession } from "@/lib/auth";
import { getBusiness } from "@/lib/forms";
import { OwnerShell } from "@/components/OwnerShell";

export const dynamic = "force-dynamic";

export default async function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireOwnerSession();
  const business = await getBusiness();

  return (
    <OwnerShell businessName={business?.name ?? "FlashForm Business"}>
      {children}
    </OwnerShell>
  );
}
