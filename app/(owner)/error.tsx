"use client";

export default function OwnerError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6">
      <h2 className="text-base font-semibold text-rose-900">Something went wrong</h2>
      <p className="mt-1 text-sm text-rose-700">
        {error.message || "Unable to load this page. Check your database connection and try again."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-4 rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700"
      >
        Try again
      </button>
    </div>
  );
}
