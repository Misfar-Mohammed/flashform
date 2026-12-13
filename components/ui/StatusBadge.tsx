import type { EffectiveFormStatus } from "@/lib/form-utils";

const STATUS_STYLES: Record<EffectiveFormStatus, { label: string; classes: string }> = {
  draft: {
    label: "Draft",
    classes: "bg-slate-100 text-slate-700 border-slate-200",
  },
  live: {
    label: "Live",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  closed: {
    label: "Closed",
    classes: "bg-rose-50 text-rose-700 border-rose-200",
  },
  expired: {
    label: "Expired",
    classes: "bg-rose-50 text-rose-700 border-rose-200",
  },
  full: {
    label: "Full",
    classes: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export function StatusBadge({ status }: { status: EffectiveFormStatus }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.classes}`}
    >
      {style.label}
    </span>
  );
}

export function UrgentBadge() {
  return (
    <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
      Urgent
    </span>
  );
}
