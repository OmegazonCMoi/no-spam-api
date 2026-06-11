import dotenv from "dotenv";

dotenv.config();

const intFromEnv = (name: string, fallback: number): number => {
  const value = parseInt(process.env[name] || "", 10);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

// Anti-abus (cf. "Pistes pour la suite" d'API.md) : seuil minimal de
// signalements avant d'entrer dans le top, expiration des vieux signalements.
export const config = {
  minReportCount: intFromEnv("MIN_REPORT_COUNT", 1),
  maxReportAgeDays: intFromEnv("MAX_REPORT_AGE_DAYS", 365),
  reporterHashSecret: process.env.REPORTER_HASH_SECRET || "",
};
