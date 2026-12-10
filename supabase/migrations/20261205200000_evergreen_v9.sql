-- PROJECT EVERGREEN V9 - additive website controls and public board.
-- Existing application tables are retained; this migration adds new tables
-- and hardens the earlier profile/staff policies.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_zh text not null,
  body_en text not null,
  body_zh text not null,
  scheduled_at timestamptz not null,
  published_at timestamptz,
  paused boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.evidence (
  code text primary key,
  title_en text not null default '',
  title_zh text not null default '',
  content_en text not null default '',
  content_zh text not null default '',
  facts_en text[] not null default '{}',
  facts_zh text[] not null default '{}',
  released_at timestamptz,
  private_portal_only boolean not null default false,
  immutable boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.events enable row level security;
alter table public.profiles enable row level security;
alter table public.evidence enable row level security;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'guardian', false);
$$;

drop policy if exists "profiles_update_own_identity" on public.profiles;
drop policy if exists "published_events_select" on public.events;
drop policy if exists "staff_manage_events" on public.events;

create policy "staff_manage_events" on public.events
  for all to authenticated using (public.is_staff())
  with check (public.is_staff());

alter table public.events
  add column if not exists event_code text
    check (event_code is null or event_code ~ '^E(0[1-9]|1[0-8])$');
alter table public.events
  add column if not exists release_minute smallint
    check (release_minute is null or release_minute between 0 and 90);

update public.events
set release_minute = case event_code
  when 'E01' then 0
  when 'E02' then 5
  when 'E03' then 10
  when 'E04' then 15
  when 'E05' then 20
  when 'E06' then 25
  when 'E07' then 30
  when 'E08' then 35
  when 'E09' then 40
  when 'E10' then 45
  when 'E11' then 50
  when 'E12' then 55
  when 'E13' then 60
  when 'E14' then 65
  when 'E15' then 70
  when 'E16' then 80
  when 'E17' then 85
  when 'E18' then 90
  else release_minute
end
where event_code is not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'events_release_minute_matches_canonical_schedule'
      and conrelid = 'public.events'::regclass
  ) then
    alter table public.events
      add constraint events_release_minute_matches_canonical_schedule
      check (
        event_code is null
        or release_minute = case event_code
          when 'E01' then 0
          when 'E02' then 5
          when 'E03' then 10
          when 'E04' then 15
          when 'E05' then 20
          when 'E06' then 25
          when 'E07' then 30
          when 'E08' then 35
          when 'E09' then 40
          when 'E10' then 45
          when 'E11' then 50
          when 'E12' then 55
          when 'E13' then 60
          when 'E14' then 65
          when 'E15' then 70
          when 'E16' then 80
          when 'E17' then 85
          when 'E18' then 90
          else release_minute
        end
      );
  end if;
end;
$$;

create unique index if not exists events_event_code_unique
  on public.events(event_code) where event_code is not null;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles',
    'evidence',
    'evidence_favourites',
    'evidence_notes',
    'case_links',
    'case_link_comments',
    'findings',
    'department_messages',
    'votes',
    'preservation_approvals',
    'final_report_sections',
    'final_report_versions',
    'audit_log'
  ]
  loop
    if to_regclass(format('public.%I', table_name)) is not null then
      execute format(
        'revoke all on table public.%I from anon, authenticated',
        table_name
      );
    end if;
  end loop;
end;
$$;

create table if not exists public.game_board (
  id boolean primary key default true check (id),
  city_stability text check (city_stability is null or char_length(city_stability) <= 40),
  infection_index text check (infection_index is null or char_length(infection_index) <= 40),
  power_grid text check (power_grid is null or char_length(power_grid) <= 40),
  network_integrity text check (network_integrity is null or char_length(network_integrity) <= 40),
  public_trust text check (public_trust is null or char_length(public_trust) <= 40),
  radiation_index text check (radiation_index is null or char_length(radiation_index) <= 40),
  operation_status_en text not null default 'NOT STARTED',
  operation_status_zh text not null default '尚未開始',
  current_event_code text
    check (current_event_code is null or current_event_code ~ '^E(0[1-9]|1[0-8])$'),
  game_state text not null default 'READY'
    check (game_state in ('READY', 'ACTIVE', 'PAUSED', 'STOPPED', 'COMPLETED')),
  game_started_at timestamptz,
  timer_started_at timestamptz,
  elapsed_seconds integer not null default 0 check (elapsed_seconds >= 0),
  ending_title_en text,
  ending_title_zh text,
  ending_body_en text,
  ending_body_zh text,
  updated_at timestamptz not null default now()
);

alter table public.game_board
  add column if not exists game_state text not null default 'READY'
    check (game_state in ('READY', 'ACTIVE', 'PAUSED', 'STOPPED', 'COMPLETED'));
