# NoSpam API

API communautaire de l'app iOS **no-spam** : l'intermédiaire entre l'app et
Supabase. Implémente le contrat décrit dans `API.md` à la racine du repo de
l'app (consommé par `RemoteNoSpamAPI`).

Express 5 + TypeScript, hébergée sur **Vercel**, base **Supabase intégrée à
Vercel** (onglet Storage du projet, pas un projet Supabase externe).

## Endpoints

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/v1/numbers/top?limit=1000` | Numéros les plus signalés (tableau JSON à la racine), tri par signalements décroissants. C'est la liste que l'app bloque. |
| `POST` | `/v1/reports` | Signalement `{ "number": "+33612345678", "category": "scam" }` → `201`. |
| `GET` | `/v1/numbers/updates?since=<ISO8601>` | Sync différentielle `{ added, removed, server_time }` (`removed` toujours vide en v1). |
| `GET` | `/v1/numbers/:number` | Fiche d'un numéro, `404` si inconnu. |
| `GET` | `/` | Statut du serveur. |

Conventions du contrat : JSON `snake_case`, numéros E.164 en chaîne
(`"+33612345678"`), dates ISO 8601 UTC **sans fractions de seconde**
(`2026-06-09T14:32:00Z`) — le décodeur Swift de l'app (`.iso8601`) rejette les
millisecondes. Catégories : `telemarketing | scam | robocall | survey | other`
(valeur inconnue acceptée et traitée comme `other`).

```bash
curl "https://<projet>.vercel.app/v1/numbers/top?limit=10"
curl -X POST "https://<projet>.vercel.app/v1/reports" \
  -H "Content-Type: application/json" \
  -d '{"number": "+33162424243", "category": "telemarketing"}'
```

## Mise en place

### 1. Base Supabase via Vercel

1. Déployer ce dossier sur Vercel (`vercel` ou repo Git importé).
2. Dans le projet Vercel : **Storage → Create Database → Supabase**, choisir la
   région, connecter au projet. Vercel injecte automatiquement `SUPABASE_URL`,
   `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, etc. dans les
   environnements du projet.
3. Ouvrir la base (**Open in Supabase**) → **SQL Editor** → coller et exécuter
   `database/schema.sql` (table `reports`, fonctions d'agrégation, RLS).
4. Redéployer une fois pour que les variables soient prises en compte.

### 2. Variables d'environnement

| Variable | Obligatoire | Description |
|---|---|---|
| `SUPABASE_URL` | ✅ (injectée par Vercel) | URL du projet Supabase. |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ (injectée par Vercel) | Clé serveur — jamais exposée au client ; la table est fermée au public (RLS sans policy). |
| `REPORTER_HASH_SECRET` | Recommandée | Sel du hash anonyme des rapporteurs (aucune IP stockée en clair). |
| `MIN_REPORT_COUNT` | Non (défaut `1`) | Seuil minimal de signalements pour entrer dans le top. |
| `MAX_REPORT_AGE_DAYS` | Non (défaut `365`) | Expiration des vieux signalements (fenêtre glissante). |
| `PORT` | Non (défaut `4000`) | Port en local. |

### 3. Développement local

```bash
npm install
cp .env.example .env        # ou : vercel link && vercel env pull .env
npm run dev                 # http://localhost:4000
```

### 4. Brancher l'app

Dans l'app : **Réglages → API communautaire** → renseigner
`https://<projet>.vercel.app`. L'app quitte alors le mode démo et synchronise
le top communautaire réel.

## Anti-abus

- **Déduplication par appareil** : un signalement est attribué à une clé
  anonyme (header `x-device-id` si l'app l'envoie un jour, sinon IP), hashée
  avec `REPORTER_HASH_SECRET`. Re-signaler le même numéro met à jour la
  catégorie et rafraîchit la date au lieu de gonfler le compteur.
- **Seuil d'entrée dans le top** (`MIN_REPORT_COUNT`) et **expiration des
  vieux signalements** (`MAX_REPORT_AGE_DAYS`), appliqués dans les fonctions
  SQL.
- **Rate limit** : 300 req / 15 min globalement, 30 signalements / 15 min par
  IP. Limite en mémoire : sur Vercel (serverless) elle est par instance, donc
  indicative — suffisant en v1.

## Structure

```
index.ts                  Point d'entrée Express (middlewares, routes, erreurs)
routes/                   numbers.ts, reports.ts
controllers/              numbersController.ts, reportsController.ts
database/supabase.ts      Client Supabase (service_role)
database/schema.sql       Schéma à exécuter dans le SQL Editor Supabase
middlewares/security.ts   Rate limit + en-têtes de sécurité
types/number.ts           Catégories et DTOs du contrat
utils/                    phone.ts (E.164), format.ts (dates/DTO), config.ts
```
