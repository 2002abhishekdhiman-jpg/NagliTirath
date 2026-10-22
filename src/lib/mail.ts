import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { logger } from "@/lib/logger";

/**
 * Outbound email.
 *
 * With SMTP_* configured → sends via the transactional provider/SMTP relay.
 * Without SMTP → "outbox mode": the full message is logged (dev/test) so
 * password-reset flows remain testable without a mail server.
 */

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: Number(process.env.SMTP_PORT ?? 587) === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  }
  return transporter;
}

export async function sendMail(message: MailMessage): Promise<{ queued: boolean; mode: "smtp" | "outbox" }> {
  const from = process.env.MAIL_FROM ?? "Nangli Tirath <no-reply@localhost>";
  const transport = getTransporter();
  if (transport) {
    try {
      await transport.sendMail({ from, ...message });
      return { queued: true, mode: "smtp" };
    } catch (err) {
      logger.error({ err, to: "[redacted]" }, "SMTP send failed — falling back to outbox log");
    }
  }
  // Outbox mode: never drop the message silently.
  logger.info(
    { to: message.to, subject: message.subject, text: message.text },
    "mail outbox (SMTP not configured)"
  );
  return { queued: true, mode: "outbox" };
}