alter table public.game_board
  add column if not exists game_started_at timestamptz;

update public.game_board
set game_state = case
      when game_state in ('STOPPED', 'COMPLETED') then game_state
      when timer_started_at is not null then 'ACTIVE'
      when elapsed_seconds > 0 then 'PAUSED'
      else 'READY'
    end,
    game_started_at = coalesce(
      game_started_at,
      timer_started_at,
      case when elapsed_seconds > 0
        then now() - elapsed_seconds * interval '1 second'
        else null
      end
    ),
    operation_status_en = case
      when game_state = 'STOPPED' then 'OPERATION STOPPED — SAFE STOP'
      when game_state = 'COMPLETED' then 'COMPLETED'
      when timer_started_at is not null then 'OPERATION ACTIVE'
      when elapsed_seconds > 0 then 'OPERATION PAUSED'
      else 'NOT STARTED'
    end,
    operation_status_zh = case
      when game_state = 'STOPPED' then '行動已停止 — 安全停止'
      when game_state = 'COMPLETED' then '已完成'
      when timer_started_at is not null then '行動進行中'
      when elapsed_seconds > 0 then '行動已暫停'
      else '尚未開始'
    end
where id = true;

alter table public.game_board
  alter column operation_status_en set default 'NOT STARTED';
alter table public.game_board
  alter column operation_status_zh set default '尚未開始';

insert into public.game_board (id)
values (true)
on conflict (id) do nothing;

create table if not exists public.guardian_controls (
  id boolean primary key default true check (id),
  final_code_override smallint not null default 0 check (final_code_override between -1 and 1),
  shared_clues_enabled boolean not null default false,
  preservation_complete boolean not null default false,
  preservation_completed_at_seconds integer
    check (preservation_completed_at_seconds is null or preservation_completed_at_seconds >= 0),
  round_one_a smallint check (round_one_a between 0 and 20),
  round_one_b smallint check (round_one_b between 0 and 20),
  round_one_c smallint check (round_one_c between 0 and 20),
  runoff_complete boolean not null default false,
  round_two_a smallint check (round_two_a between 0 and 20),
  round_two_b smallint check (round_two_b between 0 and 20),
  round_two_c smallint check (round_two_c between 0 and 20),
  x2_summary_en text,
  x2_summary_zh text,
  x2_summary_published_at timestamptz,
  check (coalesce(round_one_a, 0) + coalesce(round_one_b, 0) + coalesce(round_one_c, 0) <= 20),
  check (coalesce(round_two_a, 0) + coalesce(round_two_b, 0) + coalesce(round_two_c, 0) <= 20),
  updated_at timestamptz not null default now()
);

alter table public.guardian_controls
  add column if not exists x2_summary_en text;
alter table public.guardian_controls
  add column if not exists x2_summary_zh text;
alter table public.guardian_controls
  add column if not exists x2_summary_published_at timestamptz;

insert into public.guardian_controls (id)
values (true)
on conflict (id) do nothing;

