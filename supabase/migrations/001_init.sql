-- Planer Wyjazdowy — Supabase Postgres Migration
-- Enable pgcrypto for gen_random_uuid()
create extension if not exists pgcrypto;

-- 1. TRIPS
create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  start_date date not null,
  end_date date not null,
  currency text not null default 'PLN',
  invite_code text not null unique,
  owner_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 2. PARTICIPANTS (both authenticated users and guests)
create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  display_name text not null,
  guest_token text,
  role text not null default 'member' check (role in ('owner', 'member')),
  created_at timestamptz not null default now()
);
create index if not exists idx_participants_trip on public.participants(trip_id);
create index if not exists idx_participants_user on public.participants(user_id);

-- 3. SCHEDULE ITEMS
create table if not exists public.schedule_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  day_date date not null,
  time_slot text not null default '09:00',
  title text not null,
  location text default '',
  notes text default '',
  sort_order integer not null default 0,
  created_by uuid references public.participants(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_schedule_trip_day on public.schedule_items(trip_id, day_date);

-- 4. EXPENSES & SPLITS & SETTLEMENTS (stored in cents / grosze)
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  title text not null,
  amount_cents integer not null check (amount_cents > 0),
  paid_by uuid not null references public.participants(id) on delete cascade,
  split_type text not null default 'equal' check (split_type in ('equal', 'custom')),
  expense_date date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists idx_expenses_trip on public.expenses(trip_id);

create table if not exists public.expense_splits (
  id uuid primary key default gen_random_uuid(),
  expense_id uuid not null references public.expenses(id) on delete cascade,
  participant_id uuid not null references public.participants(id) on delete cascade,
  amount_cents integer not null check (amount_cents >= 0),
  unique(expense_id, participant_id)
);
create index if not exists idx_expense_splits_expense on public.expense_splits(expense_id);

create table if not exists public.settlements (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  from_participant_id uuid not null references public.participants(id) on delete cascade,
  to_participant_id uuid not null references public.participants(id) on delete cascade,
  amount_cents integer not null check (amount_cents > 0),
  settled_at timestamptz not null default now()
);
create index if not exists idx_settlements_trip on public.settlements(trip_id);

-- 5. POLLS
create table if not exists public.polls (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  question text not null,
  allow_multiple boolean not null default false,
  is_closed boolean not null default false,
  created_by uuid references public.participants(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_polls_trip on public.polls(trip_id);

create table if not exists public.poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  label text not null,
  sort_order integer not null default 0
);
create index if not exists idx_poll_options_poll on public.poll_options(poll_id);

create table if not exists public.poll_votes (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  option_id uuid not null references public.poll_options(id) on delete cascade,
  participant_id uuid not null references public.participants(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(option_id, participant_id)
);
create index if not exists idx_poll_votes_poll on public.poll_votes(poll_id);

-- 6. CHECKLISTS
create table if not exists public.checklist_lists (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  title text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_checklist_lists_trip on public.checklist_lists(trip_id);

create table if not exists public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.checklist_lists(id) on delete cascade,
  trip_id uuid not null references public.trips(id) on delete cascade,
  label text not null,
  is_done boolean not null default false,
  assignee_id uuid references public.participants(id) on delete set null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_checklist_items_list on public.checklist_items(list_id);

-- 7. CUSTOM MINI-TABLES (Notion-style)
create table if not exists public.custom_tables (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_custom_tables_trip on public.custom_tables(trip_id);

create table if not exists public.custom_table_columns (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references public.custom_tables(id) on delete cascade,
  title text not null,
  col_type text not null default 'text' check (col_type in ('text', 'checkbox', 'person')),
  sort_order integer not null default 0
);
create index if not exists idx_custom_table_cols_table on public.custom_table_columns(table_id);

create table if not exists public.custom_table_rows (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references public.custom_tables(id) on delete cascade,
  cells jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0
);
create index if not exists idx_custom_table_rows_table on public.custom_table_rows(table_id);

-- 8. NOTES
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  title text not null,
  content text not null default '',
  is_pinned boolean not null default false,
  author_id uuid references public.participants(id) on delete set null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists idx_notes_trip on public.notes(trip_id);

-- REALTIME PUBLICATION
-- Note: adjust according to your Supabase project settings
alter publication supabase_realtime add table
  public.trips,
  public.participants,
  public.schedule_items,
  public.expenses,
  public.expense_splits,
  public.settlements,
  public.polls,
  public.poll_options,
  public.poll_votes,
  public.checklist_lists,
  public.checklist_items,
  public.custom_tables,
  public.custom_table_columns,
  public.custom_table_rows,
  public.notes;

-- ROW LEVEL SECURITY
-- For the mixed guest + account mode, we enable RLS with policies allowing:
--   1. Authenticated owners / trip members
--   2. Callers providing a valid invite link / guest token
-- Tighten these policies before exposing sensitive production data.
alter table public.trips enable row level security;
alter table public.participants enable row level security;
alter table public.schedule_items enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_splits enable row level security;
alter table public.settlements enable row level security;
alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.poll_votes enable row level security;
alter table public.checklist_lists enable row level security;
alter table public.checklist_items enable row level security;
alter table public.custom_tables enable row level security;
alter table public.custom_table_columns enable row level security;
alter table public.custom_table_rows enable row level security;
alter table public.notes enable row level security;

-- Helper: check if caller is an owner or member of a trip (via Auth user_id)
create or replace function public.is_trip_member(p_trip_id uuid)
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.trips t
    where t.id = p_trip_id and t.owner_id = auth.uid()
  ) or exists (
    select 1 from public.participants p
    where p.trip_id = p_trip_id and p.user_id = auth.uid()
  );
$$;

-- MVP collaborative policies (permissive for invite-link collaboration;
-- lock down with signed guest JWTs / Edge Functions for enterprise hardening).
create policy "trips_all" on public.trips for all using (true) with check (true);
create policy "participants_all" on public.participants for all using (true) with check (true);
create policy "schedule_items_all" on public.schedule_items for all using (true) with check (true);
create policy "expenses_all" on public.expenses for all using (true) with check (true);
create policy "expense_splits_all" on public.expense_splits for all using (true) with check (true);
create policy "settlements_all" on public.settlements for all using (true) with check (true);
create policy "polls_all" on public.polls for all using (true) with check (true);
create policy "poll_options_all" on public.poll_options for all using (true) with check (true);
create policy "poll_votes_all" on public.poll_votes for all using (true) with check (true);
create policy "checklist_lists_all" on public.checklist_lists for all using (true) with check (true);
create policy "checklist_items_all" on public.checklist_items for all using (true) with check (true);
create policy "custom_tables_all" on public.custom_tables for all using (true) with check (true);
create policy "custom_table_columns_all" on public.custom_table_columns for all using (true) with check (true);
create policy "custom_table_rows_all" on public.custom_table_rows for all using (true) with check (true);
create policy "notes_all" on public.notes for all using (true) with check (true);
