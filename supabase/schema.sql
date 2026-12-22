-- ============================================================================
-- Metavallo · Supabase schema
-- Run once in a new Supabase project: SQL Editor → paste → Run.
-- Then add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.
--
-- Security model: every row belongs to a family profile. Only the account
-- owner and consented caregivers can read it; only the owner and caregivers
-- with the "caregiver" role can change it. Files live in a private bucket.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

create table if not exists public.health_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  kind text not null default 'self' check (kind in ('self', 'child', 'spouse', 'parent', 'dependant')),
  relationship text,
  date_of_birth date,
  sex text check (sex in ('female', 'male', 'other')),
  color text not null default '#1F7049',
  created_at timestamptz not null default now()
);

create table if not exists public.records (
  id uuid primary key default gen_random_uuid(),
  health_profile_id uuid not null references public.health_profiles (id) on delete cascade,
  title text not null,
  category text not null default 'other',
  file_path text,
  file_name text,
  mime_type text,
  size_bytes bigint,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.interpretations (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.records (id) on delete cascade,
  health_profile_id uuid not null references public.health_profiles (id) on delete cascade,
  summary text not null,
  tests jsonb not null default '[]'::jsonb,
  flags jsonb not null default '[]'::jsonb,
  follow_up jsonb not null default '[]'::jsonb,
  questions jsonb not null default '[]'::jsonb,
  source_text text,
  model text,
  created_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  health_profile_id uuid not null references public.health_profiles (id) on delete cascade,
  record_id uuid references public.records (id) on delete cascade,
  conversation text not null default 'symptoms' check (conversation in ('report', 'symptoms', 'terms')),
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.medications (
  id uuid primary key default gen_random_uuid(),
  health_profile_id uuid not null references public.health_profiles (id) on delete cascade,
  name text not null,
  purpose text,
  dosage text not null,
  schedule jsonb not null default '["Daily"]'::jsonb,
  times jsonb not null default '["08:00"]'::jsonb,
  start_date text,
  end_date text,
  refill_at text,
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.dose_logs (
  id uuid primary key default gen_random_uuid(),
  medication_id uuid not null references public.medications (id) on delete cascade,
  health_profile_id uuid not null references public.health_profiles (id) on delete cascade,
  scheduled_for text not null,
  status text not null default 'taken' check (status in ('taken', 'missed', 'skipped')),
  taken_at text,
  created_at timestamptz not null default now()
);

create table if not exists public.vaccinations (
  id uuid primary key default gen_random_uuid(),
  health_profile_id uuid not null references public.health_profiles (id) on delete cascade,
  name text not null,
  dose_label text,
  administered_at text,
  due_at text,
  status text not null default 'upcoming' check (status in ('completed', 'due', 'overdue', 'upcoming')),
  verified boolean not null default false,
  source text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.measurements (
  id uuid primary key default gen_random_uuid(),
  health_profile_id uuid not null references public.health_profiles (id) on delete cascade,
  kind text not null,
  value numeric not null,
  secondary numeric,
  unit text not null default '',
  recorded_at text not null,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  health_profile_id uuid not null references public.health_profiles (id) on delete cascade,
  kind text not null default 'custom' check (kind in ('medication', 'appointment', 'vaccination', 'screening', 'custom')),
  title text not null,
  due_at text not null,
  done boolean not null default false,
  recurring text,
  created_at timestamptz not null default now()
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  health_profile_id uuid not null references public.health_profiles (id) on delete cascade,
  title text not null,
  provider text,
  location text,
  scheduled_at text not null,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.caregivers (
  id uuid primary key default gen_random_uuid(),
  health_profile_id uuid not null references public.health_profiles (id) on delete cascade,
  email text not null,
  role text not null default 'caregiver' check (role in ('viewer', 'caregiver')),
  status text not null default 'invited' check (status in ('invited', 'active')),
  created_at timestamptz not null default now(),
  unique (health_profile_id, email)
);

-- ---------------------------------------------------------------------------
-- 2. Indexes
-- ---------------------------------------------------------------------------

create index if not exists health_profiles_owner_idx on public.health_profiles (owner_id);
create index if not exists records_profile_idx on public.records (health_profile_id, created_at desc);
create index if not exists interpretations_profile_idx on public.interpretations (health_profile_id, created_at desc);
create index if not exists chat_profile_idx on public.chat_messages (health_profile_id, created_at);
create index if not exists medications_profile_idx on public.medications (health_profile_id);
create index if not exists dose_logs_profile_idx on public.dose_logs (health_profile_id, scheduled_for desc);
create index if not exists vaccinations_profile_idx on public.vaccinations (health_profile_id);
create index if not exists measurements_profile_idx on public.measurements (health_profile_id, recorded_at);
create index if not exists reminders_profile_idx on public.reminders (health_profile_id, due_at);
create index if not exists appointments_profile_idx on public.appointments (health_profile_id, scheduled_at);
create index if not exists caregivers_profile_idx on public.caregivers (health_profile_id);
create index if not exists caregivers_email_idx on public.caregivers (lower(email));

-- ---------------------------------------------------------------------------
-- 3. Access helpers
--    SECURITY DEFINER so the check can read the ownership tables without
--    recursively triggering row-level security.
-- ---------------------------------------------------------------------------

create or replace function public.can_access_profile(profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.health_profiles hp
    where hp.id = profile_id and hp.owner_id = auth.uid()
  ) or exists (
    select 1 from public.caregivers c
    where c.health_profile_id = profile_id
      and lower(c.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create or replace function public.can_edit_profile(profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.health_profiles hp
    where hp.id = profile_id and hp.owner_id = auth.uid()
  ) or exists (
    select 1 from public.caregivers c
    where c.health_profile_id = profile_id
      and c.role = 'caregiver'
      and lower(c.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.can_access_profile(uuid) from public, anon;
revoke all on function public.can_edit_profile(uuid) from public, anon;
grant execute on function public.can_access_profile(uuid) to authenticated;
grant execute on function public.can_edit_profile(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Row-level security
-- ---------------------------------------------------------------------------

alter table public.health_profiles enable row level security;
alter table public.records enable row level security;
alter table public.interpretations enable row level security;
alter table public.chat_messages enable row level security;
alter table public.medications enable row level security;
alter table public.dose_logs enable row level security;
alter table public.vaccinations enable row level security;
alter table public.measurements enable row level security;
alter table public.reminders enable row level security;
alter table public.appointments enable row level security;
alter table public.caregivers enable row level security;

-- Family profiles: the owner can do everything; a caregiver can read.
create policy "profiles: read own or shared"
  on public.health_profiles for select to authenticated
  using (
    owner_id = auth.uid()
    or exists (
      select 1 from public.caregivers c
      where c.health_profile_id = health_profiles.id
        and lower(c.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  );

create policy "profiles: owner creates"
  on public.health_profiles for insert to authenticated
  with check (owner_id = auth.uid());

create policy "profiles: owner updates"
  on public.health_profiles for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "profiles: owner deletes"
  on public.health_profiles for delete to authenticated
  using (owner_id = auth.uid());

-- Caregivers: everyone with access can see the list; only the owner manages it.
create policy "caregivers: read"
  on public.caregivers for select to authenticated
  using (public.can_access_profile(health_profile_id));

create policy "caregivers: owner manages"
  on public.caregivers for all to authenticated
  using (
    exists (
      select 1 from public.health_profiles hp
      where hp.id = health_profile_id and hp.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.health_profiles hp
      where hp.id = health_profile_id and hp.owner_id = auth.uid()
    )
  );

-- Every health table follows the same rule: read with consent, write with
-- caregiver (or owner) rights.
do $$
declare
  t text;
begin
  foreach t in array array[
    'records', 'interpretations', 'chat_messages', 'medications', 'dose_logs',
    'vaccinations', 'measurements', 'reminders', 'appointments'
  ]
  loop
    execute format(
      'create policy %I on public.%I for select to authenticated using (public.can_access_profile(health_profile_id))',
      t || '_select', t
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (public.can_edit_profile(health_profile_id))',
      t || '_insert', t
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using (public.can_edit_profile(health_profile_id)) with check (public.can_edit_profile(health_profile_id))',
      t || '_update', t
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using (public.can_edit_profile(health_profile_id))',
      t || '_delete', t
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 5. Private file storage
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('records', 'records', false)
on conflict (id) do nothing;

create policy "records bucket: read"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'records'
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.can_access_profile(((storage.foldername(name))[1])::uuid)
  );

create policy "records bucket: upload"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'records'
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.can_edit_profile(((storage.foldername(name))[1])::uuid)
  );

create policy "records bucket: delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'records'
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.can_edit_profile(((storage.foldername(name))[1])::uuid)
  );
