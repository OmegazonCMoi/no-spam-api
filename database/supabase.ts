import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

// Variables injectées automatiquement par l'intégration Supabase de Vercel
// (projet Vercel > Storage > Create Database > Supabase).
const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceRoleKey) {
  console.warn(
    "⚠️ SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY non définies - les requêtes base de données échoueront"
  );
}

// Clé service_role : accès complet côté serveur uniquement ; la table reste
// fermée au public (RLS activé sans policy, cf. database/schema.sql).
export const supabase = createClient(
  url || "https://placeholder.supabase.co",
  serviceRoleKey || "placeholder-key",
  {
    auth: { persistSession: false, autoRefreshToken: false },
  }
);
