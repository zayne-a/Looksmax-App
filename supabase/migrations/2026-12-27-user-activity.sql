-- Privacy-safe first-party activity summary (2026-12-27).
-- One row per user: app-open count, first/last seen, coarse device
-- facts the app sends, and coarse IP-derived city/region/country
-- from edge headers. No precise location, no IP address stored.
-- Service-role only: RLS on, no client policies.
create table if not exists public.user_activity (
  user_id uuid primary key references auth.users (id) on delete cascade,
  app_opens bigint not null default 0,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  platform text,
  device_model text,
  os_name text,
  os_version text,
  app_version text,
  language text,
  timezone text,
  country text,
  region text,
  city text,
  updated_at timestamptz not null default now()
);
alter table public.user_activity enable row level security;
