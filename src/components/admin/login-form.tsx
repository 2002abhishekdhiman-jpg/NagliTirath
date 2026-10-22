"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginInput } from "@/lib/schemas/auth";
import { adminApi, ApiClientError } from "@/components/admin/api";
import { Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

function safeNextPath(raw: string | null): string {
  if (!raw) return "/admin/dashboard";
  // Only same-origin absolute paths (never protocol-relative //host).
  return raw.startsWith("/") && !raw.startsWith("//") ? raw : "/admin/dashboard";
}

export function LoginForm({ nextPath }: { nextPath: string | null }) {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginInput) => {
    setServerError(null);
    try {
      await adminApi("/api/v1/auth/login", { method: "POST", body: values });
      // Full navigation so the server layout picks up the fresh session.
      window.location.assign(safeNextPath(nextPath));
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : "Sign in failed. Please try again.");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-2xl text-brown">Sign in</h1>
        <p className="mt-1 text-sm text-taupe">Manage the Nangli Tirath website.</p>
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
      <Input
        type="password"
        label="Password"
        autoComplete="current-password"
        required
        error={errors.password?.message}
        {...register("password")}
      />

      <Button type="submit" loading={isSubmitting} className="w-full">
        Sign in
      </Button>

      <div className="flex items-center justify-between text-sm">
        <Link href="/admin/forgot-password" className="text-terracotta hover:underline">
          Forgot password?
        </Link>
        <Link href="/" className="text-taupe hover:text-brown">
          ← Back to website
        </Link>
      </div>
    </form>
  );
}
