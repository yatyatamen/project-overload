-- Align the existing Project Evergreen session with the 75-minute canon.
-- Do not apply timing changes in the middle of a running session.
do $$
begin
  if exists (
    select 1
    from public.game_board
    where id = true
      and game_state in ('ACTIVE', 'PAUSED', 'STOPPED')
  ) then
    raise exception 'End or reset the current operation before applying the 75-minute canon.';
  end if;
end;
$$;

create or replace function public.canonical_release_minute(p_event_code text)
returns smallint
language sql
immutable
as $$
  select case p_event_code
    when 'E01' then 0
    -- Compress the earlier sequence while retaining its order and late-game anchors.
    when 'E02' then 4
    when 'E03' then 8
    when 'E04' then 12
    when 'E05' then 16
    when 'E06' then 20
    when 'E07' then 24
    when 'E08' then 28
    when 'E09' then 32
    when 'E10' then 36
    when 'E11' then 40
    when 'E12' then 44
    when 'E13' then 48
    when 'E14' then 52
    when 'E15' then 57
    when 'E16' then 63
    when 'E17' then 69
    when 'E18' then null
    else null
  end::smallint;
$$;

alter table public.events
  drop constraint if exists events_release_minute_check,
  drop constraint if exists events_release_minute_range,
  drop constraint if exists events_release_minute_matches_canonical_schedule;

update public.events
set release_minute = public.canonical_release_minute(event_code)
where event_code ~ '^E(0[1-9]|1[0-8])$';

alter table public.events
  add constraint events_release_minute_range
    check (release_minute is null or release_minute between 0 and 75),
  add constraint events_release_minute_matches_canonical_schedule
    check (
      event_code is null
      or release_minute is not distinct from public.canonical_release_minute(event_code)
    );

alter table public.scheduled_status_changes
  drop constraint if exists scheduled_status_changes_game_time_seconds_check;
alter table public.scheduled_status_changes
  add constraint scheduled_status_changes_game_time_seconds_check
    check (game_time_seconds between 0 and 4500);

create or replace function public.game_duration_seconds()
returns integer
language sql
immutable
as $$
  select 4500;
$$;

revoke all on function public.game_duration_seconds() from public, anon, authenticated;
grant execute on function public.game_duration_seconds() to service_role;

