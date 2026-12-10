-- Replace each email once, then run this entire script in Supabase SQL Editor.
-- Player accounts must already exist and have INVESTIGATOR profiles with a department.
-- Missing player IDs are generated as INV-<12 random hex characters>.
-- X1 and X2 are secret role assignments, not separate Auth accounts.
begin;

create temporary table x1x2_access_inputs on commit drop as
select
  lower('REPLACE_WITH_X1_PLAYER_EMAIL')::text as x1_email,
  lower('REPLACE_WITH_X2_PLAYER_EMAIL')::text as x2_email,
  lower('REPLACE_WITH_GUARDIAN_EMAIL')::text as guardian_email,
  lower(translate(
    gen_random_uuid()::text || gen_random_uuid()::text,
    '-',
    ''
  )) as x1_code,
  lower(translate(
    gen_random_uuid()::text || gen_random_uuid()::text,
    '-',
    ''
  )) as x2_code;

update public.profiles as profile
set player_id = 'INV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))
from auth.users as auth_user, pg_temp.x1x2_access_inputs as inputs
where auth_user.id = profile.id
  and lower(auth_user.email) in (inputs.x1_email, inputs.x2_email)
  and profile.role = 'INVESTIGATOR'
  and nullif(btrim(profile.player_id), '') is null
  and nullif(btrim(profile.department), '') is not null;

do $$
declare
  x1_user_id uuid;
  x2_user_id uuid;
  guardian_user_id uuid;
begin
  select profile.id
  into x1_user_id
  from pg_temp.x1x2_access_inputs as inputs
  join auth.users as auth_user on lower(auth_user.email) = inputs.x1_email
  join public.profiles as profile on profile.id = auth_user.id
  where profile.role = 'INVESTIGATOR'
    and nullif(btrim(profile.player_id), '') is not null
    and nullif(btrim(profile.department), '') is not null;

  if not found then
    raise exception 'X1 email must match an existing Auth account with an INVESTIGATOR profile and department.';
  end if;

  select profile.id
  into x2_user_id
  from pg_temp.x1x2_access_inputs as inputs
  join auth.users as auth_user on lower(auth_user.email) = inputs.x2_email
  join public.profiles as profile on profile.id = auth_user.id
  where profile.role = 'INVESTIGATOR'
    and nullif(btrim(profile.player_id), '') is not null
    and nullif(btrim(profile.department), '') is not null;

  if not found then
    raise exception 'X2 email must match an existing Auth account with an INVESTIGATOR profile and department.';
  end if;

  if x1_user_id = x2_user_id then
    raise exception 'Choose two different player email addresses for X1 and X2.';
  end if;

  select auth_user.id
  into guardian_user_id
  from pg_temp.x1x2_access_inputs as inputs
  join auth.users as auth_user
    on lower(auth_user.email) = inputs.guardian_email
  where auth_user.raw_app_meta_data ->> 'role' = 'guardian';

  if not found then
    raise exception 'Guardian email must match an Auth account whose app metadata role is guardian.';
  end if;
end;
$$;

with selected_profiles as materialized (
  select
    x1.id as x1_user_id,
    x1.player_id as x1_player_id,
    x2.id as x2_user_id,
    x2.player_id as x2_player_id,
    guardian.id as guardian_user_id,
    inputs.x1_code,
    inputs.x2_code
  from pg_temp.x1x2_access_inputs as inputs
  join auth.users as x1_auth on lower(x1_auth.email) = inputs.x1_email
  join public.profiles as x1 on x1.id = x1_auth.id
  join auth.users as x2_auth on lower(x2_auth.email) = inputs.x2_email
  join public.profiles as x2 on x2.id = x2_auth.id
  join auth.users as guardian
    on lower(guardian.email) = inputs.guardian_email
   and guardian.raw_app_meta_data ->> 'role' = 'guardian'
  where x1.role = 'INVESTIGATOR'
    and x2.role = 'INVESTIGATOR'
),
assigned as materialized (
  select
    public.guardian_assign_secret_roles(
      x1_user_id,
      x2_user_id,
      encode(extensions.digest(convert_to(x1_code, 'UTF8'), 'sha256'), 'hex'),
      encode(extensions.digest(convert_to(x2_code, 'UTF8'), 'sha256'), 'hex'),
      guardian_user_id
    ) as assignment_result,
    x1_player_id,
    x2_player_id,
    x1_code,
    x2_code
  from selected_profiles
),
codes as (
  select
    assignment_result,
    'X1'::text as secret_role,
    x1_player_id as player_id,
    x1_code as access_code
  from assigned
  union all
  select
    assignment_result,
    'X2'::text as secret_role,
    x2_player_id as player_id,
    x2_code as access_code
  from assigned
)
select secret_role, player_id, access_code
from codes
where assignment_result is not null;

commit;
