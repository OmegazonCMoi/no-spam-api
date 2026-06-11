import { NumberResponse, NumberRow, normalizeCategory } from "../types/number";

// ISO 8601 UTC sans fractions de seconde ("2026-06-09T14:32:00Z") :
// le décodeur de l'app (JSONDecoder .iso8601) rejette les millisecondes,
// ne pas renvoyer les timestamps Postgres tels quels.
export const isoSeconds = (date: Date): string =>
  date.toISOString().slice(0, 19) + "Z";

export const formatNumberRow = (row: NumberRow): NumberResponse => ({
  number: `+${row.number}`,
  category: normalizeCategory(row.category),
  report_count: Number(row.report_count),
  last_reported_at: isoSeconds(new Date(row.last_reported_at)),
});
