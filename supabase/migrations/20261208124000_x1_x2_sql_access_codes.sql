create or replace function public.regenerate_x1_x2_access_codes()
returns table(secret_role text, access_code text)
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  current_board public.game_board%rowtype;
  assignment public.secret_role_assignments%rowtype;
  x1_code text := lower(translate(
    gen_random_uuid()::text || gen_random_uuid()::text,
    '-',
    ''
  ));
  x2_code text := lower(translate(
    gen_random_uuid()::text || gen_random_uuid()::text,
    '-',
    ''
  ));
begin
  select *
  into current_board
  from public.game_board
  where id = true
  for update;

  if not found
     or current_board.game_state <> 'READY'
     or current_board.game_started_at is not null then
    raise exception 'X1/X2 codes can only be generated before the operation starts.';
  end if;

  select *
  into assignment
  from public.secret_role_assignments
  where id = true
    and game_started_at is null
    and not assignment_locked
  for update;

  if not found then
    raise exception 'Assign X1 and X2 in Guardian controls before generating their codes.';
  end if;

  update public.secret_access_codes
  set status = 'REVOKED', redeemed_at = null
  where user_id in (assignment.x1_user_id, assignment.x2_user_id)
    and game_started_at is null
    and status <> 'REVOKED';

  update public.secret_access_sessions
  set revoked_at = clock_timestamp()
  where user_id in (assignment.x1_user_id, assignment.x2_user_id)
    and game_started_at is null
    and revoked_at is null;

  insert into public.secret_access_codes (user_id, secret_role, code_hash)
  values
    (
      assignment.x1_user_id,
      'X1',
      encode(extensions.digest(convert_to(x1_code, 'UTF8'), 'sha256'), 'hex')
    ),
    (
      assignment.x2_user_id,
      'X2',
      encode(extensions.digest(convert_to(x2_code, 'UTF8'), 'sha256'), 'hex')
    );

  insert into public.private_workflow_audit (actor_id, action, details)
  values (
    assignment.assigned_by,
    'secret_role_access_codes_generated',
    jsonb_build_object('source', 'supabase_sql')
  );

  return query select 'X1'::text, x1_code;
  return query select 'X2'::text, x2_code;
end;
$$;

revoke all on function public.regenerate_x1_x2_access_codes()
  from public, anon, authenticated;
grant execute on function public.regenerate_x1_x2_access_codes()
  to service_role;
