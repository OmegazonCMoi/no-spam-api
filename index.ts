import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import numberRoutes from "./routes/numbers";
import reportRoutes from "./routes/reports";
import { createRateLimit, securityHeaders } from "./middlewares/security";

dotenv.config();

if (!process.env.SUPABASE_URL && !process.env.NEXT_PUBLIC_SUPABASE_URL) {
  console.warn("⚠️ SUPABASE_URL is not set - some features may not work");
}

if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.warn("⚠️ SUPABASE_SERVICE_ROLE_KEY is not set - some features may not work");
}

const app = express();

// Derrière le proxy Vercel : nécessaire pour que req.ip soit l'IP réelle du
// client (rate limit + déduplication des signalements).
app.set("trust proxy", 1);

app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "100kb" }));
app.use(securityHeaders);

app.use(createRateLimit(
  15 * 60 * 1000,
  300,
  "Trop de requêtes, réessayez plus tard"
));

app.get("/", (req, res) => {
  res.json({
    message: "API NoSpam - Serveur actif",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    endpoints: {
      top: "GET /v1/numbers/top?limit=1000",
      updates: "GET /v1/numbers/updates?since=<ISO8601>",
      details: "GET /v1/numbers/:number",
      report: "POST /v1/reports",
    },
  });
});

app.use("/v1/numbers", numberRoutes);
app.use("/v1/reports", reportRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "Route non trouvée" });
});

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error("Erreur globale:", err);

  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Corps JSON invalide" });
  }

  res.status(500).json({ message: "Erreur interne du serveur" });
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`🚀 Serveur démarré sur http://localhost:${port}`);
});

export default app;
