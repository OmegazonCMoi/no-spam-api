import { Request, Response } from "express";
import { createHash } from "crypto";
import { supabase } from "../database/supabase";
import { CreateReportRequest, NumberRow, normalizeCategory } from "../types/number";
import { config } from "../utils/config";
import { isoSeconds } from "../utils/format";
import { e164 } from "../utils/phone";

// Clé anonyme de déduplication : un appareil (header x-device-id, sinon IP)
// ne compte qu'une fois par numéro. Hash salé : aucune IP stockée en clair.
const reporterKey = (req: Request): string => {
  const source = req.header("x-device-id")?.trim() || req.ip || "unknown";
  return createHash("sha256")
    .update(`${config.reporterHashSecret}:${source}`)
    .digest("hex");
};

// POST /v1/reports — signalement d'un numéro (contrat API.md).
// Réponse 201, corps libre (ignoré par l'app).
export const createReport = async (req: Request, res: Response) => {
  const { number, category }: CreateReportRequest = req.body ?? {};

  if (typeof number !== "string" || number.trim() === "") {
    return res.status(400).json({ message: "Le numéro est requis" });
  }

  const normalized = e164(number);
  if (!normalized) {
    return res.status(400).json({
      message: "Numéro invalide (format E.164 attendu, ex. +33612345678)",
    });
  }

  // Catégorie inconnue traitée comme "other" plutôt que rejetée : un refus
  // laisserait le signalement en file de retry côté app indéfiniment.
  const normalizedCategory = normalizeCategory(category);

  try {
    const { error } = await supabase.from("reports").upsert(
      {
        number: Number(normalized),
        category: normalizedCategory,
        reporter_key: reporterKey(req),
        // Re-signaler rafraîchit la date : l'expiration des vieux
        // signalements est une fenêtre glissante.
        created_at: new Date().toISOString(),
      },
      { onConflict: "number,reporter_key" }
    );

    if (error) throw error;

    const { data } = await supabase.rpc("number_info", {
      p_number: Number(normalized),
      p_max_age_days: config.maxReportAgeDays,
    });
    const info = ((data ?? []) as NumberRow[])[0];

    res.status(201).json({
      message: "Signalement enregistré",
      number: `+${normalized}`,
      category: normalizedCategory,
      report_count: info ? Number(info.report_count) : 1,
      server_time: isoSeconds(new Date()),
    });
  } catch (err) {
    console.error("Erreur lors de l'enregistrement du signalement:", err);
    res.status(500).json({ message: "Erreur serveur lors de l'enregistrement du signalement" });
  }
};
