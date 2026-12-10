create table if not exists public.secret_role_assignments (
  id boolean primary key default true check (id),
  x1_user_id uuid not null references auth.users(id),
  x1_player_id text not null,
  x1_department text not null,
  x1_public_role text not null,
  x2_user_id uuid not null references auth.users(id),
  x2_player_id text not null,
  x2_department text not null,
  x2_public_role text not null,
  assigned_by uuid not null references auth.users(id),
  assigned_at timestamptz not null default clock_timestamp(),
  game_started_at timestamptz,
  assignment_locked boolean not null default false,
  check (x1_user_id <> x2_user_id)
);

create table if not exists public.secret_access_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  secret_role text not null check (secret_role in ('X1', 'X2')),
  code_hash text not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  game_started_at timestamptz,
  valid_from timestamptz,
  expires_at timestamptz,
  redeemed_at timestamptz,
  status text not null default 'READY'
    check (status in ('READY', 'REDEEMED', 'REVOKED')),
  created_at timestamptz not null default clock_timestamp(),
  check ((status = 'REDEEMED') = (redeemed_at is not null))
);

create table if not exists public.secret_access_sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  user_id uuid not null references auth.users(id),
  secret_role text not null check (secret_role in ('X1', 'X2')),
  game_started_at timestamptz not null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default clock_timestamp()
);

create table if not exists public.x2_private_tasks (
  game_started_at timestamptz not null,
  user_id uuid not null references auth.users(id),
  task_id text not null check (task_id in ('X2-T01', 'X2-T02', 'X2-T03')),
  submitted_at timestamptz not null default clock_timestamp(),
  submission_result text not null,
  source_ids text[] not null,
  completion_status text not null default 'COMPLETED'
    check (completion_status = 'COMPLETED'),
  primary key (game_started_at, user_id, task_id)
);

create table if not exists public.executive_mirror_records (
  id uuid primary key default gen_random_uuid(),
  game_started_at timestamptz not null,
  x2_user_id uuid not null references auth.users(id),
  task_id text not null check (task_id in ('X2-T01', 'X2-T02', 'X2-T03')),
  mirrored_payload jsonb not null,
  mirrored_at timestamptz not null default clock_timestamp(),
  status text not null default 'RECEIVED_BY_EXECUTIVE_CONTROL'
    check (status = 'RECEIVED_BY_EXECUTIVE_CONTROL'),
  unique (game_started_at, x2_user_id, task_id)
);

create table if not exists public.x2_decisions (
  game_started_at timestamptz not null,
  user_id uuid not null references auth.users(id),
  choice text check (choice in ('CONTINUE', 'STAY_NEUTRAL', 'DEFECT')),
  delivered_at timestamptz not null,
  deadline_at timestamptz not null,
  submitted_at timestamptz,
  status text not null check (status in ('OPEN', 'SUBMITTED', 'NO RESPONSE')),
  disclosure_consent boolean not null default false,
  identity_disclosure_consent boolean not null default false,
  x2_confirmed_at timestamptz,
  primary key (game_started_at, user_id),
  check (
    (status = 'OPEN' and choice is null and submitted_at is null)
    or (status = 'SUBMITTED' and choice is not null and submitted_at is not null)
    or (status = 'NO RESPONSE' and choice is null and submitted_at is null)
  ),
  check (deadline_at = delivered_at + interval '90 seconds'),
  check ((disclosure_consent and x2_confirmed_at is not null) or not disclosure_consent)
);

create table if not exists public.public_event_branches (
  id uuid primary key default gen_random_uuid(),
  game_started_at timestamptz not null,
  branch_id text not null check (
    branch_id in ('CONTINUE', 'STAY_NEUTRAL', 'DEFECT', 'C31_PUBLIC_RELEASE')
  ),
  event_title_en text not null,
  event_title_zh text not null,
  public_message_en text not null,
  public_message_zh text not null,
  activated_at timestamptz not null default clock_timestamp(),
  unique (game_started_at, branch_id)
);

create table if not exists public.public_event_feed (
  id uuid primary key default gen_random_uuid(),
  game_started_at timestamptz not null,
  event_code text not null check (event_code = 'E16-UPDATE'),
  title_en text not null,
  title_zh text not null,
  message_en text not null,
  message_zh text not null,
  published_at timestamptz not null default clock_timestamp()
);

