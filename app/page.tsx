import Link from "next/link";
import { isOwnerAuthenticated } from "@/lib/auth";
import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const authenticated = await isOwnerAuthenticated();

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-5xl items-center gap-10 lg:grid-cols-2 lg:gap-12">
        <div className="space-y-6">
          <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            FlashForm
          </span>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Temporary forms and review pages, ready in seconds.
          </h1>

          <p className="text-base leading-relaxed text-slate-600">
            Stop losing customer orders, bookings, and feedback in scattered chats. Describe what
            you need, share a link or QR code with an automatic expiry or response limit, and get
            every answer translated, flagged for urgency, and summarized.
          </p>

          <ul className="space-y-2.5 text-sm text-slate-700">
            <li className="flex items-start gap-2.5">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-600" />
              <span>Describe your form in one sentence or start from 9 ready-made templates.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-600" />
              <span>Mobile-first public links and QR codes that close automatically on time or at capacity.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-600" />
              <span>Automatic English translation, urgency flags, and actionable insights.</span>
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {authenticated ? (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-slate-900">Welcome back</h2>
              <p className="text-sm text-slate-600">
                Your owner session is active. Open your dashboard to create or manage forms.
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
                <h2 className="text-xl font-semibold text-slate-900">Owner demo login</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Sign in with your demo password to manage forms and responses.
                </p>
              </div>
              <LoginForm />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
