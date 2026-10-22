"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { changePasswordSchema, type ChangePasswordInput } from "@/lib/schemas/auth";
import { adminApi, ApiClientError } from "@/components/admin/api";
import { Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

export function ChangePasswordForm() {
  const [done, setDone] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput>({ resolver: zodResolver(changePasswordSchema) });

  const onSubmit = async (values: ChangePasswordInput) => {
    setServerError(null);
    try {
      await adminApi("/api/v1/auth/change-password", { method: "POST", body: values });
      setDone(true);
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : "Could not change the password.");
    }
  };

  if (done) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-6 py-5 text-sm text-emerald-800">
        Password updated. Your other sessions have been signed out.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex max-w-lg flex-col gap-5">
      {serverError && (
        <div role="alert" className="rounded-xl border border-terracotta/30 bg-terracotta/5 px-4 py-3 text-sm text-terracotta">
          {serverError}
        </div>
      )}
      <Input
        type="password"
        label="Current password"
        autoComplete="current-password"
        required
        error={errors.currentPassword?.message}
        {...register("currentPassword")}
      />
      <Input
        type="password"
        label="New password"
        autoComplete="new-password"
        required
        hint="Minimum 10 characters."
        error={errors.password?.message}
        {...register("password")}
      />
      <Input
        type="password"
        label="Confirm new password"
        autoComplete="new-password"
        required
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />
      <div>
        <Button type="submit" loading={isSubmitting}>
          Change password
        </Button>
      </div>
    </form>
  );
}
