import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

// Auth screens are private and fully request-bound (reset token / `next`
// redirect come from the URL) — an instant static shell has no value here.
// Opts these routes out of instant-navigation validation (Next.js 16).
export const instant = false;

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ivory px-4 py-12">
      <Link href="/" className="mb-8 text-center">
        <span className="font-display text-3xl text-brown">Nangli Tirath</span>
        <span className="mt-1 block text-xs tracking-[0.25em] text-taupe uppercase">Administration</span>
      </Link>
      <div className="w-full max-w-md rounded-3xl border border-gold/30 bg-white p-8 shadow-heritage">
        {children}
      </div>
      <p className="mt-6 text-center text-xs text-taupe">
        Protected area — authorised personnel only.
      </p>
    </div>
  );
}