create table if not exists public.shared_clue_submissions (
  id uuid primary key default gen_random_uuid(),
  clue_code text not null
    check (clue_code ~ '^C(0[1-9]|[1-3][0-9]|4[0-7])$' and clue_code <> 'C31'),
  note text not null check (char_length(note) between 1 and 250),
  status text not null default 'PENDING'
    check (status in ('PENDING', 'APPROVED', 'REJECTED')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table if not exists public.released_public_clue_ids (
  clue_code text primary key
    check (clue_code ~ '^C(0[1-9]|[1-3][0-9]|4[0-7])$' and clue_code <> 'C31'),
  released_at timestamptz not null default now(),
  released_by uuid not null references auth.users(id)
);

create table if not exists public.final_code_attempts (
  id uuid primary key default gen_random_uuid(),
  succeeded boolean not null,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_action_history (
  id uuid primary key default gen_random_uuid(),
  guardian_user_id uuid not null references auth.users(id),
  action text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.final_code_rate_limits (
  ip_hash text primary key,
  window_started_at timestamptz not null,
  attempt_count integer not null check (attempt_count > 0)
);

create or replace function public.shared_clues_are_enabled()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select shared_clues_enabled from public.guardian_controls where id = true),
    false
  );
$$;

create or replace function public.current_game_elapsed_seconds()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((
    select least(
      5400,
      elapsed_seconds + case
        when game_state = 'ACTIVE' and timer_started_at is not null
          then greatest(0, floor(extract(epoch from (now() - timer_started_at)))::integer)
        else 0
      end
    )
    from public.game_board
    where id = true
  ), 0);
$$;

create or replace function public.guardian_control_game(p_action text)
returns table(game_state text, elapsed_seconds integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  current_board public.game_board%rowtype;
  next_elapsed integer;
  operation_timestamp timestamptz := now();
begin
  select * into current_board
  from public.game_board
  where id = true
  for update;

  if not found then
    raise exception 'Game board is not initialized.';
  end if;

  if p_action = 'start' then
    if current_board.game_state <> 'READY' then
      raise exception 'Game can only start from READY.';
    end if;
    if (
      select count(*)
      from public.events
      where event_code ~ '^E(0[1-9]|1[0-8])$'
        and release_minute is not null
        and length(btrim(title_en)) > 0
        and length(btrim(title_zh)) > 0
        and length(btrim(body_en)) > 0
        and length(btrim(body_zh)) > 0
    ) <> 18 then
      raise exception 'All 18 canonical bilingual event announcements must be prepared before starting.';
    end if;
    update public.game_board
    set game_state = 'ACTIVE',
        game_started_at = operation_timestamp,
        timer_started_at = operation_timestamp,
        elapsed_seconds = 0,
        current_event_code = null,
        operation_status_en = 'OPERATION ACTIVE',
        operation_status_zh = '行動進行中',
        updated_at = operation_timestamp
    where id = true;
    update public.events
    set scheduled_at = operation_timestamp + make_interval(mins => release_minute),
        published_at = null,
        paused = false
    where release_minute is not null;
    return query select 'ACTIVE'::text, 0;
  elsif p_action in ('pause', 'stop') then
    if p_action = 'pause'
      and (current_board.game_state <> 'ACTIVE' or current_board.timer_started_at is null) then
      raise exception 'Game is not active.';
    end if;
    if p_action = 'stop'
      and current_board.game_state not in ('ACTIVE', 'PAUSED') then
      raise exception 'Game cannot be stopped from its current state.';
    end if;
    next_elapsed := least(
      5400,
      current_board.elapsed_seconds
        + case
            when current_board.timer_started_at is not null
              then greatest(0, floor(extract(epoch from (operation_timestamp - current_board.timer_started_at)))::integer)
            else 0
          end
    );
    update public.game_board
    set game_state = case
          when next_elapsed >= 5400 then 'COMPLETED'
          when p_action = 'pause' then 'PAUSED'
          else 'STOPPED'
        end,
        timer_started_at = null,
        elapsed_seconds = next_elapsed,
        operation_status_en = case
          when next_elapsed >= 5400 then 'COMPLETED'
          when p_action = 'pause' then 'OPERATION PAUSED'
          else 'OPERATION STOPPED — SAFE STOP'
        end,
        operation_status_zh = case
          when next_elapsed >= 5400 then '已完成'
          when p_action = 'pause' then '行動已暫停'
          else '行動已停止 — 安全停止'
        end,
        updated_at = operation_timestamp
    where id = true;
    return query select
      case when next_elapsed >= 5400 then 'COMPLETED' else upper(p_action) end,
      next_elapsed;
  elsif p_action = 'resume' then
    if current_board.game_state <> 'PAUSED' then
      raise exception 'Game is not paused.';
    end if;
    update public.game_board
    set game_state = 'ACTIVE',
        timer_started_at = operation_timestamp,
        operation_status_en = 'OPERATION ACTIVE',
        operation_status_zh = '行動進行中',
        updated_at = operation_timestamp
    where id = true;
    return query select 'ACTIVE'::text, current_board.elapsed_seconds;
  elsif p_action = 'reset' then
    update public.game_board
    set game_state = 'READY',
        game_started_at = null,
        timer_started_at = null,
        elapsed_seconds = 0,
        current_event_code = null,
        operation_status_en = 'NOT STARTED',
        operation_status_zh = '尚未開始',
        ending_title_en = null,
        ending_title_zh = null,
        ending_body_en = null,
        ending_body_zh = null,
        updated_at = operation_timestamp
    where id = true;
    update public.events
    set published_at = null, paused = false
    where event_code is not null;
    update public.guardian_controls
    set final_code_override = 0,
        shared_clues_enabled = false,
        preservation_complete = false,
        preservation_completed_at_seconds = null,
        round_one_a = null,
        round_one_b = null,
        round_one_c = null,
        runoff_complete = false,
        round_two_a = null,
        round_two_b = null,
        round_two_c = null,
        x2_summary_en = null,
        x2_summary_zh = null,
        x2_summary_published_at = null,
        updated_at = operation_timestamp
    where id = true;
    return query select 'READY'::text, 0;
  else
    raise exception 'Unknown game control action.';
  end if;
end;
$$;

create or replace function public.complete_game_if_elapsed()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  completed boolean;
begin
  update public.game_board
  set game_state = 'COMPLETED',
      timer_started_at = null,
      elapsed_seconds = 5400,
      operation_status_en = 'COMPLETED',
      operation_status_zh = '已完成',
      updated_at = now()
  where id = true
    and game_state = 'ACTIVE'
    and timer_started_at is not null
    and elapsed_seconds + greatest(
      0,
      floor(extract(epoch from (now() - timer_started_at)))::integer
    ) >= 5400;
  completed := found;
  return completed;
end;
$$;

alter table public.game_board enable row level security;
alter table public.guardian_controls enable row level security;
alter table public.shared_clue_submissions enable row level security;
alter table public.released_public_clue_ids enable row level security;
alter table public.final_code_attempts enable row level security;
alter table public.admin_action_history enable row level security;
alter table public.final_code_rate_limits enable row level security;

drop policy if exists "game_board_public_read" on public.game_board;
drop policy if exists "game_board_guardian_manage" on public.game_board;
create policy "game_board_public_read" on public.game_board
  for select to anon, authenticated using (true);
create policy "game_board_guardian_manage" on public.game_board
  for all to authenticated using (public.is_staff())
  with check (public.is_staff());

drop policy if exists "released_events_select" on public.events;
create policy "released_events_select" on public.events
  for select to anon, authenticated
  using (
    event_code is not null
    and release_minute is not null
    and release_minute * 60 <= public.current_game_elapsed_seconds()
    and exists (
      select 1 from public.game_board
      where id = true
        and game_started_at is not null
        and game_state in ('ACTIVE', 'PAUSED', 'STOPPED', 'COMPLETED')
    )
  );

drop policy if exists "guardian_controls_guardian_only" on public.guardian_controls;
create policy "guardian_controls_guardian_only" on public.guardian_controls
  for all to authenticated using (public.is_staff())
  with check (public.is_staff());

drop policy if exists "approved_clues_public_read" on public.shared_clue_submissions;
drop policy if exists "clues_guardian_manage" on public.shared_clue_submissions;
create policy "approved_clues_public_read" on public.shared_clue_submissions
  for select to anon, authenticated
  using (status = 'APPROVED' and public.shared_clues_are_enabled());
create policy "clues_guardian_manage" on public.shared_clue_submissions
  for all to authenticated using (public.is_staff())
  with check (public.is_staff());

drop policy if exists "released_clue_ids_guardian_only" on public.released_public_clue_ids;
create policy "released_clue_ids_guardian_only" on public.released_public_clue_ids
  for all to authenticated using (public.is_staff())
  with check (public.is_staff());

drop policy if exists "final_attempts_guardian_read" on public.final_code_attempts;
create policy "final_attempts_guardian_read" on public.final_code_attempts
  for select to authenticated using (public.is_staff());

drop policy if exists "admin_history_guardian_read" on public.admin_action_history;
create policy "admin_history_guardian_read" on public.admin_action_history
  for select to authenticated using (public.is_staff());

revoke all on public.final_code_rate_limits from anon, authenticated, public;
grant select on public.game_board to anon, authenticated;
grant select on public.events to anon, authenticated;
grant select on public.shared_clue_submissions to anon, authenticated;
grant select on public.final_code_attempts to authenticated;
grant select on public.admin_action_history to authenticated;
grant select, insert, update, delete on public.game_board to authenticated;
grant select, insert, update, delete on public.guardian_controls to authenticated;
grant select, insert, update, delete on public.events to authenticated;
grant select, insert, update, delete on public.shared_clue_submissions to authenticated;
grant select, insert, update, delete on public.released_public_clue_ids to authenticated;
grant all on public.game_board, public.guardian_controls, public.events,
  public.evidence, public.shared_clue_submissions, public.released_public_clue_ids,
  public.final_code_attempts, public.admin_action_history,
  public.final_code_rate_limits to service_role;

revoke all on function public.current_game_elapsed_seconds() from public;
grant execute on function public.current_game_elapsed_seconds() to anon, authenticated, service_role;
revoke all on function public.guardian_control_game(text) from public, anon, authenticated;
grant execute on function public.guardian_control_game(text) to service_role;
revoke all on function public.complete_game_if_elapsed() from public, anon, authenticated;
grant execute on function public.complete_game_if_elapsed() to service_role;

create or replace function public.consume_final_code_attempt(p_ip_hash text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  current_count integer;
begin
  insert into public.final_code_rate_limits (ip_hash, window_started_at, attempt_count)
  values (p_ip_hash, now(), 1)
  on conflict (ip_hash) do update
    set window_started_at = case
          when public.final_code_rate_limits.window_started_at <= now() - interval '10 minutes'
            then now()
          else public.final_code_rate_limits.window_started_at
        end,
        attempt_count = case
          when public.final_code_rate_limits.window_started_at <= now() - interval '10 minutes'
            then 1
          else public.final_code_rate_limits.attempt_count + 1
        end
  returning attempt_count into current_count;

  return current_count;
end;
$$;

revoke all on function public.consume_final_code_attempt(text) from public, anon, authenticated;
grant execute on function public.consume_final_code_attempt(text) to service_role;
