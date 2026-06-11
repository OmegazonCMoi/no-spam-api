// Catégories de signalement, partagées avec l'app (ReportCategory côté Swift).
export const REPORT_CATEGORIES = [
  "telemarketing",
  "scam",
  "robocall",
  "survey",
  "other",
] as const;

export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

// Toute valeur inconnue est traitée comme "other", comme côté app.
export const normalizeCategory = (raw: unknown): ReportCategory => {
  return REPORT_CATEGORIES.includes(raw as ReportCategory)
    ? (raw as ReportCategory)
    : "other";
};

// Ligne agrégée renvoyée par les fonctions SQL (top_numbers, number_info…).
export interface NumberRow {
  number: number;
  category: string;
  report_count: number;
  last_reported_at: string;
}

// Format exposé par l'API, conforme au contrat API.md de l'app :
// numéro E.164 en chaîne ("+33612345678"), date ISO 8601 UTC sans fractions.
export interface NumberResponse {
  number: string;
  category: ReportCategory;
  report_count: number;
  last_reported_at: string;
}

export interface CreateReportRequest {
  number?: unknown;
  category?: unknown;
}
