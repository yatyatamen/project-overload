alter table public.events
  add column if not exists released_at timestamptz,
  add column if not exists manual_release boolean not null default false,
  add column if not exists release_reason text,
  add column if not exists released_by uuid references auth.users(id);

update public.events
set title_en = case event_code
      when 'E01' then 'Emergency Deployment'
      when 'E02' then 'Christmas Blackout'
      when 'E03' then 'Missing File'
      when 'E04' then 'Unknown Signal'
      when 'E05' then 'Medical Warning'
      when 'E06' then 'First Lie'
      when 'E07' then 'Locked Network'
      when 'E08' then 'Silent Witness'
      when 'E09' then 'Christmas Recording'
      when 'E10' then 'Internal Investigation'
      when 'E11' then 'Grinch Protocol'
      when 'E12' then 'Emergency Lockdown'
      when 'E13' then 'Last Authorization'
      when 'E14' then 'Kevin''s Final Order'
      when 'E15' then 'Operation H-001'
      when 'E16' then 'Final Betrayal'
      when 'E17' then 'Final Decision'
      when 'E18' then 'Post-Game Reveal'
    end,
    release_minute = case event_code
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
    end
where event_code ~ '^E(0[1-9]|1[0-8])$';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'events_canonical_title_matches_event_code'
      and conrelid = 'public.events'::regclass
  ) then
    alter table public.events
      add constraint events_canonical_title_matches_event_code
      check (
        event_code is null
        or title_en = case event_code
          when 'E01' then 'Emergency Deployment'
          when 'E02' then 'Christmas Blackout'
          when 'E03' then 'Missing File'
          when 'E04' then 'Unknown Signal'
          when 'E05' then 'Medical Warning'
          when 'E06' then 'First Lie'
          when 'E07' then 'Locked Network'
          when 'E08' then 'Silent Witness'
          when 'E09' then 'Christmas Recording'
          when 'E10' then 'Internal Investigation'
          when 'E11' then 'Grinch Protocol'
          when 'E12' then 'Emergency Lockdown'
          when 'E13' then 'Last Authorization'
          when 'E14' then 'Kevin''s Final Order'
          when 'E15' then 'Operation H-001'
          when 'E16' then 'Final Betrayal'
          when 'E17' then 'Final Decision'
          when 'E18' then 'Post-Game Reveal'
        end
      );
  end if;
end;
$$;

alter table public.events
  drop constraint if exists events_manual_release_has_reason_and_guardian;
alter table public.events
  add constraint events_manual_release_has_reason_and_guardian
  check (
    (manual_release and release_reason is not null and released_by is not null)
    or (not manual_release and release_reason is null and released_by is null)
  );
alter table public.events
  drop constraint if exists events_release_reason_length;
alter table public.events
  add constraint events_release_reason_length
  check (release_reason is null or char_length(release_reason) between 1 and 300);

create table if not exists public.game_status_history (
  id uuid primary key default gen_random_uuid(),
  status_key text not null check (
    status_key in ('city_stability', 'infection_index', 'power_grid', 'network_integrity')
  ),
  previous_value text,
  new_value text,
  reason text not null check (char_length(reason) between 1 and 300),
  source text not null check (source in ('MANUAL', 'SCHEDULED')),
  changed_by uuid not null references auth.users(id),
  scheduled_change_id uuid,
  changed_at timestamptz not null default clock_timestamp()
);

create table if not exists public.scheduled_status_changes (
  id uuid primary key default gen_random_uuid(),
  status_key text not null check (
    status_key in ('city_stability', 'infection_index', 'power_grid', 'network_integrity')
  ),
  new_value text not null check (char_length(btrim(new_value)) between 1 and 40),
  game_time_seconds integer not null check (game_time_seconds between 0 and 5400),
  reason text not null check (char_length(btrim(reason)) between 1 and 300),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default clock_timestamp(),
  applied_at timestamptz
);

alter table public.game_status_history
  drop constraint if exists game_status_history_scheduled_change_id_fkey;
