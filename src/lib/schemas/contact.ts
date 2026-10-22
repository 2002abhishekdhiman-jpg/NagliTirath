import { z } from "zod";

/**
 * Contact form schema — shared by the client form (zodResolver) and the API
 * route handler (server-side validation). Pure module: no server-only imports.
 */
export const contactInputSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(200),
  subject: z.string().trim().min(2, "Please enter a subject").max(200),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(5000),
  consent: z
    .boolean()
    .refine((v) => v === true, { message: "Consent is required to process your enquiry" }),
  /** Honeypot: must be empty. */
  website: z.string().max(0).optional().or(z.literal("")),
});

export type ContactInput = z.infer<typeof contactInputSchema>;
