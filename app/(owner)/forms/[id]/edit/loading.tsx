export default function EditFormLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-16 rounded-2xl border border-slate-200 bg-white" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-96 rounded-2xl border border-slate-200 bg-white lg:col-span-7" />
        <div className="h-96 rounded-2xl border border-slate-200 bg-white lg:col-span-5" />
      </div>
    </div>
  );
}
