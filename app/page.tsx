import Link from "next/link";
import { isOwnerAuthenticated } from "@/lib/auth";
import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const authenticated = await isOwnerAuthenticated();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="inline-flex items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/flashform-logo.png" alt="FlashForm" className="h-8 w-auto" />
          </Link>
          {authenticated ? (
            <Link
              href="/dashboard"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
            >
              Open Dashboard
            </Link>
          ) : (
            <div className="flex items-center gap-3">
              <span className="hidden rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 sm:inline-flex">
                AI-Powered Forms &amp; Reviews
              </span>
              <Link
                href="/signup"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
              >
                Create account
              </Link>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-6 lg:col-span-7">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-tight">
              Temporary forms and review pages, ready in seconds.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Stop losing customer orders, bookings, and feedback in scattered chat threads.
              Describe what you need, share a link or QR code with an automatic expiry or capacity
              limit, and get every answer translated, flagged, and summarized.
            </p>

            <div className="grid gap-4 pt-2 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-sm font-semibold text-slate-900">1. Create in seconds</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Describe your form in one sentence or start from 9 ready-made business templates.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-sm font-semibold text-slate-900">2. Share &amp; auto-close</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Mobile-ready links and QR codes that close automatically at your deadline or limit.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <p className="text-sm font-semibold text-slate-900">3. Triage with AI</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Automatic English translation, urgency flags, review links, and instant insights.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-5">
            {authenticated ? (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold text-slate-900">Welcome back</h2>
                <p className="text-sm text-slate-600">
                  Your workspace session is active. Continue to your dashboard to manage forms and
                  responses.
                </p>
                <Link
                  href="/dashboard"
                  className="block w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-center text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
                >
                  Open Dashboard
                </Link>
              </div>
            ) : (
              <div className="space-y-5">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">Owner Sign In</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Sign in with your workspace password to manage forms, QR codes, and responses.
                  </p>
                </div>
                <LoginForm />
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
