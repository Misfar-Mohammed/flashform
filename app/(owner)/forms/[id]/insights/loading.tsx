export default function InsightsLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-10 w-64 rounded-xl bg-slate-200" />
      <div className="h-40 rounded-2xl border border-slate-200 bg-white" />
      <div className="grid gap-6 md:grid-cols-3">
        <div className="h-48 rounded-2xl border border-slate-200 bg-white" />
        <div className="h-48 rounded-2xl border border-slate-200 bg-white" />
        <div className="h-48 rounded-2xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}
