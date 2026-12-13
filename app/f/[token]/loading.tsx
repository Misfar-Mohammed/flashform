export default function PublicFormLoading() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-xl animate-pulse rounded-2xl border border-slate-200 bg-white p-8">
        <div className="h-4 w-28 rounded bg-slate-200" />
        <div className="mt-3 h-7 w-2/3 rounded bg-slate-200" />
        <div className="mt-6 space-y-5">
          <div className="h-12 rounded-xl bg-slate-100" />
          <div className="h-12 rounded-xl bg-slate-100" />
          <div className="h-24 rounded-xl bg-slate-100" />
        </div>
      </div>
    </div>
  );
}
