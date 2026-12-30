-- Blog composer + team access tables (2026-12-30).
-- The live implementation stores equivalent JSON objects in the
-- private R2 bucket because this project had no DDL path when the
-- feature shipped. Apply this in the Supabase SQL editor only if
-- moving state to Postgres later. Service-role writes only.

create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  category text not null default 'Guides',
  body_md text not null default '',
  blocks jsonb not null default '[]'::jsonb,
  faq jsonb not null default '[]'::jsonb,
  hero_url text not null default '',
  hero_alt text not null default '',
  keywords text[] not null default '{}',
  status text not null default 'draft'
    check (status in ('draft', 'scheduled', 'live', 'trash')),
  publish_at timestamptz,
  read_mins int not null default 1,
  source text not null default 'composer'
    check (source in ('composer', 'migrated', 'auto')),
  created_by text not null default '',
  updated_by text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  path_slug text not null unique,
  permissions jsonb not null default '[]'::jsonb,
  status text not null default 'active'
    check (status in ('active', 'revoked')),
  supabase_user_id uuid,
  created_by text not null default '',
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_invites (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  path_slug text not null,
  permissions jsonb not null default '[]'::jsonb,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'cancelled', 'expired')),
  created_by text not null default '',
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_sessions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.admin_members(id) on delete cascade,
  token_hash text not null unique,
  ip text,
  user_agent text,
  expires_at timestamptz not null,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_email text not null,
  action text not null,
  target text not null default '',
  detail text not null default '',
  ip text,
  created_at timestamptz not null default now()
);

alter table public.blog_posts enable row level security;
alter table public.admin_members enable row level security;
alter table public.admin_invites enable row level security;
alter table public.admin_sessions enable row level security;
alter table public.admin_audit_log enable row level security;

drop policy if exists blog_posts_public_live_read on public.blog_posts;
create policy blog_posts_public_live_read on public.blog_posts
  for select to anon, authenticated
  using (status = 'live' or (status = 'scheduled' and publish_at <= now()));
-- No client policies for team tables: service role only.
