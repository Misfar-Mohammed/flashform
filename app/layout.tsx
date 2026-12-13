import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FlashForm — Temporary forms and review pages",
  description:
    "Small businesses create temporary forms and review pages by describing what they need, share a link or QR code, and get answers translated, flagged and summarized.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
