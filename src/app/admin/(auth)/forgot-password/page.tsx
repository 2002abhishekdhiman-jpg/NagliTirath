import { ForgotPasswordForm } from "@/components/admin/forgot-password-form";

// Request-bound private screen (auth / panel): blocking on URL data is
// intentional — opts out of Next.js instant-navigation URL-data validation.
export const instant = false;

export default function AdminForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