alter table public.game_status_history
  add constraint game_status_history_scheduled_change_id_fkey
  foreign key (scheduled_change_id)
  references public.scheduled_status_changes(id);

create table if not exists public.game_timeline_actions (
  action_code text primary key check (
    action_code in ('C31_PRIVATE_INSTRUCTIONS', 'C24_STAR_TAG_DISPLAY', 'C32_PHYSICAL_RELEASE')
  ),
  completed_at timestamptz,
  completed_by uuid references auth.users(id),
  check ((completed_at is null) = (completed_by is null))
);

insert into public.game_timeline_actions (action_code)
values
  ('C31_PRIVATE_INSTRUCTIONS'),
  ('C24_STAR_TAG_DISPLAY'),
  ('C32_PHYSICAL_RELEASE')
on conflict (action_code) do nothing;

alter table public.game_status_history
  add column if not exists related_event_code text;
alter table public.game_status_history
  drop constraint if exists game_status_history_source_check;
alter table public.game_status_history
  add constraint game_status_history_source_check
  check (source in ('MANUAL', 'SCHEDULED', 'EVENT'));
alter table public.game_status_history
  alter column changed_by drop not null;
alter table public.game_status_history
  drop constraint if exists game_status_history_actor_check;
alter table public.game_status_history
  add constraint game_status_history_actor_check
  check (
    (source = 'EVENT' and changed_by is null and related_event_code is not null)
    or (source <> 'EVENT' and changed_by is not null)
  );

