create table if not exists public.coach_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  version integer not null default 1,
  status text not null default 'draft',
  record jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.coach_profiles enable row level security;

drop policy if exists "coach_profiles_select_own" on public.coach_profiles;
create policy "coach_profiles_select_own"
  on public.coach_profiles for select
  using (auth.uid() = user_id);

drop policy if exists "coach_profiles_insert_own" on public.coach_profiles;
create policy "coach_profiles_insert_own"
  on public.coach_profiles for insert
  with check (auth.uid() = user_id);

drop policy if exists "coach_profiles_update_own" on public.coach_profiles;
create policy "coach_profiles_update_own"
  on public.coach_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "coach_profiles_delete_own" on public.coach_profiles;
create policy "coach_profiles_delete_own"
  on public.coach_profiles for delete
  using (auth.uid() = user_id);
