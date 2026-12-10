create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.guardian_access_codes (
  id uuid primary key default gen_random_uuid(),
  guardian_user_id uuid not null references auth.users(id),
  code_hash text not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'REVOKED')),
  created_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null
);

create index if not exists guardian_access_codes_user_status_idx
  on public.guardian_access_codes (guardian_user_id, status, expires_at);

alter table public.guardian_access_codes enable row level security;
revoke all on table public.guardian_access_codes from public, anon, authenticated;
grant all on table public.guardian_access_codes to service_role;