create or replace function public.apply_documented_event_status(p_event_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  previous_power_grid text;
  changed_timestamp timestamptz := clock_timestamp();
begin
  if p_event_code is distinct from 'E02' then
    return;
  end if;

  select power_grid into previous_power_grid
  from public.game_board
  where id = true
  for update;
  if not found then
    raise exception 'Game board is not initialized.';
  end if;

  if previous_power_grid is distinct from '45' then
    update public.game_board
    set power_grid = '45',
        updated_at = changed_timestamp
    where id = true;

    insert into public.game_status_history (
      status_key, previous_value, new_value, reason, source,
      changed_by, related_event_code, changed_at
    )
    values (
      'power_grid', previous_power_grid, '45',
      'E02 Christmas Blackout — documented simulated Power Grid change.',
      'EVENT', null, 'E02', changed_timestamp
    );
  end if;
end;
$$;

create or replace function public.release_due_game_events()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  due_event record;
  released_count integer := 0;
  released_timestamp timestamptz;
begin
  for due_event in
    select e.event_code
    from public.events e
    join public.game_board b on b.id = true
    where b.game_started_at is not null
      and b.game_state in ('ACTIVE', 'PAUSED', 'STOPPED', 'COMPLETED')
      and e.event_code is not null
      and e.release_minute is not null
      and e.released_at is null
      and e.release_minute * 60 <= public.current_game_elapsed_seconds()
    order by e.release_minute
    for update of e skip locked
  loop
    released_timestamp := clock_timestamp();
    update public.events
    set released_at = released_timestamp,
        published_at = released_timestamp,
        manual_release = false,
        release_reason = null,
        released_by = null,
        paused = false
    where event_code = due_event.event_code
      and released_at is null;

    if found then
      perform public.apply_documented_event_status(due_event.event_code);
      released_count := released_count + 1;
    end if;
  end loop;
  return released_count;
end;
$$;

create or replace function public.guardian_manual_release_event(
  p_event_code text,
  p_guardian_id uuid,
  p_reason text
)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  actual_release_at timestamptz := clock_timestamp();
begin
  if p_event_code !~ '^E(0[1-9]|1[0-8])$'
    or p_guardian_id is null
    or p_reason is null
    or char_length(btrim(p_reason)) not between 1 and 300 then
    raise exception 'A canonical event, Guardian, and release reason are required.';
  end if;

  if not exists (
    select 1 from public.game_board
    where id = true
      and game_started_at is not null
      and game_state in ('ACTIVE', 'PAUSED', 'STOPPED', 'COMPLETED')
  ) then
    raise exception 'Events can only be released after the operation has started.';
  end if;

  update public.events
  set released_at = actual_release_at,
      published_at = actual_release_at,
      manual_release = true,
      release_reason = btrim(p_reason),
      released_by = p_guardian_id,
      paused = false
  where event_code = p_event_code
    and released_at is null;

  if not found then
    raise exception 'The event is already released or is not configured.';
  end if;

  perform public.apply_documented_event_status(p_event_code);

  insert into public.admin_action_history (guardian_user_id, action, details, created_at)
  values (
    p_guardian_id,
    'event_manually_released',
    jsonb_build_object(
      'eventCode', p_event_code,
      'reason', btrim(p_reason),
      'releasedAt', actual_release_at
    ),
    actual_release_at
  );

  return actual_release_at;
end;
$$;

create or replace function public.guardian_complete_timeline_action(
  p_action_code text,
  p_guardian_id uuid
)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  due_seconds integer;
  completed_timestamp timestamptz := clock_timestamp();
begin
  due_seconds := case p_action_code
    when 'C31_PRIVATE_INSTRUCTIONS' then 3900
    when 'C24_STAR_TAG_DISPLAY' then 4200
    when 'C32_PHYSICAL_RELEASE' then 4800
    else null
  end;
  if due_seconds is null or p_guardian_id is null then
    raise exception 'A valid physical timeline action and Guardian are required.';
  end if;
  if not exists (
    select 1 from public.game_board
    where id = true
      and game_started_at is not null
      and game_state in ('ACTIVE', 'PAUSED', 'STOPPED', 'COMPLETED')
      and public.current_game_elapsed_seconds() >= due_seconds
  ) then
    raise exception 'This physical action is not due yet.';
  end if;

  update public.game_timeline_actions
  set completed_at = completed_timestamp,
      completed_by = p_guardian_id
  where action_code = p_action_code
    and completed_at is null;
  if not found then
    raise exception 'This physical action has already been recorded.';
  end if;

  insert into public.admin_action_history (guardian_user_id, action, details, created_at)
  values (
    p_guardian_id,
    'physical_timeline_action_completed',
    jsonb_build_object('actionCode', p_action_code, 'completedAt', completed_timestamp),
    completed_timestamp
  );
  return completed_timestamp;
end;
$$;

create or replace function public.guardian_update_status(
  p_statuses jsonb,
  p_operation_status_en text,
  p_operation_status_zh text,
  p_reason text,
  p_guardian_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  current_board public.game_board%rowtype;
  status_change record;
  old_value text;
  next_value text;
begin
  if p_statuses is null or jsonb_typeof(p_statuses) is distinct from 'object' then
    raise exception 'Four status values are required.';
  end if;
  if jsonb_object_length(p_statuses) <> 4
    or exists (
      select 1
      from jsonb_object_keys(p_statuses) as keys(status_key)
      where keys.status_key not in (
        'city_stability', 'infection_index', 'power_grid', 'network_integrity'
      )
    )
    or p_guardian_id is null
    or p_reason is null
    or char_length(btrim(p_reason)) not between 1 and 300
    or p_operation_status_en is null
    or char_length(btrim(p_operation_status_en)) not between 1 and 100
    or p_operation_status_zh is null
    or char_length(btrim(p_operation_status_zh)) not between 1 and 100 then
    raise exception 'Four status values, bilingual operation status, and a reason are required.';
  end if;

  for status_change in select key, value from jsonb_each(p_statuses)
  loop
    if status_change.value <> 'null'::jsonb
      and jsonb_typeof(status_change.value) <> 'string' then
      raise exception 'Status values must be text or null.';
    end if;
    next_value := case
      when status_change.value = 'null'::jsonb then null
      else btrim(status_change.value #>> '{}')
    end;
    if next_value is not null and char_length(next_value) > 40 then
      raise exception 'Status values must be 40 characters or fewer.';
    end if;
  end loop;

  select * into current_board
  from public.game_board
  where id = true
  for update;
  if not found then
    raise exception 'Game board is not initialized.';
  end if;

  for status_change in select key, value from jsonb_each(p_statuses)
  loop
    next_value := case
      when status_change.value = 'null'::jsonb then null
      else btrim(status_change.value #>> '{}')
    end;
    old_value := case status_change.key
      when 'city_stability' then current_board.city_stability
      when 'infection_index' then current_board.infection_index
      when 'power_grid' then current_board.power_grid
      when 'network_integrity' then current_board.network_integrity
    end;
    if old_value is distinct from next_value then
      insert into public.game_status_history (
        status_key, previous_value, new_value, reason, source, changed_by
      )
      values (
        status_change.key, old_value, next_value, btrim(p_reason), 'MANUAL', p_guardian_id
      );
    end if;
  end loop;

  update public.game_board
  set city_stability = case
        when p_statuses ? 'city_stability' and p_statuses->'city_stability' <> 'null'::jsonb
          then btrim(p_statuses->>'city_stability')
        when p_statuses ? 'city_stability' then null
        else city_stability
      end,
      infection_index = case
        when p_statuses ? 'infection_index' and p_statuses->'infection_index' <> 'null'::jsonb
          then btrim(p_statuses->>'infection_index')
        when p_statuses ? 'infection_index' then null
        else infection_index
      end,
      power_grid = case
        when p_statuses ? 'power_grid' and p_statuses->'power_grid' <> 'null'::jsonb
          then btrim(p_statuses->>'power_grid')
        when p_statuses ? 'power_grid' then null
        else power_grid
      end,
      network_integrity = case
        when p_statuses ? 'network_integrity' and p_statuses->'network_integrity' <> 'null'::jsonb
          then btrim(p_statuses->>'network_integrity')
        when p_statuses ? 'network_integrity' then null
        else network_integrity
      end,
      operation_status_en = btrim(p_operation_status_en),
      operation_status_zh = btrim(p_operation_status_zh),
      updated_at = clock_timestamp()
  where id = true;
end;
$$;

create or replace function public.apply_due_status_changes()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  current_board public.game_board%rowtype;
  scheduled_change public.scheduled_status_changes%rowtype;
  old_value text;
  applied_count integer := 0;
  elapsed integer;
  applied_timestamp timestamptz;
begin
  select * into current_board
  from public.game_board
  where id = true
  for update;
  if not found
    or current_board.game_started_at is null
    or current_board.game_state not in ('ACTIVE', 'PAUSED', 'STOPPED', 'COMPLETED') then
    return 0;
  end if;

  elapsed := public.current_game_elapsed_seconds();
  for scheduled_change in
    select *
    from public.scheduled_status_changes
    where applied_at is null
      and game_time_seconds <= elapsed
    order by game_time_seconds, created_at, id
    for update skip locked
  loop
    select case scheduled_change.status_key
      when 'city_stability' then city_stability
      when 'infection_index' then infection_index
      when 'power_grid' then power_grid
      when 'network_integrity' then network_integrity
    end
    into old_value
    from public.game_board
    where id = true;

    update public.game_board
    set city_stability = case when scheduled_change.status_key = 'city_stability'
          then scheduled_change.new_value else city_stability end,
        infection_index = case when scheduled_change.status_key = 'infection_index'
          then scheduled_change.new_value else infection_index end,
        power_grid = case when scheduled_change.status_key = 'power_grid'
          then scheduled_change.new_value else power_grid end,
        network_integrity = case when scheduled_change.status_key = 'network_integrity'
          then scheduled_change.new_value else network_integrity end,
        updated_at = clock_timestamp()
    where id = true;

    applied_timestamp := clock_timestamp();
    if old_value is distinct from scheduled_change.new_value then
      insert into public.game_status_history (
        status_key, previous_value, new_value, reason, source,
        changed_by, scheduled_change_id, changed_at
      )
      values (
        scheduled_change.status_key, old_value, scheduled_change.new_value,
        scheduled_change.reason, 'SCHEDULED', scheduled_change.created_by,
        scheduled_change.id, applied_timestamp
      );
    end if;

    update public.scheduled_status_changes
    set applied_at = applied_timestamp
    where id = scheduled_change.id;
    applied_count := applied_count + 1;
  end loop;
  return applied_count;
end;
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
        and title_en = case event_code
          when 'E01' then 'Emergency Deployment'
          when 'E02' then 'Christmas Blackout'
          when 'E03' then 'Missing File'
          when 'E04' then 'Unknown Signal'
          when 'E05' then 'Medical Warning'
          when 'E06' then 'First Lie'
          when 'E07' then 'Locked Network'
          when 'E08' then 'Silent Witness'
          when 'E09' then 'Christmas Recording'
          when 'E10' then 'Internal Investigation'
          when 'E11' then 'Grinch Protocol'
          when 'E12' then 'Emergency Lockdown'
          when 'E13' then 'Last Authorization'
          when 'E14' then 'Kevin''s Final Order'
          when 'E15' then 'Operation H-001'
          when 'E16' then 'Final Betrayal'
          when 'E17' then 'Final Decision'
          when 'E18' then 'Post-Game Reveal'
        end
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
        released_at = null,
        manual_release = false,
        release_reason = null,
        released_by = null,
        paused = false
    where release_minute is not null;
    update public.scheduled_status_changes set applied_at = null;
    update public.game_timeline_actions
    set completed_at = null, completed_by = null;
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
    set published_at = null,
        released_at = null,
        manual_release = false,
        release_reason = null,
        released_by = null,
        paused = false
    where event_code is not null;
    update public.scheduled_status_changes set applied_at = null;
    update public.game_timeline_actions
    set completed_at = null, completed_by = null;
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

drop policy if exists "released_events_select" on public.events;
drop policy if exists "approved_clues_public_read" on public.shared_clue_submissions;
revoke all on public.events, public.shared_clue_submissions
  from public, anon, authenticated;

alter table public.game_status_history enable row level security;
alter table public.scheduled_status_changes enable row level security;
alter table public.game_timeline_actions enable row level security;

drop policy if exists "game_status_history_guardian_read" on public.game_status_history;
create policy "game_status_history_guardian_read" on public.game_status_history
  for select to authenticated using (public.is_staff());
drop policy if exists "scheduled_status_changes_guardian_read" on public.scheduled_status_changes;
create policy "scheduled_status_changes_guardian_read" on public.scheduled_status_changes
  for select to authenticated using (public.is_staff());
drop policy if exists "game_timeline_actions_guardian_read" on public.game_timeline_actions;
create policy "game_timeline_actions_guardian_read" on public.game_timeline_actions
  for select to authenticated using (public.is_staff());

revoke all on public.game_status_history, public.scheduled_status_changes,
  public.game_timeline_actions from anon, authenticated, public;
grant select on public.game_status_history, public.scheduled_status_changes,
  public.game_timeline_actions to authenticated;
grant all on public.game_status_history, public.scheduled_status_changes,
  public.game_timeline_actions to service_role;

revoke select on public.game_board from public, anon, authenticated;
grant select (id, game_started_at, game_state)
  on public.game_board to anon, authenticated;

revoke all on function public.release_due_game_events() from public, anon, authenticated;
grant execute on function public.release_due_game_events() to service_role;
revoke all on function public.apply_documented_event_status(text)
  from public, anon, authenticated;
grant execute on function public.apply_documented_event_status(text)
  to service_role;
revoke all on function public.guardian_manual_release_event(text, uuid, text)
  from public, anon, authenticated;
grant execute on function public.guardian_manual_release_event(text, uuid, text)
  to service_role;
revoke all on function public.guardian_complete_timeline_action(text, uuid)
  from public, anon, authenticated;
grant execute on function public.guardian_complete_timeline_action(text, uuid)
  to service_role;
revoke all on function public.guardian_update_status(jsonb, text, text, text, uuid)
  from public, anon, authenticated;
grant execute on function public.guardian_update_status(jsonb, text, text, text, uuid)
  to service_role;
revoke all on function public.apply_due_status_changes() from public, anon, authenticated;
grant execute on function public.apply_due_status_changes() to service_role;
revoke all on function public.guardian_control_game(text) from public, anon, authenticated;
grant execute on function public.guardian_control_game(text) to service_role;
