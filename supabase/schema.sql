-- StudyTrack Database Schema (Supabase / PostgreSQL)
-- Run this entire file in the Supabase Dashboard -> SQL Editor.
-- All tables enforce Row Level Security (RLS) so each signed-in user
-- can only access and change their own rows.

-- Needed for gen_random_uuid() on older Postgres configurations
create extension if not exists pgcrypto;

-- 1. Helper trigger function to keep updated_at current on updates
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. User profiles (1-to-1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(trim(full_name)) <= 120),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Automatically create a profile row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    left(coalesce(trim(new.raw_user_meta_data ->> 'name'), ''), 120)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Subjects / Courses (1-to-many with auth.users and tasks)
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  color text not null default '#2864E8' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists subjects_user_name_lower_idx
  on public.subjects (user_id, lower(trim(name)));

drop trigger if exists subjects_set_updated_at on public.subjects;
create trigger subjects_set_updated_at
  before update on public.subjects
  for each row execute function public.set_updated_at();

-- 4. Study tasks (belongs to one user, optionally linked to one subject)
create table if not exists public.tasks (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (char_length(trim(id)) between 1 and 120),
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null,
  subject text not null,
  due_date text not null default '',
  description text not null default '',
  priority text not null,
  type text not null,
  duration_minutes integer,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Safe upgrades if public.tasks already existed from an earlier version
alter table public.tasks
  add column if not exists subject_id uuid references public.subjects (id) on delete set null;

alter table public.tasks
  add column if not exists updated_at timestamptz not null default now();

-- Validation constraints matching app rules
alter table public.tasks drop constraint if exists tasks_title_check;
alter table public.tasks add constraint tasks_title_check
  check (char_length(trim(title)) between 1 and 160);

alter table public.tasks drop constraint if exists tasks_subject_check;
alter table public.tasks add constraint tasks_subject_check
  check (char_length(trim(subject)) between 1 and 80);

alter table public.tasks drop constraint if exists tasks_due_date_check;
alter table public.tasks add constraint tasks_due_date_check
  check (due_date = '' or due_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$');

alter table public.tasks drop constraint if exists tasks_description_check;
alter table public.tasks add constraint tasks_description_check
  check (char_length(description) <= 500);

alter table public.tasks drop constraint if exists tasks_priority_check;
alter table public.tasks add constraint tasks_priority_check
  check (priority in ('Urgent', 'Medium', 'No Rush'));

alter table public.tasks drop constraint if exists tasks_type_check;
alter table public.tasks add constraint tasks_type_check
  check (type in ('assignment', 'quiz', 'exam', 'reading', 'study'));

alter table public.tasks drop constraint if exists tasks_duration_minutes_check;
alter table public.tasks add constraint tasks_duration_minutes_check
  check (duration_minutes is null or duration_minutes between 5 and 720);

create index if not exists tasks_user_created_at_idx
  on public.tasks (user_id, created_at desc);

create index if not exists tasks_user_due_date_idx
  on public.tasks (user_id, due_date);

create index if not exists tasks_subject_id_idx
  on public.tasks (subject_id);

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- 5. Permissions (revoke anonymous access; allow only signed-in users)
revoke all on public.profiles from anon;
revoke all on public.subjects from anon;
revoke all on public.tasks from anon;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.subjects to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;

-- 6. Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.tasks enable row level security;

-- Profiles policies
drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can create their own profile" on public.profiles;
create policy "Users can create their own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Subjects policies
drop policy if exists "Users can read their own subjects" on public.subjects;
create policy "Users can read their own subjects"
  on public.subjects for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can add their own subjects" on public.subjects;
create policy "Users can add their own subjects"
  on public.subjects for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own subjects" on public.subjects;
create policy "Users can update their own subjects"
  on public.subjects for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own subjects" on public.subjects;
create policy "Users can delete their own subjects"
  on public.subjects for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Tasks policies (also prevent linking a task to another user's subject_id)
drop policy if exists "Users can read their own tasks" on public.tasks;
create policy "Users can read their own tasks"
  on public.tasks for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can add their own tasks" on public.tasks;
create policy "Users can add their own tasks"
  on public.tasks for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and (
      subject_id is null
      or exists (
        select 1 from public.subjects s
        where s.id = subject_id and s.user_id = (select auth.uid())
      )
    )
  );

drop policy if exists "Users can update their own tasks" on public.tasks;
create policy "Users can update their own tasks"
  on public.tasks for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (
      subject_id is null
      or exists (
        select 1 from public.subjects s
        where s.id = subject_id and s.user_id = (select auth.uid())
      )
    )
  );

drop policy if exists "Users can delete their own tasks" on public.tasks;
create policy "Users can delete their own tasks"
  on public.tasks for delete to authenticated
  using ((select auth.uid()) = user_id);
