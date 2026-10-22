import { describe, it, expect } from "vitest";
import { contactInputSchema } from "@/lib/schemas/contact";
import {
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "@/lib/schemas/auth";
import { searchQuerySchema, listQuerySchema } from "@/lib/schemas/query";

const validContact = {
  name: "Ram Kumar",
  email: "ram@example.com",
  subject: "Visitor information",
  message: "Namaste, when is the ashram open for visitors?",
  consent: true,
};

describe("contactInputSchema", () => {
  it("accepts a valid submission", () => {
    expect(contactInputSchema.safeParse(validContact).success).toBe(true);
  });

  it("requires consent", () => {
    const result = contactInputSchema.safeParse({ ...validContact, consent: false });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const result = contactInputSchema.safeParse({ ...validContact, email: "not-an-email" });
    expect(result.success).toBe(false);
  });

  it("rejects short messages", () => {
    const result = contactInputSchema.safeParse({ ...validContact, message: "hi" });
    expect(result.success).toBe(false);
  });

  it("flags honeypot-filled submissions (website field)", () => {
    const result = contactInputSchema.safeParse({ ...validContact, website: "spam.example" });
    expect(result.success).toBe(false);
  });
});

describe("auth schemas", () => {
  it("loginSchema lowercases and trims the email", () => {
    const parsed = loginSchema.parse({ email: "  ADMIN@Example.COM ", password: "secret" });
    expect(parsed.email).toBe("admin@example.com");
  });

  it("forgotPasswordSchema validates emails", () => {
    expect(forgotPasswordSchema.safeParse({ email: "a@b.co" }).success).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: "nope" }).success).toBe(false);
  });

  it("resetPasswordSchema enforces minimum length and confirmation match", () => {
    expect(
      resetPasswordSchema.safeParse({
        token: "abcdefghij",
        password: "short",
        confirmPassword: "short",
      }).success
    ).toBe(false);
    expect(
      resetPasswordSchema.safeParse({
        token: "abcdefghij",
        password: "longenough123",
        confirmPassword: "different123",
      }).success
    ).toBe(false);
    expect(
      resetPasswordSchema.safeParse({
        token: "abcdefghij",
        password: "longenough123",
        confirmPassword: "longenough123",
      }).success
    ).toBe(true);
  });
});

describe("query schemas", () => {
  it("listQuerySchema coerces and defaults pagination", () => {
    const parsed = listQuerySchema.parse({ page: "2", pageSize: "9" });
    expect(parsed.page).toBe(2);
    expect(parsed.pageSize).toBe(9);
    expect(listQuerySchema.parse({}).page).toBe(1);
  });

  it("listQuerySchema caps pageSize at 50", () => {
    expect(listQuerySchema.safeParse({ pageSize: 500 }).success).toBe(false);
  });

  it("searchQuerySchema restricts the type whitelist", () => {
    expect(searchQuerySchema.safeParse({ q: "ashram", type: "bogus" }).success).toBe(false);
    expect(searchQuerySchema.safeParse({ q: "ashram", type: "gurus" }).success).toBe(true);
  });
});
