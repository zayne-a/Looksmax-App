-- Durable scan jobs (2026-12-25): disconnect survival + idempotency.
-- Stores NO photo content: request id, photo identity hash, status,
-- result JSON (criteria/scores), error code, model, attempts.
create table if not exists public.scan_jobs (
  user_id uuid not null references public.profiles(id) on delete cascade,
  scan_request_id text not null,
  photo_hash text,
  status text not null default 'running' check (status in ('running','completed','failed')),
  result jsonb,
  error_code text,
  model text,
  attempts int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, scan_request_id)
);
create index if not exists scan_jobs_photo_idx
  on public.scan_jobs (user_id, photo_hash, created_at desc);
alter table public.scan_jobs enable row level security;
-- No client policies: only the service role (score route) touches
-- this table. Users poll through the authenticated route.
