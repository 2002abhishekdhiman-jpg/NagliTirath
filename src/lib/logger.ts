import "server-only";
import pino from "pino";

/**
 * Structured server-side logging.
 * Secrets/cookies/authorization headers are redacted defensively.
 */
export const logger = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "production" ? "info" : "debug"),
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "res.headers['set-cookie']",
      "password",
      "passwordHash",
      "token",
      "*.password",
      "*.token",
      "DATABASE_URL",
      "AUTH_SECRET",
    ],
    censor: "[redacted]",
  },
  base: { app: "nangli-tirath" },
  timestamp: pino.stdTimeFunctions.isoTime,
});

export type Logger = typeof logger;
