import { getBusiness } from "@/lib/forms";
import { SettingsForm } from "@/components/SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const business = await getBusiness();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500">
          Configure your business name, Google review link, logo URL, and accent colour.
        </p>
      </div>

      {!business ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          No business profile found. Run the database seed script first.
        </div>
      ) : (
        <SettingsForm initialBusiness={business} />
      )}
    </div>
  );
}
