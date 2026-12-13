export default function ShareLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-12 w-72 rounded-xl bg-slate-200" />
      <div className="grid gap-6 md:grid-cols-2">
        <div className="h-64 rounded-2xl border border-slate-200 bg-white" />
        <div className="h-64 rounded-2xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}
