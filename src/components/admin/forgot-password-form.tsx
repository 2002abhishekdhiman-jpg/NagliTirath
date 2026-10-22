"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { forgotPasswordSchema, type ForgotPasswordInput } from "@/lib/schemas/auth";
import { adminApi, ApiClientError } from "@/components/admin/api";
import { Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

export function ForgotPasswordForm() {
  const [sent, setSent] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = async (values: ForgotPasswordInput) => {
    setServerError(null);
    try {
      await adminApi("/api/v1/auth/forgot-password", { method: "POST", body: values });
      setSent(true);
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : "Request failed. Please try again.");
    }
  };

  if (sent) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="font-display text-2xl text-brown">Check your inbox</h1>
        <p className="text-sm leading-relaxed text-taupe">
          If an active account exists for that address, a password reset link has been sent.
          The link is valid for one hour.
        </p>
        <Link href="/admin/login" className="text-sm font-medium text-terracotta hover:underline">
          ← Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-2xl text-brown">Reset password</h1>
        <p className="mt-1 text-sm text-taupe">
          We will email you a one-hour reset link.
        </p>
      </div>

      {serverError && (
        <div role="alert" className="rounded-xl border border-terracotta/30 bg-terracotta/5 px-4 py-3 text-sm text-terracotta">
          {serverError}
        </div>
      )}

      <Input
        type="email"
        label="Email address"
        autoComplete="email"
        required
        error={errors.email?.message}
        {...register("email")}
      />

      <Button type="submit" loading={isSubmitting} className="w-full">
        Send reset link
      </Button>

      <Link href="/admin/login" className="text-center text-sm text-taupe hover:text-brown">
        ← Back to sign in
      </Link>
    </form>
  );
}