create or replace function public.current_game_elapsed_seconds()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((
    select least(
      public.game_duration_seconds(),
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
      elapsed_seconds = public.game_duration_seconds(),
      operation_status_en = 'COMPLETED',
      operation_status_zh = '已完成',
      updated_at = clock_timestamp()
  where id = true
    and game_state = 'ACTIVE'
    and timer_started_at is not null
    and elapsed_seconds + greatest(
      0,
      floor(extract(epoch from (clock_timestamp() - timer_started_at)))::integer
    ) >= public.game_duration_seconds();
  completed := found;
  return completed;
end;
$$;

create or replace function public.apply_documented_event_status(p_event_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  return;
end;
$$;

create or replace function public.apply_due_status_changes()
returns integer
language sql
security definer
set search_path = public
as $$
  select 0;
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
  operation_timestamp timestamptz := clock_timestamp();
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
        and release_minute is not distinct from public.canonical_release_minute(event_code)
    ) <> 18 then
      raise exception 'All 18 canonical bilingual event announcements must be prepared before starting.';
    end if;
    update public.game_board
    set game_state = 'ACTIVE',
        game_started_at = operation_timestamp,
        timer_started_at = operation_timestamp,
        elapsed_seconds = 0,
        city_stability = '70%',
        infection_index = '35%',
        power_grid = '60%',
        network_integrity = '65%',
        public_trust = '45%',
        radiation_index = '20%',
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
    update public.events
    set scheduled_at = operation_timestamp + interval '76 minutes',
        published_at = null,
        released_at = null,
        manual_release = false,
        release_reason = null,
        released_by = null,
        paused = false
    where event_code = 'E18';
    update public.scheduled_status_changes
    set applied_at = null
    where applied_at is not null;
    update public.game_timeline_actions
    set completed_at = null, completed_by = null
    where completed_at is not null or completed_by is not null;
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
      public.game_duration_seconds(),
      current_board.elapsed_seconds
        + case
            when current_board.timer_started_at is not null
              then greatest(0, floor(extract(epoch from (operation_timestamp - current_board.timer_started_at)))::integer)
            else 0
          end
    );
    update public.game_board
    set game_state = case
          when next_elapsed >= public.game_duration_seconds() then 'COMPLETED'
          when p_action = 'pause' then 'PAUSED'
          else 'STOPPED'
        end,
        timer_started_at = null,
        elapsed_seconds = next_elapsed,
        operation_status_en = case
          when next_elapsed >= public.game_duration_seconds() then 'COMPLETED'
          when p_action = 'pause' then 'OPERATION PAUSED'
          else 'OPERATION STOPPED — SAFE STOP'
        end,
        operation_status_zh = case
          when next_elapsed >= public.game_duration_seconds() then '已完成'
          when p_action = 'pause' then '行動已暫停'
          else '行動已停止 — 安全停止'
        end,
        updated_at = operation_timestamp
    where id = true;
    return query select
      case when next_elapsed >= public.game_duration_seconds() then 'COMPLETED' else upper(p_action) end,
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
    update public.scheduled_status_changes
    set applied_at = null
    where applied_at is not null;
    update public.game_timeline_actions
    set completed_at = null, completed_by = null
    where completed_at is not null or completed_by is not null;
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

create or replace function public.guardian_end_game()
returns table(game_state text, elapsed_seconds integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  current_board public.game_board%rowtype;
  final_elapsed integer;
  operation_timestamp timestamptz := clock_timestamp();
begin
  select * into current_board
  from public.game_board
  where id = true
  for update;
  if not found then
    raise exception 'Game board is not initialized.';
  end if;
  if current_board.game_state not in ('ACTIVE', 'PAUSED', 'STOPPED') then
    raise exception 'The operation can only be ended after it has started.';
  end if;
  final_elapsed := least(
    public.game_duration_seconds(),
    current_board.elapsed_seconds
      + case
          when current_board.timer_started_at is not null then
            greatest(
              0,
              floor(extract(epoch from (operation_timestamp - current_board.timer_started_at)))::integer
            )
          else 0
        end
  );
  update public.game_board
  set game_state = 'COMPLETED',
      timer_started_at = null,
      elapsed_seconds = final_elapsed,
      operation_status_en = 'COMPLETED',
      operation_status_zh = '已完成',
      updated_at = operation_timestamp
  where id = true;
  return query select 'COMPLETED'::text, final_elapsed;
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
    when 'C31_PRIVATE_INSTRUCTIONS' then 3120
    when 'C24_STAR_TAG_DISPLAY' then 3420
    when 'C32_PHYSICAL_RELEASE' then 3780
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
  where action_code = p_action_code and completed_at is null;
  if not found then
    raise exception 'This physical action has already been recorded.';
  end if;
  insert into public.admin_action_history (guardian_user_id, action, details, created_at)
  values (
    p_guardian_id,
    'timeline_action_completed',
    jsonb_build_object('actionCode', p_action_code, 'completedAt', completed_timestamp),
    completed_timestamp
  );
  return completed_timestamp;
end;
$$;

revoke all on function public.guardian_control_game(text) from public, anon, authenticated;
grant execute on function public.guardian_control_game(text) to service_role;
revoke all on function public.complete_game_if_elapsed() from public, anon, authenticated;
grant execute on function public.complete_game_if_elapsed() to service_role;
revoke all on function public.guardian_end_game() from public, anon, authenticated;
grant execute on function public.guardian_end_game() to service_role;
revoke all on function public.guardian_complete_timeline_action(text, uuid)
  from public, anon, authenticated;
grant execute on function public.guardian_complete_timeline_action(text, uuid)
  to service_role;

create or replace function public.guardian_confirm_x2_delivery(p_guardian_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  started_at timestamptz;
  delivered_at timestamptz;
  x2_id uuid;
begin
  select game_started_at into started_at
  from public.game_board
  where id = true and game_state in ('ACTIVE', 'PAUSED', 'COMPLETED');
  if started_at is null or public.current_game_elapsed_seconds() < 3120 then
    raise exception 'Confirm the physical X2 envelope delivery at or after T+52.';
  end if;
  if not exists (
    select 1 from public.events
    where event_code = 'E14' and released_at is not null
  ) then
    raise exception 'E14 must be released before confirming X2 delivery.';
  end if;
  select x2_user_id into x2_id
  from public.secret_role_assignments
  where id = true and game_started_at = started_at and assignment_locked;
  if x2_id is null then
    raise exception 'Assign X1 and X2 before starting the game.';
  end if;
  select completed_at into delivered_at
  from public.game_timeline_actions
  where action_code = 'C31_PRIVATE_INSTRUCTIONS';
  if delivered_at is null then
    delivered_at := clock_timestamp();
    update public.game_timeline_actions
    set completed_at = delivered_at, completed_by = p_guardian_id
    where action_code = 'C31_PRIVATE_INSTRUCTIONS'
      and completed_at is null;
    if not found then
      select completed_at into delivered_at
      from public.game_timeline_actions
      where action_code = 'C31_PRIVATE_INSTRUCTIONS';
    end if;
  end if;
  insert into public.x2_decisions (
    game_started_at, user_id, delivered_at, deadline_at, status
  )
  values (started_at, x2_id, delivered_at, delivered_at + interval '90 seconds', 'OPEN')
  on conflict (game_started_at, user_id) do nothing;
  update public.secret_access_codes
  set valid_from = delivered_at
  where game_started_at = started_at
    and user_id = x2_id
    and secret_role = 'X2'
    and status = 'READY';
  insert into public.private_workflow_audit (game_started_at, actor_id, action, details)
  values (
    started_at, p_guardian_id, 'x2_envelope_delivery_confirmed',
    jsonb_build_object('deliveredAt', delivered_at, 'decisionDeadlineAt', delivered_at + interval '90 seconds')
  );
  return delivered_at;
end;
$$;

create or replace function public.redeem_secret_access_code(
  p_user_id uuid,
  p_code_hash text,
  p_token_hash text
)
returns table(secret_role text, session_expires_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  current_started_at timestamptz;
  current_elapsed integer;
  game_status text;
  code_row public.secret_access_codes%rowtype;
  assigned_role text;
  expires_at_value timestamptz;
begin
  if p_user_id is null or p_code_hash !~ '^[0-9a-f]{64}$'
     or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid restricted access credentials.';
  end if;
  select game_started_at, game_state into current_started_at, game_status
  from public.game_board where id = true;
  if current_started_at is null or game_status = 'READY' then
    raise exception 'Restricted access is not available before the operation starts.';
  end if;
  current_elapsed := public.current_game_elapsed_seconds();
  select c.* into code_row
  from public.secret_access_codes c
  where c.user_id = p_user_id
    and c.code_hash = p_code_hash
    and c.game_started_at = current_started_at
    and c.status = 'READY'
    and c.valid_from is not null
    and c.valid_from <= clock_timestamp()
    and (c.expires_at is null or c.expires_at > clock_timestamp())
  for update;
  if not found then
    raise exception 'Invalid or unavailable restricted access code.';
  end if;
  select case
      when x1_user_id = p_user_id then 'X1'
      when x2_user_id = p_user_id then 'X2'
      else null
    end into assigned_role
  from public.secret_role_assignments
  where id = true and game_started_at = current_started_at and assignment_locked;
  if assigned_role is null or assigned_role <> code_row.secret_role
     or (assigned_role = 'X2' and current_elapsed < 3120) then
    raise exception 'This restricted role is not available to this account yet.';
  end if;
  expires_at_value := least(
    coalesce(code_row.expires_at, clock_timestamp() + interval '8 hours'),
    clock_timestamp() + interval '8 hours'
  );
  update public.secret_access_codes
  set status = 'REDEEMED', redeemed_at = clock_timestamp()
  where id = code_row.id;
  insert into public.secret_access_sessions (
    token_hash, user_id, secret_role, game_started_at, expires_at
  )
  values (p_token_hash, p_user_id, assigned_role, current_started_at, expires_at_value);
  return query select assigned_role, expires_at_value;
end;
$$;

create or replace function public.submit_x2_decision(
  p_user_id uuid,
  p_choice text
)
returns table(decision_status text, decision_saved_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  started_at timestamptz;
  decision_row public.x2_decisions%rowtype;
  saved_at timestamptz := clock_timestamp();
  title_en text;
  title_zh text;
  message_en text;
  message_zh text;
  branch text;
begin
  if p_choice not in ('CONTINUE', 'STAY_NEUTRAL', 'DEFECT') then
    raise exception 'Choose one of the three documented decisions.';
  end if;
  select game_started_at into started_at from public.game_board where id = true;
  select * into decision_row
  from public.x2_decisions
  where game_started_at = started_at and user_id = p_user_id
  for update;
  if not found or decision_row.status <> 'OPEN' then
    raise exception 'The X2 decision is not open or has already been submitted.';
  end if;
  if saved_at > decision_row.deadline_at then
    update public.x2_decisions
    set status = 'NO RESPONSE'
    where game_started_at = started_at and user_id = p_user_id and status = 'OPEN';
    raise exception 'The 90-second decision window has closed; no response was recorded.';
  end if;
  if public.current_game_elapsed_seconds() < 3120 then
    raise exception 'The X2 decision is not available before T+52.';
  end if;
  if p_choice = 'CONTINUE' then
    branch := 'CONTINUE';
    title_en := 'EXECUTIVE CONTROL — ORDER RETAINED';
    title_zh := '行政控制 — 命令維持';
    message_en := 'An internal recovery contact has confirmed continued cooperation with Executive Control. The original directive remains under restricted custody. The investigation continues, but no public disclosure has been authorized.';
    message_zh := '一名內部回收聯絡人確認繼續配合行政控制。原始指令仍受限制保管。調查將繼續，但尚未授權公開披露。';
  elsif p_choice = 'STAY_NEUTRAL' then
    branch := 'STAY_NEUTRAL';
    title_en := 'EXECUTIVE CONTROL — INTERNAL REVIEW';
    title_zh := '行政控制 — 內部審查';
    message_en := 'An internal recovery contact has withdrawn from further executive involvement. The final order remains under restricted review. The investigation will proceed using independently verified evidence.';
    message_zh := '一名內部回收聯絡人已退出進一步的行政行動。最終命令仍受限制審查。調查將以獨立核實的證據繼續。';
  else
    branch := 'DEFECT';
    title_en := 'INTERNAL BETRAYAL — DISCLOSURE INITIATED';
    title_zh := '內部倒戈 — 披露程序已啟動';
    message_en := 'An internal recovery contact has challenged Executive Control''s final order. The original directive is being submitted for independent verification. Evidence preservation remains the priority.';
    message_zh := '一名內部回收聯絡人對行政控制的最終命令提出質疑。原始指令正交由獨立核實。保存證據仍然是首要任務。';
  end if;
  update public.x2_decisions
  set choice = p_choice, submitted_at = saved_at, status = 'SUBMITTED'
  where game_started_at = started_at and user_id = p_user_id;
  insert into public.public_event_branches (
    game_started_at, branch_id, event_title_en, event_title_zh,
    public_message_en, public_message_zh, activated_at
  )
  values (started_at, branch, title_en, title_zh, message_en, message_zh, saved_at);
  if p_choice = 'DEFECT' then
    insert into public.c31_release_status (id, game_started_at, status)
    values (true, started_at, 'PENDING VERIFICATION')
    on conflict (id) do update set
      game_started_at = excluded.game_started_at,
      status = excluded.status,
      verified_at = null,
      x2_confirmed_at = null,
      public_release_at = null,
      public_version_id = null,
      public_trust_bonus = 0,
      public_trust_bonus_applied_at = null;
  else
    insert into public.c31_release_status (id, game_started_at, status)
    values (true, started_at, 'SEALED')
    on conflict (id) do update set
      game_started_at = excluded.game_started_at,
      status = excluded.status,
      verified_at = null,
      x2_confirmed_at = null,
      public_release_at = null,
      public_version_id = null,
      public_trust_bonus = 0,
      public_trust_bonus_applied_at = null;
  end if;
  insert into public.private_workflow_audit (game_started_at, actor_id, action, details)
  values (started_at, p_user_id, 'x2_decision_submitted', jsonb_build_object('choice', p_choice));
  return query select 'SUBMITTED'::text, saved_at;
end;
$$;

create or replace function public.guardian_record_c31_verification(
  p_department text,
  p_source_authentic boolean,
  p_command_date_confirmed boolean,
  p_audit_reference text,
  p_guardian_id uuid
)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  started_at timestamptz;
  verified_at_value timestamptz := clock_timestamp();
  verified_count integer;
begin
  select game_started_at into started_at from public.game_board where id = true;
  if started_at is null or public.current_game_elapsed_seconds() < 3120
    or public.current_game_elapsed_seconds() > 3720 then
    raise exception 'C31 verification is available from T+52 through T+62.';
  end if;
  if p_department is null or char_length(btrim(p_department)) not between 1 and 80
    or p_source_authentic is distinct from true
    or p_command_date_confirmed is distinct from true
    or p_audit_reference is null
    or char_length(btrim(p_audit_reference)) not between 1 and 200 then
    raise exception 'Record a verified department, source, command date and audit reference.';
  end if;
  if not exists (
    select 1 from public.x2_decisions
    where game_started_at = started_at and choice = 'DEFECT' and status = 'SUBMITTED'
  ) then
    raise exception 'C31 verification requires X2 to choose DEFECT.';
  end if;
  perform 1 from public.c31_release_status
  where id = true and game_started_at = started_at
  for update;
  if exists (
    select 1 from public.x2_verification
    where game_started_at = started_at and lower(department) = lower(btrim(p_department))
  ) then
    raise exception 'Each verification must come from a different department.';
  end if;
  select count(*) into verified_count
  from public.x2_verification where game_started_at = started_at;
  if verified_count >= 2 then
    raise exception 'The two required department verifications are already recorded.';
  end if;
  insert into public.x2_verification (
    game_started_at, department, source_authentic, command_date_confirmed,
    audit_reference, verified_by, verified_at
  )
  values (
    started_at, btrim(p_department), true, true, btrim(p_audit_reference),
    p_guardian_id, verified_at_value
  );
  if verified_count = 1 then
    update public.c31_release_status
    set verified_at = verified_at_value
    where id = true and game_started_at = started_at
      and status = 'PENDING VERIFICATION';
  end if;
  insert into public.private_workflow_audit (game_started_at, actor_id, action, details)
  values (
    started_at, p_guardian_id, 'c31_department_verified',
    jsonb_build_object('department', btrim(p_department), 'auditReference', btrim(p_audit_reference))
  );
  return verified_at_value;
end;
$$;

drop function if exists public.confirm_x2_reveal_order(uuid, boolean);
create function public.confirm_x2_reveal_order(
  p_user_id uuid,
  p_confirmation text
)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  started_at timestamptz;
  confirmed_at_value timestamptz := clock_timestamp();
begin
  if p_confirmation is distinct from 'CONFIRM C31 PUBLIC RELEASE' then
    raise exception 'Enter the exact C31 public-release confirmation.';
  end if;
  select game_started_at into started_at from public.game_board where id = true;
  if started_at is null
    or not exists (
      select 1 from public.secret_role_assignments
      where id = true and game_started_at = started_at and x2_user_id = p_user_id
    )
    or not exists (
      select 1 from public.c31_release_status
      where id = true and game_started_at = started_at and status = 'PENDING VERIFICATION'
    )
    or (select count(*) from public.x2_verification where game_started_at = started_at) < 2
    or public.current_game_elapsed_seconds() < 3720
    or public.current_game_elapsed_seconds() >= 3780 then
    raise exception 'The verified C31 release confirmation is not available.';
  end if;
  update public.x2_decisions
  set disclosure_consent = true,
      identity_disclosure_consent = false,
      x2_confirmed_at = confirmed_at_value
  where game_started_at = started_at and user_id = p_user_id
    and choice = 'DEFECT' and status = 'SUBMITTED'
    and x2_confirmed_at is null;
  if not found then
    raise exception 'The C31 release confirmation has already been recorded or is unavailable.';
  end if;
  update public.c31_release_status
  set x2_confirmed_at = confirmed_at_value
  where id = true and game_started_at = started_at and status = 'PENDING VERIFICATION';
  insert into public.private_workflow_audit (game_started_at, actor_id, action, details)
  values (started_at, p_user_id, 'x2_reveal_order_confirmed', jsonb_build_object('confirmation', p_confirmation));
  return confirmed_at_value;
end;
$$;

create or replace function public.process_e16_c31_release()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  started_at timestamptz;
  release_at timestamptz := clock_timestamp();
  x2_choice text;
  event_body_en text := 'AN INTERNAL SOURCE HAS PROVIDED VERIFIED INFORMATION. EXECUTIVE CONTROL''S FINAL ORDER IS NOW PART OF THE EVIDENCE REVIEW. The source''s identity remains protected.';
  event_body_zh text := '內部消息來源已提供經核實的資料。行政控制的最終命令現已納入證據審查。消息來源身份仍受保護。';
begin
  select game_started_at into started_at from public.game_board where id = true;
  if started_at is null or public.current_game_elapsed_seconds() < 3780 then
    return;
  end if;
  if not exists (
    select 1 from public.events where event_code = 'E16' and released_at is not null
  ) then
    return;
  end if;
  select choice into x2_choice
  from public.x2_decisions
  where game_started_at = started_at and status = 'SUBMITTED';
  if x2_choice = 'DEFECT'
    and (select count(*) from public.x2_verification where game_started_at = started_at) = 2
    and exists (
      select 1 from public.x2_decisions
      where game_started_at = started_at and choice = 'DEFECT'
        and disclosure_consent and x2_confirmed_at is not null
    ) then
    update public.c31_release_status
    set status = 'PUBLICLY RELEASED',
        verified_at = coalesce(verified_at, release_at),
        x2_confirmed_at = (
          select x2_confirmed_at from public.x2_decisions
          where game_started_at = started_at and user_id = (
            select x2_user_id from public.secret_role_assignments
            where id = true and game_started_at = started_at
          )
        ),
        public_release_at = release_at,
        public_version_id = 'C31-APPROVED-SUMMARY',
        public_trust_bonus = 10,
        public_trust_bonus_applied_at = release_at
    where id = true and game_started_at = started_at
      and status = 'PENDING VERIFICATION'
      and public_release_at is null;
    if found then
      update public.game_board
      set       public_trust = concat(
        least(
          100,
          greatest(0, coalesce(nullif(regexp_replace(public_trust, '[^0-9]', '', 'g'), '')::integer, 45) + 10)
        ),
        '%'
      ),
      updated_at = release_at
      where id = true;
      insert into public.public_event_branches (
        game_started_at, branch_id, event_title_en, event_title_zh,
        public_message_en, public_message_zh, activated_at
      )
      values (
        started_at, 'C31_PUBLIC_RELEASE', 'EXECUTIVE CONTROL ORDER VERIFIED',
        '行政控制命令已核實', event_body_en, event_body_zh, release_at
      );
      insert into public.public_event_feed (
        game_started_at, event_code, title_en, title_zh, message_en, message_zh, published_at
      )
      values (
        started_at, 'E16-UPDATE', 'EXECUTIVE CONTROL ORDER VERIFIED',
        '行政控制命令已核實', event_body_en, event_body_zh, release_at
      );
      insert into public.private_workflow_audit (game_started_at, action, details)
      values (
        started_at, 'c31_public_release_completed',
        jsonb_build_object('publicVersionId', 'C31-APPROVED-SUMMARY', 'publicTrustBonus', 10)
      );
    end if;
  else
    update public.c31_release_status
    set status = 'VERIFICATION INCOMPLETE'
    where id = true and game_started_at = started_at
      and status = 'PENDING VERIFICATION'
      and public_release_at is null;
  end if;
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
  if p_event_code = 'E18' and not exists (
    select 1 from public.game_board
    where id = true and game_state = 'COMPLETED'
      and public.current_game_elapsed_seconds() >= public.game_duration_seconds()
  ) then
    raise exception 'The post-game reveal can only be released after T+75.';
  end if;
  update public.events
  set released_at = actual_release_at,
      published_at = actual_release_at,
      manual_release = true,
      release_reason = btrim(p_reason),
      released_by = p_guardian_id,
      paused = false
  where event_code = p_event_code and released_at is null;
  if not found then
    raise exception 'The event is already released or is not configured.';
  end if;
  perform public.apply_documented_event_status(p_event_code);
  insert into public.admin_action_history (guardian_user_id, action, details, created_at)
  values (
    p_guardian_id,
    'event_manually_released',
    jsonb_build_object('eventCode', p_event_code, 'reason', btrim(p_reason), 'releasedAt', actual_release_at),
    actual_release_at
  );
  return actual_release_at;
end;
$$;

revoke all on function public.guardian_confirm_x2_delivery(uuid) from public, anon, authenticated;
grant execute on function public.guardian_confirm_x2_delivery(uuid) to service_role;
revoke all on function public.redeem_secret_access_code(uuid, text, text) from public, anon, authenticated;
grant execute on function public.redeem_secret_access_code(uuid, text, text) to service_role;
revoke all on function public.submit_x2_decision(uuid, text) from public, anon, authenticated;
grant execute on function public.submit_x2_decision(uuid, text) to service_role;
revoke all on function public.guardian_record_c31_verification(text, boolean, boolean, text, uuid)
  from public, anon, authenticated;
grant execute on function public.guardian_record_c31_verification(text, boolean, boolean, text, uuid)
  to service_role;
revoke all on function public.confirm_x2_reveal_order(uuid, text) from public, anon, authenticated;
grant execute on function public.confirm_x2_reveal_order(uuid, text) to service_role;
revoke all on function public.process_e16_c31_release() from public, anon, authenticated;
grant execute on function public.process_e16_c31_release() to service_role;
revoke all on function public.guardian_manual_release_event(text, uuid, text)
  from public, anon, authenticated;
grant execute on function public.guardian_manual_release_event(text, uuid, text)
  to service_role;
