-- NoSpam — schéma Supabase (Postgres)
-- À exécuter une fois dans le SQL Editor du projet Supabase créé via Vercel
-- (projet Vercel > Storage > Create Database > Supabase > "Open in Supabase").

-- 1 ligne = 1 signalement d'un appareil pour un numéro.
-- La contrainte unique (number, reporter_key) déduplique par appareil :
-- re-signaler le même numéro met à jour la catégorie et rafraîchit la date.
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  number bigint not null check (number > 0),
  category text not null default 'other'
    check (category in ('telemarketing', 'scam', 'robocall', 'survey', 'other')),
  reporter_key text not null,
  created_at timestamptz not null default now(),
  constraint reports_number_reporter_unique unique (number, reporter_key)
);

create index if not exists reports_created_at_idx on public.reports (created_at desc);

-- L'API passe par la clé service_role (qui ignore RLS). RLS activé sans
-- policy : la table reste inaccessible avec la clé anon publique.
alter table public.reports enable row level security;

-- Agrégat par numéro : catégorie la plus signalée (mode), nombre de
-- signalements, date du dernier signalement.
-- p_min_reports : seuil minimal pour entrer dans le top (anti-abus).
-- p_max_age_days : expiration des vieux signalements.
create or replace function public.top_numbers(
  p_limit int default 1000,
  p_min_reports int default 1,
  p_max_age_days int default 365
)
returns table (number bigint, category text, report_count bigint, last_reported_at timestamptz)
language sql
stable
as $$
  select
    r.number,
    mode() within group (order by r.category) as category,
    count(*) as report_count,
    max(r.created_at) as last_reported_at
  from public.reports r
  where r.created_at > now() - make_interval(days => p_max_age_days)
  group by r.number
  having count(*) >= p_min_reports
  order by count(*) desc, max(r.created_at) desc
  limit p_limit;
$$;

-- Fiche d'un numéro (même fenêtre d'expiration, sans seuil).
create or replace function public.number_info(
  p_number bigint,
  p_max_age_days int default 365
)
returns table (number bigint, category text, report_count bigint, last_reported_at timestamptz)
language sql
stable
as $$
  select
    r.number,
    mode() within group (order by r.category) as category,
    count(*) as report_count,
    max(r.created_at) as last_reported_at
  from public.reports r
  where r.number = p_number
    and r.created_at > now() - make_interval(days => p_max_age_days)
  group by r.number;
$$;

-- Sync différentielle : numéros éligibles au top dont le dernier signalement
-- est postérieur à p_since.
create or replace function public.numbers_updated_since(
  p_since timestamptz,
  p_min_reports int default 1,
  p_max_age_days int default 365
)
returns table (number bigint, category text, report_count bigint, last_reported_at timestamptz)
language sql
stable
as $$
  select
    r.number,
    mode() within group (order by r.category) as category,
    count(*) as report_count,
    max(r.created_at) as last_reported_at
  from public.reports r
  where r.created_at > now() - make_interval(days => p_max_age_days)
  group by r.number
  having count(*) >= p_min_reports and max(r.created_at) > p_since
  order by count(*) desc, max(r.created_at) desc;
$$;

-- Ces fonctions ne doivent être appelables que par l'API (service_role).
revoke execute on function public.top_numbers(int, int, int) from anon, authenticated;
revoke execute on function public.number_info(bigint, int) from anon, authenticated;
revoke execute on function public.numbers_updated_since(timestamptz, int, int) from anon, authenticated;
