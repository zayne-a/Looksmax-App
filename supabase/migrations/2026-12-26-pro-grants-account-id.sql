-- Pro grants by Account ID (2026-12-26, Zayne's rule): admin can
-- grant Pro to a full Account ID (the profiles UUID) the same way
-- as to an email, so guest accounts with no email can be granted
-- and listed/revoked in the panel. The Account ID only locates an
-- account, it never proves ownership.
--
-- What changes:
--   * public.pro_grants gains user_id (FK to profiles, cascade
--     delete) with a unique constraint, and email becomes nullable
--     under its own unique constraint (multiple NULLs allowed), so
--     a grant row is keyed by email, by user_id, or by both. A
--     check constraint keeps at least one of the two present.
--   * The old email primary key is replaced by a surrogate id
--     primary key so email can be NULL for guest grants. Existing
--     rows keep their email/granted_by/created_at untouched, and
--     upserts on conflict (email) keep working against the new
--     unique constraint.
--   * apply_profile_entitlements() also matches a grant by
--     user_id, and is null-email safe (guest profile inserts have
--     email NULL: lower(NULL) comparisons simply do not match).
--
-- The app route /api/admin/pro already tolerates this migration
-- not being applied yet (premium flips immediately; only guest
-- grants have no durable row until then), so applying this file
-- later needs no code change.
--
-- Apply in the Supabase SQL editor (project "ascend").
-- Idempotent: safe to re-run.

-- ------------------------------------------------------------------
-- Grant list: add user_id, surrogate key, nullable email.
-- ------------------------------------------------------------------

alter table public.pro_grants
  add column if not exists user_id uuid
    references public.profiles(id) on delete cascade;

alter table public.pro_grants
  add column if not exists id uuid not null default gen_random_uuid();

do $$
begin
  if exists (
    select 1 from pg_constraint
    where conname = 'pro_grants_pkey'
      and conrelid = 'public.pro_grants'::regclass
  ) and not exists (
    select 1 from pg_constraint
    where conname = 'pro_grants_id_pkey'
      and conrelid = 'public.pro_grants'::regclass
  ) then
    -- Only swap the key while the old email primary key is still
    -- the one in place; after the swap this block is a no-op.
    if exists (
      select 1
      from pg_constraint c
      join pg_attribute a
        on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
      where c.conname = 'pro_grants_pkey'
        and c.conrelid = 'public.pro_grants'::regclass
        and a.attname = 'email'
    ) then
      alter table public.pro_grants drop constraint pro_grants_pkey;
      alter table public.pro_grants
        add constraint pro_grants_id_pkey primary key (id);
    end if;
  end if;
end
$$;

alter table public.pro_grants alter column email drop not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'pro_grants_email_unique'
      and conrelid = 'public.pro_grants'::regclass
  ) then
    alter table public.pro_grants
      add constraint pro_grants_email_unique unique (email);
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'pro_grants_user_id_unique'
      and conrelid = 'public.pro_grants'::regclass
  ) then
    alter table public.pro_grants
      add constraint pro_grants_user_id_unique unique (user_id);
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'pro_grants_email_or_user_id'
      and conrelid = 'public.pro_grants'::regclass
  ) then
    alter table public.pro_grants
      add constraint pro_grants_email_or_user_id
      check (email is not null or user_id is not null);
  end if;
end
$$;

-- Backfill user_id on existing email grants where the account
-- already exists, so the panel can revoke them by Account ID too.
update public.pro_grants g
set user_id = p.id
from public.profiles p
where g.user_id is null
  and g.email is not null
  and lower(p.email) = lower(g.email);

-- RLS stays on with NO policies: service role only, as before.
alter table public.pro_grants enable row level security;

-- ------------------------------------------------------------------
-- Entitlement trigger: email match OR user_id match, null-safe.
-- ------------------------------------------------------------------

create or replace function public.apply_profile_entitlements()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is not null
     and lower(new.email) in ('cerxemm@gmail.com', 'zayneasad7@gmail.com') then
    new.is_admin := true;
    new.is_premium := true;
  elsif exists (
    select 1 from public.pro_grants g
    where (g.user_id is not null and g.user_id = new.id)
       or (g.email is not null and new.email is not null
           and lower(g.email) = lower(new.email))
  ) then
    new.is_premium := true;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_apply_entitlements on public.profiles;
create trigger profiles_apply_entitlements
  before insert on public.profiles
  for each row execute function public.apply_profile_entitlements();
