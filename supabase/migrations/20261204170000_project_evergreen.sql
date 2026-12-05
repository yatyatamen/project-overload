-- PROJECT EVERGREEN - initial additive schema
-- Run once in Supabase SQL Editor. This migration does not create auth users,
-- create game answers, release evidence, or modify existing tables.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  player_id text unique,
  display_name_en text,
  display_name_zh text,
  role text not null default 'INVESTIGATOR'
    check (role in ('INVESTIGATOR', 'GUARDIAN', 'ADMIN')),
  department text,
  overlay text
    check (overlay is null or overlay in ('X1', 'X2')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.evidence (
  code text primary key
    check (code ~ '^C([0-9]{2}|[1-9][0-9])$'),
  title_en text not null,
  title_zh text not null,
  content_en text not null,
  content_zh text not null,
  facts_en text[] not null default '{}',
  facts_zh text[] not null default '{}',
  released_at timestamptz,
  private_portal_only boolean not null default false,
  immutable boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.evidence_favourites (
  user_id uuid not null references auth.users(id) on delete cascade,
  evidence_code text not null references public.evidence(code) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, evidence_code)
);

create table if not exists public.evidence_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  evidence_code text not null references public.evidence(code) on delete cascade,
  note text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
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

create table if not exists public.case_links (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  source_code text not null references public.evidence(code),
  target_code text not null references public.evidence(code),
  link_type text not null
    check (link_type in ('SUPPORTS', 'CONTRADICTS', 'SAME_EVENT', 'CONTEXT', 'UNRESOLVED')),
  explanation text not null,
  status text not null default 'OPEN'
    check (status in ('OPEN', 'REVIEW_REQUESTED', 'RESOLVED')),
  created_at timestamptz not null default now()
);

create table if not exists public.case_link_comments (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.case_links(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  comment text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.findings (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  summary text not null,
  classification text not null
    check (classification in ('CONFIRMED', 'SUPPORTED_INFERENCE', 'UNKNOWN')),
  evidence_codes text[] not null default '{}',
  reasoning text not null,
  unresolved_issue text,
  department_review_status text not null default 'PENDING'
    check (department_review_status in ('PENDING', 'IN_REVIEW', 'APPROVED', 'CHANGES_REQUESTED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.department_messages (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  department text not null,
  body_en text not null,
  body_zh text not null,
  is_public_cross_department boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  round integer not null check (round in (1, 2)),
  user_id uuid not null references auth.users(id) on delete cascade,
  option text not null check (option in ('A', 'B', 'C')),
  submitted_at timestamptz not null default now(),
  unique (round, user_id)
);

create table if not exists public.preservation_approvals (
  id uuid primary key default gen_random_uuid(),
  evidence_code text not null references public.evidence(code),
  approver_id uuid not null references auth.users(id),
  department text not null,
  approved boolean not null default false,
  approved_at timestamptz,
  unique (evidence_code, approver_id)
);

create table if not exists public.final_report_sections (
  id uuid primary key default gen_random_uuid(),
  section_key text not null,
  title_en text not null,
  title_zh text not null,
  body_en text not null default '',
  body_zh text not null default '',
  evidence_codes text[] not null default '{}',
  locked boolean not null default false,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  unique (section_key)
);

create table if not exists public.final_report_versions (
  id uuid primary key default gen_random_uuid(),
  report_json jsonb not null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('GUARDIAN', 'ADMIN')
  );
$$;

create or replace function public.has_overlay(required_overlay text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and (overlay = required_overlay or role = 'ADMIN')
  );
$$;

alter table public.profiles enable row level security;
alter table public.evidence enable row level security;
alter table public.evidence_favourites enable row level security;
alter table public.evidence_notes enable row level security;
alter table public.events enable row level security;
alter table public.case_links enable row level security;
alter table public.case_link_comments enable row level security;
alter table public.findings enable row level security;
alter table public.department_messages enable row level security;
alter table public.votes enable row level security;
alter table public.preservation_approvals enable row level security;
alter table public.final_report_sections enable row level security;
alter table public.final_report_versions enable row level security;
alter table public.audit_log enable row level security;

create policy "profiles_select" on public.profiles
  for select using (id = auth.uid() or is_staff());

create policy "profiles_update_own_identity" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid());

create policy "staff_manage_profiles" on public.profiles
  for all using (is_staff()) with check (is_staff());

create policy "released_evidence_select" on public.evidence
  for select using (
    released_at is not null
    and released_at <= now()
    and (
      not private_portal_only
      or has_overlay('X1')
      or has_overlay('X2')
      or is_staff()
    )
  );

create policy "staff_manage_evidence" on public.evidence
  for all using (is_staff()) with check (is_staff());

create policy "own_evidence_favourites" on public.evidence_favourites
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own_evidence_notes" on public.evidence_notes
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "published_events_select" on public.events
  for select using (published_at is not null and published_at <= now() and paused = false);

create policy "staff_manage_events" on public.events
  for all using (is_staff()) with check (is_staff());

create policy "case_links_select" on public.case_links
  for select using (auth.uid() is not null);

create policy "case_links_insert" on public.case_links
  for insert with check (creator_id = auth.uid());

create policy "case_links_update_owner" on public.case_links
  for update using (creator_id = auth.uid()) with check (creator_id = auth.uid());

create policy "link_comments_select" on public.case_link_comments
  for select using (auth.uid() is not null);

create policy "link_comments_insert" on public.case_link_comments
  for insert with check (user_id = auth.uid());

create policy "findings_select" on public.findings
  for select using (auth.uid() is not null);

create policy "findings_insert" on public.findings
  for insert with check (creator_id = auth.uid());

create policy "findings_update_owner" on public.findings
  for update using (creator_id = auth.uid()) with check (creator_id = auth.uid());

create policy "department_messages_select" on public.department_messages
  for select using (
    is_public_cross_department
    or is_staff()
    or department = (select department from public.profiles where id = auth.uid())
  );

create policy "department_messages_insert" on public.department_messages
  for insert with check (
    author_id = auth.uid()
    and (
      department = (select department from public.profiles where id = auth.uid())
      or is_staff()
    )
  );

create policy "own_votes" on public.votes
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "preservation_select" on public.preservation_approvals
  for select using (approver_id = auth.uid() or is_staff());

create policy "preservation_insert" on public.preservation_approvals
  for insert with check (approver_id = auth.uid());

create policy "preservation_update_own" on public.preservation_approvals
  for update using (approver_id = auth.uid()) with check (approver_id = auth.uid());

create policy "report_select" on public.final_report_sections
  for select using (auth.uid() is not null);

create policy "staff_manage_report" on public.final_report_sections
  for all using (is_staff()) with check (is_staff());

create policy "report_versions_select" on public.final_report_versions
  for select using (is_staff());

create policy "report_versions_insert" on public.final_report_versions
  for insert with check (created_by = auth.uid());

create policy "audit_select_staff" on public.audit_log
  for select using (is_staff());

create policy "audit_insert_authenticated" on public.audit_log
  for insert with check (auth.uid() is not null);

create or replace function public.prevent_evidence_mutation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' then
    if old.immutable and (
      old.title_en is distinct from new.title_en
      or old.title_zh is distinct from new.title_zh
      or old.content_en is distinct from new.content_en
      or old.content_zh is distinct from new.content_zh
      or old.facts_en is distinct from new.facts_en
      or old.facts_zh is distinct from new.facts_zh
    ) then
      raise exception 'Immutable evidence content cannot be changed';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists evidence_immutable on public.evidence;
create trigger evidence_immutable
  before update on public.evidence
  for each row execute function public.prevent_evidence_mutation();
