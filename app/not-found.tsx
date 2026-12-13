import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-16">
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
          FlashForm
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Link not found
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          This form link does not exist or may have been removed.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}