create table if not exists public.c31_release_status (
  id boolean primary key default true check (id),
  game_started_at timestamptz not null,
  status text not null check (
    status in ('SEALED', 'PENDING VERIFICATION', 'VERIFICATION INCOMPLETE', 'PUBLICLY RELEASED')
  ),
  verified_at timestamptz,
  x2_confirmed_at timestamptz,
  public_release_at timestamptz,
  public_version_id text,
  public_trust_bonus integer not null default 0 check (public_trust_bonus in (0, 10)),
  public_trust_bonus_applied_at timestamptz,
  check (
    (status = 'PUBLICLY RELEASED'
      and public_release_at is not null
      and public_version_id is not null
      and public_trust_bonus = 10
      and public_trust_bonus_applied_at is not null)
    or status <> 'PUBLICLY RELEASED'
  )
);

create table if not exists public.x2_verification (
  id uuid primary key default gen_random_uuid(),
  game_started_at timestamptz not null,
  department text not null check (char_length(btrim(department)) between 1 and 80),
  source_authentic boolean not null,
  command_date_confirmed boolean not null,
  audit_reference text not null check (char_length(btrim(audit_reference)) between 1 and 200),
  verified_by uuid not null references auth.users(id),
  verified_at timestamptz not null default clock_timestamp(),
  unique (game_started_at, department),
  check (source_authentic and command_date_confirmed)
);
create unique index if not exists x2_verification_department_case_insensitive
  on public.x2_verification (game_started_at, lower(department));

create table if not exists public.x1_personal_reports (
  game_started_at timestamptz not null,
  user_id uuid not null references auth.users(id),
  report text not null check (char_length(report) between 1 and 2000),
  updated_at timestamptz not null default clock_timestamp(),
  primary key (game_started_at, user_id)
);

create table if not exists public.x1_mission_records (
  game_started_at timestamptz not null,
  user_id uuid not null references auth.users(id),
  mission_id text not null check (mission_id in (
    'T00-15', 'T15-30', 'T30-45', 'T45-55', 'T55-70', 'T70-85', 'T85-90'
  )),
  completed_at timestamptz not null default clock_timestamp(),
  primary key (game_started_at, user_id, mission_id)
);

create table if not exists public.x1_action_history (
  id uuid primary key default gen_random_uuid(),
  game_started_at timestamptz not null,
  user_id uuid not null references auth.users(id),
  action text not null check (char_length(btrim(action)) between 1 and 240),
  created_at timestamptz not null default clock_timestamp()
);

create table if not exists public.secret_role_messages (
  id uuid primary key default gen_random_uuid(),
  game_started_at timestamptz not null,
  secret_role text not null check (secret_role in ('X1', 'X2')),
  message_en text not null check (char_length(btrim(message_en)) between 1 and 1000),
  message_zh text not null check (char_length(btrim(message_zh)) between 1 and 1000),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default clock_timestamp()
);

create table if not exists public.private_workflow_audit (
  id uuid primary key default gen_random_uuid(),
  game_started_at timestamptz,
  actor_id uuid references auth.users(id),
  action text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default clock_timestamp()
);

create index if not exists secret_access_sessions_user_idx
  on public.secret_access_sessions (user_id, game_started_at, expires_at);
create index if not exists x2_tasks_session_idx
  on public.x2_private_tasks (game_started_at, user_id, submitted_at);
create index if not exists mirror_records_session_idx
  on public.executive_mirror_records (game_started_at, mirrored_at);
create index if not exists public_event_feed_session_idx
  on public.public_event_feed (game_started_at, published_at);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'secret_role_assignments',
    'secret_access_codes',
    'secret_access_sessions',
    'x2_private_tasks',
    'executive_mirror_records',
    'x2_decisions',
    'public_event_branches',
    'c31_release_status',
    'x2_verification',
    'x1_personal_reports',
    'x1_mission_records',
    'x1_action_history',
    'secret_role_messages',
    'private_workflow_audit'
  ]
  loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on table public.%I from public, anon, authenticated', table_name);
    execute format('grant all on table public.%I to service_role', table_name);
  end loop;
end;
$$;

alter table public.public_event_feed enable row level security;
revoke all on table public.public_event_feed from public, anon, authenticated;
grant select on table public.public_event_feed to anon, authenticated;
grant all on table public.public_event_feed to service_role;
drop policy if exists "public_event_feed_read" on public.public_event_feed;
create policy "public_event_feed_read" on public.public_event_feed
  for select to anon, authenticated using (
    event_code = 'E16-UPDATE'
    and title_en = 'EXECUTIVE CONTROL ORDER VERIFIED'
    and title_zh = '行政控制命令已核實'
  );

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'public_event_feed'
  ) then
    alter publication supabase_realtime add table public.public_event_feed;
  end if;
