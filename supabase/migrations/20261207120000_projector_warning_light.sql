alter table public.guardian_controls
  add column if not exists warning_light_enabled boolean not null default true;

alter table public.guardian_controls
  add column if not exists warning_light_triggered_at timestamptz;
