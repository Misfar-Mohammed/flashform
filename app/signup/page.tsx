import Link from "next/link";
import { redirect } from "next/navigation";
import { isOwnerAuthenticated } from "@/lib/auth";
import { SignupForm } from "@/components/SignupForm";

export const dynamic = "force-dynamic";

export default async function SignupPage() {
  if (await isOwnerAuthenticated()) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="inline-flex items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/flashform-logo.png" alt="FlashForm" className="h-8 w-auto" />
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Create your business account
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Share your industry, upload your logo, and tell FlashForm AI what you want to
              collect — we will set up your workspace and starter form automatically.
            </p>
          </div>

          <SignupForm />
        </div>
      </main>
    </div>
  );
}
