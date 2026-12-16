-- Komplettes Schema für eine frische Supabase-Instanz.
-- Generiert aus supabase/migrations/001–003. Einmal im Studio SQL-Editor ausführen.

-- ===== supabase/migrations/001_initial.sql =====
-- ============================================================
-- Join – Initial Schema
-- ============================================================

-- profiles (extends auth.users)
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  name       text not null default '',
  email      text not null default '',
  phone      text,
  color      text not null default '#29ABE2',
  is_guest   boolean not null default false,
  created_at timestamptz not null default now()
);

-- contacts (shared across all users)
create table if not exists public.contacts (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text not null default '',
  phone      text,
  color      text not null default '#29ABE2',
  created_at timestamptz not null default now()
);

-- tasks
create table if not exists public.tasks (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text,
  category    text not null check (category in ('Technical Task', 'User Story')),
  priority    text not null check (priority in ('urgent', 'medium', 'low')) default 'medium',
  due_date    date not null,
  status      text not null check (status in ('todo', 'in-progress', 'awaiting-feedback', 'done')) default 'todo',
  position    integer not null default 0,
  created_at  timestamptz not null default now()
);

-- subtasks
create table if not exists public.subtasks (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references public.tasks(id) on delete cascade,
  title      text not null,
  completed  boolean not null default false,
  position   integer not null default 0,
  created_at timestamptz not null default now()
);

-- task_contacts (junction)
create table if not exists public.task_contacts (
  task_id    uuid not null references public.tasks(id) on delete cascade,
  contact_id uuid not null references public.contacts(id) on delete cascade,
  primary key (task_id, contact_id)
);

-- ============================================================
-- Row Level Security
-- ============================================================

alter table public.profiles      enable row level security;
alter table public.contacts      enable row level security;
alter table public.tasks         enable row level security;
alter table public.subtasks      enable row level security;
alter table public.task_contacts enable row level security;

-- All authenticated users share the same board → full access
create policy "authenticated full access" on public.profiles
  for all to authenticated using (true) with check (true);

create policy "authenticated full access" on public.contacts
  for all to authenticated using (true) with check (true);

create policy "authenticated full access" on public.tasks
  for all to authenticated using (true) with check (true);

create policy "authenticated full access" on public.subtasks
  for all to authenticated using (true) with check (true);

create policy "authenticated full access" on public.task_contacts
  for all to authenticated using (true) with check (true);

-- ============================================================
-- Auto-create profile on sign-up (including anonymous)
-- ============================================================

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, name, email, is_guest)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', ''),
    coalesce(new.email, ''),
    (new.raw_app_meta_data->>'provider' = 'anonymous')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ===== supabase/migrations/002_issue_collector.sql =====
-- Extend status constraint to include 'triage'
ALTER TABLE public.tasks DROP CONSTRAINT IF EXISTS tasks_status_check;

ALTER TABLE public.tasks
  ADD CONSTRAINT tasks_status_check
    CHECK (status IN ('triage', 'todo', 'in-progress', 'awaiting-feedback', 'done'));

-- Change default status to 'triage'
ALTER TABLE public.tasks ALTER COLUMN status SET DEFAULT 'triage';

-- Add creator fields
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS creator_email text,
  ADD COLUMN IF NOT EXISTS creator_type text
    CHECK (creator_type IN ('internal', 'external'));

-- ===== supabase/migrations/003_auto_contact_on_register.sql =====
-- Update handle_new_user trigger: also create a contact for non-anonymous users
-- Uses v_ prefixed variables to avoid name collision with SQL column names.
-- Uses coalesce(..., false) for is_anon to handle NULL raw_app_meta_data safely.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
declare
  v_name    text;
  v_email   text;
  v_is_anon boolean;
  v_colors  text[];
  v_color   text;
begin
  v_name    := coalesce(new.raw_user_meta_data->>'name', '');
  v_email   := coalesce(new.email, '');
  v_is_anon := coalesce(
    new.raw_app_meta_data->>'provider' = 'anonymous',
    false
  );

  insert into public.profiles (id, name, email, is_guest)
  values (new.id, v_name, v_email, v_is_anon)
  on conflict (id) do nothing;

  if not v_is_anon and v_name <> '' then
    v_colors := ARRAY[
      '#FF7A00','#FF5EB3','#6E52FF','#9327FF','#00BEE8',
      '#1FD7C1','#FF745E','#FFA35E','#FC71FF','#FFC701',
      '#0038FF','#C3FF2B','#FFE62B','#FF4646','#FFBB2B'
    ];
    v_color := v_colors[
      (ascii(left(v_name, 1)) % array_length(v_colors, 1)) + 1
    ];
    insert into public.contacts (name, email, color)
    select v_name, v_email, v_color
    where not exists (
      select 1 from public.contacts c
      where c.email = v_email and v_email <> ''
    );
  end if;

  return new;
end;
$$;

-- Backfill: create contacts for existing non-guest profiles without a matching contact
insert into public.contacts (name, email, color)
select
  p.name,
  p.email,
  (ARRAY[
    '#FF7A00','#FF5EB3','#6E52FF','#9327FF','#00BEE8',
    '#1FD7C1','#FF745E','#FFA35E','#FC71FF','#FFC701',
    '#0038FF','#C3FF2B','#FFE62B','#FF4646','#FFBB2B'
  ])[(ascii(left(p.name, 1)) % 15) + 1]
from public.profiles p
where
  p.is_guest = false
  and p.name <> ''
  and not exists (
    select 1 from public.contacts c
    where c.email = p.email and p.email <> ''
  );
