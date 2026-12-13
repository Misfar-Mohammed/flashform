import { NewFormPanel } from "@/components/NewFormPanel";

export const dynamic = "force-dynamic";

export default function NewFormPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">New form</h1>
        <p className="text-sm text-slate-500">
          Describe what you need in one sentence, start from scratch, or pick a template.
        </p>
      </div>

      <NewFormPanel />
    </div>
  );
}
