import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth/context";
import { ChangePasswordForm } from "@/components/admin/change-password-form";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export const metadata: Metadata = { title: "Change password" };

export default async function ChangePasswordPage() {
  await requireAuth();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl text-brown">Change password</h1>
        <p className="mt-1 text-sm text-taupe">
          Changing your password signs out every other session.
        </p>
      </div>
      <ChangePasswordForm />
    </div>
  );
}
