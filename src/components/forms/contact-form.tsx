"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, AlertCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Checkbox } from "@/components/ui/field";
import { contactInputSchema } from "@/lib/schemas/contact";

type ContactValues = z.infer<typeof contactInputSchema>;

/**
 * Functional contact form → POST /api/v1/contact.
 * Client validation + server-side validation, honeypot, rate limiting and
 * clear loading/success/failure states.
 */
export function ContactForm() {
  const [state, setState] = React.useState<{ status: "idle" | "success" | "error"; message?: string }>({
    status: "idle",
  });

  const form = useForm<ContactValues>({
    resolver: zodResolver(contactInputSchema),
    defaultValues: { name: "", email: "", subject: "", message: "", consent: false, website: "" },
    mode: "onBlur",
  });

  const onSubmit = async (values: ContactValues) => {
    setState({ status: "idle" });
    try {
      const res = await fetch("/api/v1/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = (await res.json().catch(() => null)) as
        | { success: boolean; error?: { message?: string; details?: Array<{ path: string; message: string }> } }
        | null;
      if (!res.ok || !json?.success) {
        const firstDetail = json?.error?.details?.[0];
        setState({
          status: "error",
          message: firstDetail ? `${firstDetail.path}: ${firstDetail.message}` : json?.error?.message ?? "Something went wrong. Please try again.",
        });
        return;
      }
      setState({ status: "success" });
      form.reset();
    } catch {
      setState({ status: "error", message: "Network error — please check your connection and try again." });
    }
  };

  if (state.status === "success") {
    return (
      <div
        role="status"
        className="flex flex-col items-center gap-3 rounded-3xl border border-emerald-200 bg-emerald-50 px-6 py-14 text-center"
      >
        <CheckCircle2 className="size-9 text-emerald-600" aria-hidden />
        <h3 className="font-display text-xl text-brown">Message received</h3>
        <p className="max-w-md text-sm leading-relaxed text-brown-700">
          Thank you for writing. Your message has been recorded and the trust&apos;s team will
          respond to the email address you provided.
        </p>
        <Button variant="secondary" size="sm" onClick={() => setState({ status: "idle" })}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      className="space-y-5 rounded-3xl border border-gold/35 bg-white p-6 shadow-heritage sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          label="Name"
          autoComplete="name"
          error={form.formState.errors.name?.message}
          {...form.register("name")}
        />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          error={form.formState.errors.email?.message}
          {...form.register("email")}
        />
      </div>

      <Input
        label="Subject"
        error={form.formState.errors.subject?.message}
        {...form.register("subject")}
      />

      <Textarea
        label="Message"
        rows={7}
        hint="Please include enough detail for us to understand your enquiry."
        error={form.formState.errors.message?.message}
        {...form.register("message")}
      />

      {/* Honeypot — hidden from humans */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden>
        <label htmlFor="contact-website">Website</label>
        <input id="contact-website" type="text" tabIndex={-1} autoComplete="off" {...form.register("website")} />
      </div>

      <Checkbox
        label={
          <>
            I consent to my details being stored for the purpose of responding to this enquiry. My
            details will not be published or shared publicly.
          </>
        }
        error={form.formState.errors.consent?.message}
        {...form.register("consent")}
      />

      {state.status === "error" && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-terracotta/30 bg-terracotta/5 p-4 text-sm text-terracotta">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{state.message}</span>
        </div>
      )}

      <Button type="submit" loading={form.formState.isSubmitting} className="w-full sm:w-auto">
        <Send className="size-4" aria-hidden /> Send message
      </Button>
    </form>
  );
}