end;
$$;

create or replace function public.bind_secret_roles_to_game()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.game_started_at is distinct from old.game_started_at then
    if new.game_started_at is null then
      update public.secret_role_assignments
      set game_started_at = null, assignment_locked = false
      where id = true;
      update public.secret_access_codes
      set status = 'REVOKED', redeemed_at = null
      where game_started_at = old.game_started_at
        and status <> 'REVOKED';
    else
      update public.secret_role_assignments
      set game_started_at = new.game_started_at, assignment_locked = true
      where id = true;
      update public.secret_access_codes
      set game_started_at = new.game_started_at,
          valid_from = case when secret_role = 'X1' then new.game_started_at else null end,
          expires_at = new.game_started_at + interval '8 hours'
      where game_started_at is null
        and status = 'READY';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists bind_secret_roles_to_game on public.game_board;
create trigger bind_secret_roles_to_game
after update of game_started_at on public.game_board
for each row execute function public.bind_secret_roles_to_game();

create or replace function public.guardian_assign_secret_roles(
  p_x1_user_id uuid,
  p_x2_user_id uuid,
  p_x1_code_hash text,
  p_x2_code_hash text,
  p_guardian_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  x1_profile public.profiles%rowtype;
  x2_profile public.profiles%rowtype;
begin
  if p_guardian_id is null or p_x1_user_id is null or p_x2_user_id is null
     or p_x1_user_id = p_x2_user_id
     or p_x1_code_hash !~ '^[0-9a-f]{64}$'
     or p_x2_code_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Choose two different existing player accounts and valid access codes.';
  end if;
  if not exists (
    select 1 from public.game_board
    where id = true and game_state = 'READY' and game_started_at is null
  ) then
    raise exception 'Secret roles can only be assigned before the game starts.';
  end if;
  select * into x1_profile from public.profiles
  where id = p_x1_user_id and role = 'INVESTIGATOR'
    and nullif(btrim(player_id), '') is not null
    and nullif(btrim(department), '') is not null;
  if not found then
    raise exception 'X1 must be an existing investigator with a Player ID and department.';
  end if;
  select * into x2_profile from public.profiles
  where id = p_x2_user_id and role = 'INVESTIGATOR'
    and nullif(btrim(player_id), '') is not null
    and nullif(btrim(department), '') is not null;
  if not found then
    raise exception 'X2 must be an existing investigator with a Player ID and department.';
  end if;

  delete from public.secret_access_codes
  where game_started_at is null and status = 'READY';
  insert into public.secret_role_assignments (
    id, x1_user_id, x1_player_id, x1_department, x1_public_role,
    x2_user_id, x2_player_id, x2_department, x2_public_role,
    assigned_by, assigned_at, game_started_at, assignment_locked
  )
  values (
    true, x1_profile.id, x1_profile.player_id, x1_profile.department,
    x1_profile.role,
    x2_profile.id, x2_profile.player_id, x2_profile.department,
    x2_profile.role,
    p_guardian_id, clock_timestamp(), null, false
  )
  on conflict (id) do update set
    x1_user_id = excluded.x1_user_id,
    x1_player_id = excluded.x1_player_id,
    x1_department = excluded.x1_department,
    x1_public_role = excluded.x1_public_role,
    x2_user_id = excluded.x2_user_id,
    x2_player_id = excluded.x2_player_id,
    x2_department = excluded.x2_department,
    x2_public_role = excluded.x2_public_role,
    assigned_by = excluded.assigned_by,
    assigned_at = excluded.assigned_at,
    game_started_at = null,
    assignment_locked = false;

  insert into public.secret_access_codes (user_id, secret_role, code_hash)
  values
    (p_x1_user_id, 'X1', p_x1_code_hash),
    (p_x2_user_id, 'X2', p_x2_code_hash);
  insert into public.private_workflow_audit (actor_id, action, details)
  values (
    p_guardian_id,
    'secret_roles_assigned',
    jsonb_build_object(
      'x1PlayerId', x1_profile.player_id,
      'x1Department', x1_profile.department,
      'x2PlayerId', x2_profile.player_id,
      'x2Department', x2_profile.department
    )
  );
  return jsonb_build_object(
    'x1PlayerId', x1_profile.player_id,
    'x1Department', x1_profile.department,
    'x1PublicRole', x1_profile.role,
    'x2PlayerId', x2_profile.player_id,
    'x2Department', x2_profile.department,
    'x2PublicRole', x2_profile.role
  );
end;
$$;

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
  if started_at is null or public.current_game_elapsed_seconds() < 3900 then
    raise exception 'Confirm the physical X2 envelope delivery at or after T+65.';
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
     or (assigned_role = 'X2' and current_elapsed < 3900) then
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

create or replace function public.submit_x2_private_task(
  p_user_id uuid,
  p_task_id text,
  p_result text,
  p_source_ids text[]
)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  started_at timestamptz;
  elapsed integer;
  submitted_at_value timestamptz := clock_timestamp();
  expected_result text;
  required_sources text[];
begin
  select game_started_at into started_at from public.game_board where id = true;
  elapsed := public.current_game_elapsed_seconds();
  if started_at is null or not exists (
    select 1 from public.secret_role_assignments
    where id = true and game_started_at = started_at and x2_user_id = p_user_id
  ) then
    raise exception 'X2 access is required.';
  end if;
  case p_task_id
    when 'X2-T01' then
      expected_result := 'DISCREPANCY FOUND';
      required_sources := array['OFFICIAL_ANNOUNCEMENT', 'ORIGINAL_RESEARCH_RECORD'];
      if elapsed < 0 or elapsed >= 1200 then
        raise exception 'X2-T01 is available from T+00 until T+20.';
      end if;
      if not exists (select 1 from public.events where event_code = 'E01' and released_at is not null) then
        raise exception 'The required official announcement is not available yet.';
      end if;
    when 'X2-T02' then
      expected_result := 'OPERATOR IDENTITY NOT CAPTURED';
      required_sources := array['KW_ACCOUNT_ACTIVITY'];
      if elapsed < 1200 or elapsed >= 2100 then
        raise exception 'X2-T02 is available from T+20 until T+35.';
      end if;
    when 'X2-T03' then
      expected_result := 'ORIGINAL COPY MAY BE PRESERVED';
      if elapsed < 2100 or elapsed >= 3000 then
        raise exception 'X2-T03 is available from T+35 until T+50.';
      end if;
      if coalesce(array_length(p_source_ids, 1), 0) < 2
        or exists (
          select 1 from unnest(p_source_ids) source_id
          where source_id not in ('C16', 'C28', 'C30')
        )
        or exists (
          select 1 from unnest(p_source_ids) source_id
          where not exists (
            select 1 from public.released_public_clue_ids clue
            where clue.clue_code = source_id and clue.released_at <= submitted_at_value
          )
        ) then
        raise exception 'X2-T03 requires at least two available sources from C16, C28 and C30.';
      end if;
      required_sources := null;
    else
      raise exception 'Unknown X2 task.';
  end case;
  if p_result is distinct from expected_result then
    raise exception 'Submit the documented task result.';
  end if;
  if required_sources is not null and (
    coalesce(array_length(p_source_ids, 1), 0) <> cardinality(required_sources)
    or not (p_source_ids @> required_sources and required_sources @> p_source_ids)
  ) then
    raise exception 'Use the documented source records for this task.';
  end if;
  insert into public.x2_private_tasks (
    game_started_at, user_id, task_id, submitted_at, submission_result, source_ids
  )
  values (started_at, p_user_id, p_task_id, submitted_at_value, p_result, p_source_ids);
  insert into public.executive_mirror_records (
    game_started_at, x2_user_id, task_id, mirrored_payload, mirrored_at
  )
  values (
    started_at, p_user_id, p_task_id,
    jsonb_build_object('result', p_result, 'sourceIds', p_source_ids, 'submittedAt', submitted_at_value),
    submitted_at_value
  );
  return submitted_at_value;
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
  if public.current_game_elapsed_seconds() < 3900 then
    raise exception 'The X2 decision is not available before T+65.';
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

create or replace function public.process_x2_decision_deadline()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.x2_decisions
  set status = 'NO RESPONSE'
  where status = 'OPEN'
    and deadline_at <= clock_timestamp();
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
  if started_at is null or public.current_game_elapsed_seconds() < 4200
    or public.current_game_elapsed_seconds() > 4800 then
    raise exception 'C31 verification is available from T+70 through T+80.';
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

create or replace function public.confirm_x2_reveal_order(
  p_user_id uuid,
  p_identity_disclosure_consent boolean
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
    or public.current_game_elapsed_seconds() < 4800
    or public.current_game_elapsed_seconds() >= 5100 then
    raise exception 'The verified REVEAL ORDER is not available.';
  end if;
  update public.x2_decisions
  set disclosure_consent = true,
      identity_disclosure_consent = coalesce(p_identity_disclosure_consent, false),
      x2_confirmed_at = confirmed_at_value
  where game_started_at = started_at and user_id = p_user_id
    and choice = 'DEFECT' and status = 'SUBMITTED'
    and x2_confirmed_at is null;
  if not found then
    raise exception 'The REVEAL ORDER has already been confirmed or is unavailable.';
  end if;
  update public.c31_release_status
  set x2_confirmed_at = confirmed_at_value
  where id = true and game_started_at = started_at and status = 'PENDING VERIFICATION';
  insert into public.private_workflow_audit (game_started_at, actor_id, action, details)
  values (
    started_at, p_user_id, 'x2_reveal_order_confirmed',
    jsonb_build_object('identityDisclosureConsent', coalesce(p_identity_disclosure_consent, false))
  );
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
  identity_consent boolean;
  x2_display text;
  event_body_en text := 'AN INTERNAL SOURCE HAS PROVIDED VERIFIED INFORMATION. EXECUTIVE CONTROL''S FINAL ORDER IS NOW PART OF THE EVIDENCE REVIEW. The source''s identity remains protected unless the source has explicitly agreed to disclose it.';
  event_body_zh text := '內部消息來源已提供經核實的資料。行政控制的最終命令現已納入證據審查。除非消息來源明確同意公開身份，否則其身份仍受保護。';
begin
  select game_started_at into started_at from public.game_board where id = true;
  if started_at is null or public.current_game_elapsed_seconds() < 4800 then
    return;
  end if;
  if not exists (
    select 1 from public.events where event_code = 'E16' and released_at is not null
  ) then
    return;
  end if;
  select choice, identity_disclosure_consent
  into x2_choice, identity_consent
  from public.x2_decisions
  where game_started_at = started_at and status = 'SUBMITTED';
  if x2_choice <> 'DEFECT' then
    return;
  end if;

  if public.current_game_elapsed_seconds() < 5100
    and (select count(*) from public.x2_verification where game_started_at = started_at) = 2
    and exists (
      select 1 from public.x2_decisions
      where game_started_at = started_at and choice = 'DEFECT'
        and disclosure_consent and x2_confirmed_at is not null
    ) then
    if identity_consent then
      select concat_ws(' — ', p.display_name_en, p.player_id) into x2_display
      from public.secret_role_assignments a
      join public.profiles p on p.id = a.x2_user_id
      where a.id = true and a.game_started_at = started_at;
      if x2_display is not null then
        event_body_en := event_body_en || ' The source has consented to be identified as ' || x2_display || '.';
      end if;
    end if;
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
  elsif public.current_game_elapsed_seconds() >= 5100 then
    update public.c31_release_status
    set status = 'VERIFICATION INCOMPLETE'
    where id = true and game_started_at = started_at
      and status = 'PENDING VERIFICATION'
      and public_release_at is null;
  end if;
end;
$$;

revoke all on function public.guardian_assign_secret_roles(uuid, uuid, text, text, uuid)
  from public, anon, authenticated;
grant execute on function public.guardian_assign_secret_roles(uuid, uuid, text, text, uuid)
  to service_role;
revoke all on function public.guardian_confirm_x2_delivery(uuid)
  from public, anon, authenticated;
grant execute on function public.guardian_confirm_x2_delivery(uuid)
  to service_role;
revoke all on function public.redeem_secret_access_code(uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.redeem_secret_access_code(uuid, text, text)
  to service_role;
revoke all on function public.submit_x2_private_task(uuid, text, text, text[])
  from public, anon, authenticated;
grant execute on function public.submit_x2_private_task(uuid, text, text, text[])
  to service_role;
revoke all on function public.submit_x2_decision(uuid, text)
  from public, anon, authenticated;
grant execute on function public.submit_x2_decision(uuid, text)
  to service_role;
revoke all on function public.process_x2_decision_deadline()
  from public, anon, authenticated;
grant execute on function public.process_x2_decision_deadline()
  to service_role;
revoke all on function public.guardian_record_c31_verification(text, boolean, boolean, text, uuid)
  from public, anon, authenticated;
grant execute on function public.guardian_record_c31_verification(text, boolean, boolean, text, uuid)
  to service_role;
revoke all on function public.confirm_x2_reveal_order(uuid, boolean)
  from public, anon, authenticated;
grant execute on function public.confirm_x2_reveal_order(uuid, boolean)
  to service_role;
revoke all on function public.process_e16_c31_release()
  from public, anon, authenticated;
grant execute on function public.process_e16_c31_release()
  to service_role;
