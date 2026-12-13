import Link from "next/link";
import { FORM_TEMPLATES } from "@/lib/templates";
import { TemplateGallery } from "@/components/TemplateGallery";

export const dynamic = "force-dynamic";

export default function TemplatesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Templates</h1>
          <p className="text-sm text-slate-500">
            Choose a ready-made template to create an editable draft in one click.
          </p>
        </div>
        <Link
          href="/forms/new"
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Back to New form
        </Link>
      </div>

      <TemplateGallery templates={FORM_TEMPLATES} />
    </div>
  );
}
