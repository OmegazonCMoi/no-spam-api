import { Request, Response } from "express";
import { supabase } from "../database/supabase";
import { NumberRow } from "../types/number";
import { config } from "../utils/config";
import { formatNumberRow, isoSeconds } from "../utils/format";
import { e164 } from "../utils/phone";

const DEFAULT_LIMIT = 1000;
const MAX_LIMIT = 5000;

// GET /v1/numbers/top?limit=1000
// Numéros les plus signalés, triés par nombre de signalements décroissant.
// Contrat API.md : tableau JSON à la racine.
export const getTopNumbers = async (req: Request, res: Response) => {
  const parsed = parseInt(String(req.query.limit ?? DEFAULT_LIMIT), 10);
  const limit = Number.isFinite(parsed)
    ? Math.min(Math.max(parsed, 1), MAX_LIMIT)
    : DEFAULT_LIMIT;

  try {
    const { data, error } = await supabase.rpc("top_numbers", {
      p_limit: limit,
      p_min_reports: config.minReportCount,
      p_max_age_days: config.maxReportAgeDays,
    });

    if (error) throw error;

    res.json(((data ?? []) as NumberRow[]).map(formatNumberRow));
  } catch (err) {
    console.error("Erreur lors de la récupération du top:", err);
    res.status(500).json({ message: "Erreur serveur lors de la récupération du top" });
  }
};

// GET /v1/numbers/updates?since=<ISO8601>
// Sync différentielle : entrées du top créées ou mises à jour depuis `since`.
// `removed` demanderait un historique des sorties du top : toujours vide en v1.
export const getNumberUpdates = async (req: Request, res: Response) => {
  const since = new Date(String(req.query.since ?? ""));
  if (!req.query.since || Number.isNaN(since.getTime())) {
    return res.status(400).json({ message: "Paramètre `since` requis (date ISO 8601)" });
  }

  try {
    const { data, error } = await supabase.rpc("numbers_updated_since", {
      p_since: since.toISOString(),
      p_min_reports: config.minReportCount,
      p_max_age_days: config.maxReportAgeDays,
    });

    if (error) throw error;

    res.json({
      added: ((data ?? []) as NumberRow[]).map(formatNumberRow),
      removed: [],
      server_time: isoSeconds(new Date()),
    });
  } catch (err) {
    console.error("Erreur lors de la sync différentielle:", err);
    res.status(500).json({ message: "Erreur serveur lors de la sync différentielle" });
  }
};

// GET /v1/numbers/:number
// Fiche d'un numéro ("+33612345678" ou "33612345678"), 404 si inconnu.
export const getNumberDetails = async (req: Request, res: Response) => {
  const normalized = e164(String(req.params.number ?? ""));
  if (!normalized) {
    return res.status(400).json({ message: "Numéro invalide (format E.164 attendu)" });
  }

  try {
    const { data, error } = await supabase.rpc("number_info", {
      p_number: Number(normalized),
      p_max_age_days: config.maxReportAgeDays,
    });

    if (error) throw error;

    const rows = (data ?? []) as NumberRow[];
    if (rows.length === 0) {
      return res.status(404).json({ message: "Numéro inconnu" });
    }

    res.json(formatNumberRow(rows[0]));
  } catch (err) {
    console.error("Erreur lors de la récupération du numéro:", err);
    res.status(500).json({ message: "Erreur serveur lors de la récupération du numéro" });
  }
};
