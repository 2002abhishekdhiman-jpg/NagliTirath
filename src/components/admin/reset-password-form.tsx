"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { resetPasswordSchema, type ResetPasswordInput } from "@/lib/schemas/auth";
import { adminApi, ApiClientError } from "@/components/admin/api";
import { Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

export function ResetPasswordForm({ token }: { token: string }) {
  const [done, setDone] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token },
  });

  const onSubmit = async (values: ResetPasswordInput) => {
    setServerError(null);
    try {
      await adminApi("/api/v1/auth/reset-password", { method: "POST", body: values });
      setDone(true);
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : "Reset failed. Please try again.");
    }
  };

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="font-display text-2xl text-brown">Password updated</h1>
        <p className="text-sm leading-relaxed text-taupe">
          Your password has been reset and all existing sessions were revoked.
        </p>
        <Link href="/admin/login" className="text-sm font-medium text-terracotta hover:underline">
          Sign in with your new password →
        </Link>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="font-display text-2xl text-brown">Invalid link</h1>
        <p className="text-sm text-taupe">
          This reset link is missing its token. Request a new one.
        </p>
        <Link href="/admin/forgot-password" className="text-sm font-medium text-terracotta hover:underline">
          Request a reset link
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-2xl text-brown">Choose a new password</h1>
        <p className="mt-1 text-sm text-taupe">Minimum 10 characters.</p>
      </div>

      {serverError && (
        <div role="alert" className="rounded-xl border border-terracotta/30 bg-terracotta/5 px-4 py-3 text-sm text-terracotta">
          {serverError}
        </div>
      )}

      <input type="hidden" {...register("token")} />
      <Input
        type="password"
        label="New password"
        autoComplete="new-password"
        required
        error={errors.password?.message}
        {...register("password")}
      />
      <Input
        type="password"
        label="Confirm password"
        autoComplete="new-password"
        required
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />

      <Button type="submit" loading={isSubmitting} className="w-full">
        Reset password
      </Button>
    </form>
  );
}
