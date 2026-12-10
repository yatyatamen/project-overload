alter table public.secret_access_sessions
  alter column game_started_at drop not null;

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

      update public.secret_access_sessions
      set revoked_at = clock_timestamp()
      where game_started_at = old.game_started_at
        and revoked_at is null;
    else
      update public.secret_role_assignments
      set game_started_at = new.game_started_at, assignment_locked = true
      where id = true;

      update public.secret_access_codes
      set game_started_at = new.game_started_at,
          valid_from = case when secret_role = 'X1' then new.game_started_at else null end,
          expires_at = new.game_started_at + interval '8 hours'
      where game_started_at is null
        and status <> 'REVOKED';

      update public.secret_access_sessions
      set game_started_at = new.game_started_at,
          expires_at = new.game_started_at + interval '8 hours'
      where game_started_at is null
        and revoked_at is null
        and user_id in (
          select x1_user_id from public.secret_role_assignments where id = true
          union
          select x2_user_id from public.secret_role_assignments where id = true
        );
    end if;
  end if;
  return new;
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
  if p_user_id is null
     or p_code_hash !~ '^[0-9a-f]{64}$'
     or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid restricted access credentials.';
  end if;

  select game_started_at, game_state
  into current_started_at, game_status
  from public.game_board
  where id = true
  for update;

  if current_started_at is null then
    if game_status <> 'READY' then
      raise exception 'Restricted access is not available in the current game state.';
    end if;

    select case
        when x1_user_id = p_user_id then 'X1'
        when x2_user_id = p_user_id then 'X2'
        else null
      end
    into assigned_role
    from public.secret_role_assignments
    where id = true
      and game_started_at is null
      and not assignment_locked
    for update;

    select c.*
    into code_row
    from public.secret_access_codes c
    where c.user_id = p_user_id
      and c.code_hash = p_code_hash
      and c.game_started_at is null
      and c.status in ('READY', 'REDEEMED')
      and (c.expires_at is null or c.expires_at > clock_timestamp())
    for update;

    if not found or assigned_role is null or assigned_role <> code_row.secret_role then
      raise exception 'Invalid or unavailable restricted access code.';
    end if;

    if code_row.status = 'READY' then
      update public.secret_access_codes
      set status = 'REDEEMED', redeemed_at = clock_timestamp()
      where id = code_row.id;
    end if;

    update public.secret_access_sessions
    set revoked_at = clock_timestamp()
    where user_id = p_user_id
      and game_started_at is null
      and revoked_at is null;

    expires_at_value := clock_timestamp() + interval '30 days';
    insert into public.secret_access_sessions (
      token_hash, user_id, secret_role, game_started_at, expires_at
    )
    values (p_token_hash, p_user_id, assigned_role, null, expires_at_value);
    return query select assigned_role, expires_at_value;
    return;
  end if;

  if game_status = 'READY' then
    raise exception 'Restricted access is not available in the current game state.';
  end if;

  current_elapsed := public.current_game_elapsed_seconds();
  select c.*
  into code_row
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
    end
  into assigned_role
  from public.secret_role_assignments
  where id = true
    and game_started_at = current_started_at
    and assignment_locked;

  if assigned_role is null
     or assigned_role <> code_row.secret_role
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

revoke all on function public.redeem_secret_access_code(uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.redeem_secret_access_code(uuid, text, text)
  to service_role;
