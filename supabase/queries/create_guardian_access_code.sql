-- Replace the UUID below with your own user's UID from Supabase Authentication > Users.
-- This promotes that account to Guardian and creates one 30-day access code.
with selected_user as materialized (
  select id
  from auth.users
  where id = 'REPLACE_WITH_YOUR_AUTH_USER_UUID'::uuid
),
guardian as (
  update auth.users as users
  set raw_app_meta_data =
    coalesce(users.raw_app_meta_data, '{}'::jsonb) ||
    jsonb_build_object('role', 'guardian')
  from selected_user
  where users.id = selected_user.id
  returning users.id
),
generated as materialized (
  select
    guardian.id as guardian_user_id,
    lower(translate(
      gen_random_uuid()::text || gen_random_uuid()::text,
      '-',
      ''
    )) as access_code
  from guardian
),
saved as (
  insert into public.guardian_access_codes (
    guardian_user_id,
    code_hash,
    expires_at
  )
  select
    guardian_user_id,
    encode(extensions.digest(convert_to(access_code, 'UTF8'), 'sha256'), 'hex'),
    clock_timestamp() + interval '30 days'
  from generated
  returning id, guardian_user_id
)
select
  generated.access_code,
  saved.id as access_code_id,
  saved.guardian_user_id
from generated
join saved using (guardian_user_id);
