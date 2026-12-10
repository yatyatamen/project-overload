create table if not exists public.guardian_access_sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  guardian_user_id uuid not null references auth.users(id),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default clock_timestamp()
);

create index if not exists guardian_access_sessions_user_idx
  on public.guardian_access_sessions (guardian_user_id, expires_at);

alter table public.guardian_access_sessions enable row level security;
revoke all on table public.guardian_access_sessions from public, anon, authenticated;
grant all on table public.guardian_access_sessions to service_role;
