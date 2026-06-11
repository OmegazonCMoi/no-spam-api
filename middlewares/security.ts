import { Request, Response, NextFunction } from "express";
import rateLimit from "express-rate-limit";

export const createRateLimit = (
  windowMs: number,
  max: number,
  message: string
) => {
  return rateLimit({
    windowMs,
    max,
    message: { message },
    standardHeaders: true,
    legacyHeaders: false,
  });
};

// Un appareil légitime envoie un signalement à la fois, plus sa file
// d'attente hors-ligne à la synchronisation : 30 / 15 min reste large.
export const reportRateLimit = createRateLimit(
  15 * 60 * 1000,
  30,
  "Trop de signalements, réessayez dans 15 minutes"
);

export const securityHeaders = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

  next();
};
