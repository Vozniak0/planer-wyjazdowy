-- Planer Wyjazdowy — Migration 002: Strict Auth, Anonymous Guests & RLS
-- Replaces permissive MVP policies from 001_init.sql with auth.uid()-based RLS.
-- Prerequisite in Supabase Dashboard:
--   Authentication -> Providers -> enable "Anonymous Sign-Ins".

-- 1. Drop permissive MVP policies
drop policy if exists "trips_all" on public.trips;
drop policy if exists "participants_all" on public.participants;
drop policy if exists "schedule_items_all" on public.schedule_items;
drop policy if exists "expenses_all" on public.expenses;
drop policy if exists "expense_splits_all" on public.expense_splits;
drop policy if exists "settlements_all" on public.settlements;
drop policy if exists "polls_all" on public.polls;
drop policy if exists "poll_options_all" on public.poll_options;
drop policy if exists "poll_votes_all" on public.poll_votes;
drop policy if exists "checklist_lists_all" on public.checklist_lists;
drop policy if exists "checklist_items_all" on public.checklist_items;
drop policy if exists "custom_tables_all" on public.custom_tables;
drop policy if exists "custom_table_columns_all" on public.custom_table_columns;
drop policy if exists "custom_table_rows_all" on public.custom_table_rows;
drop policy if exists "notes_all" on public.notes;

-- 2. Unique participant per (trip, user) when user_id is present
create unique index if not exists idx_participants_trip_user_unique
  on public.participants (trip_id, user_id)
  where user_id is not null;

-- 3. Helper functions
create or replace function public.is_trip_owner(p_trip_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and (
    exists (
      select 1 from public.trips t
      where t.id = p_trip_id and t.owner_id = auth.uid()
    ) or exists (
      select 1 from public.participants p
      where p.trip_id = p_trip_id
        and p.user_id = auth.uid()
        and p.role = 'owner'
    )
  );
$$;

create or replace function public.is_trip_member(p_trip_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and (
    public.is_trip_owner(p_trip_id)
    or exists (
      select 1 from public.participants p
      where p.trip_id = p_trip_id and p.user_id = auth.uid()
    )
  );
$$;

-- Helper: true when caller has a full (non-anonymous) Supabase Auth account
create or replace function public.is_full_account()
returns boolean
language sql
stable
as $$
  select auth.uid() is not null
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false;
$$;

-- 4. Safe RPCs (SECURITY DEFINER)
create or replace function public.lookup_trip_by_invite_code(p_code text)
returns table (
  id uuid,
  title text,
  start_date date,
  end_date date,
  currency text,
  invite_code text
)
language sql
stable
security definer
set search_path = public
as $$
  select t.id, t.title, t.start_date, t.end_date, t.currency, t.invite_code
  from public.trips t
  where upper(t.invite_code) = upper(trim(p_code))
  limit 1;
$$;

create or replace function public.join_trip_by_invite_code(
  p_code text,
  p_display_name text
)
returns table (
  trip_id uuid,
  participant_id uuid
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trip_id uuid;
  v_participant_id uuid;
  v_uid uuid := auth.uid();
  v_name text := nullif(trim(p_display_name), '');
begin
  if v_uid is null then
    raise exception 'Authentication required (anonymous or account session)';
  end if;

  if v_name is null then
    v_name := 'Gość';
  end if;

  select t.id into v_trip_id
  from public.trips t
  where upper(t.invite_code) = upper(trim(p_code))
  limit 1;

  if v_trip_id is null then
    raise exception 'Trip not found for invite code';
  end if;

  select p.id into v_participant_id
  from public.participants p
  where p.trip_id = v_trip_id and p.user_id = v_uid
  limit 1;

  if v_participant_id is null then
    insert into public.participants (trip_id, user_id, display_name, role)
    values (v_trip_id, v_uid, v_name, 'member')
    returning id into v_participant_id;
  end if;

  return query select v_trip_id, v_participant_id;
end;
$$;

create or replace function public.reset_trip_invite_code(p_trip_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  v_i integer;
  v_attempt integer := 0;
begin
  if not public.is_trip_owner(p_trip_id) then
    raise exception 'Only the trip owner can reset the invite code';
  end if;

  loop
    v_code := '';
    for v_i in 1..6 loop
      v_code := v_code || substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1);
    end loop;

    exit when not exists (
      select 1 from public.trips where upper(invite_code) = v_code
    );

    v_attempt := v_attempt + 1;
    if v_attempt > 20 then
      raise exception 'Could not generate unique invite code';
    end if;
  end loop;

  update public.trips
  set invite_code = v_code
  where id = p_trip_id;

  return v_code;
end;
$$;

create or replace function public.remove_trip_participant(
  p_trip_id uuid,
  p_participant_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
begin
  if not public.is_trip_owner(p_trip_id) then
    raise exception 'Only the trip owner can remove participants';
  end if;

  select role into v_role
  from public.participants
  where id = p_participant_id and trip_id = p_trip_id;

  if v_role is null then
    return;
  end if;

  if v_role = 'owner' then
    raise exception 'Cannot remove the trip owner';
  end if;

  delete from public.participants
  where id = p_participant_id and trip_id = p_trip_id;
end;
$$;

grant execute on function public.lookup_trip_by_invite_code(text) to anon, authenticated;
grant execute on function public.join_trip_by_invite_code(text, text) to authenticated;
grant execute on function public.reset_trip_invite_code(uuid) to authenticated;
grant execute on function public.remove_trip_participant(uuid, uuid) to authenticated;

-- 5. Strict RLS Policies
-- TRIPS
create policy "trips_select_member" on public.trips
  for select using (public.is_trip_member(id));

create policy "trips_insert_account" on public.trips
  for insert with check (public.is_full_account() and owner_id = auth.uid());

create policy "trips_update_owner" on public.trips
  for update using (public.is_trip_owner(id)) with check (public.is_trip_owner(id));

create policy "trips_delete_owner" on public.trips
  for delete using (public.is_trip_owner(id));

-- PARTICIPANTS
create policy "participants_select_member" on public.participants
  for select using (public.is_trip_member(trip_id));

create policy "participants_insert_owner_self" on public.participants
  for insert with check (
    user_id = auth.uid()
    and (public.is_trip_owner(trip_id) or exists (
      select 1 from public.trips t where t.id = trip_id and t.owner_id = auth.uid()
    ))
  );

create policy "participants_update_self_or_owner" on public.participants
  for update using (
    user_id = auth.uid() or public.is_trip_owner(trip_id)
  ) with check (
    user_id = auth.uid() or public.is_trip_owner(trip_id)
  );

create policy "participants_delete_owner_or_self" on public.participants
  for delete using (
    (public.is_trip_owner(trip_id) and role <> 'owner')
    or (user_id = auth.uid() and role <> 'owner')
  );

-- DIRECT TRIP MODULE TABLES (all members collaborate)
create policy "schedule_items_member" on public.schedule_items
  for all using (public.is_trip_member(trip_id)) with check (public.is_trip_member(trip_id));

create policy "expenses_member" on public.expenses
  for all using (public.is_trip_member(trip_id)) with check (public.is_trip_member(trip_id));

create policy "expense_splits_member" on public.expense_splits
  for all using (
    exists (
      select 1 from public.expenses e
      where e.id = expense_id and public.is_trip_member(e.trip_id)
    )
  ) with check (
    exists (
      select 1 from public.expenses e
      where e.id = expense_id and public.is_trip_member(e.trip_id)
    )
  );

create policy "settlements_member" on public.settlements
  for all using (public.is_trip_member(trip_id)) with check (public.is_trip_member(trip_id));

create policy "polls_member" on public.polls
  for all using (public.is_trip_member(trip_id)) with check (public.is_trip_member(trip_id));

create policy "poll_options_member" on public.poll_options
  for all using (
    exists (
      select 1 from public.polls p
      where p.id = poll_id and public.is_trip_member(p.trip_id)
    )
  ) with check (
    exists (
      select 1 from public.polls p
      where p.id = poll_id and public.is_trip_member(p.trip_id)
    )
  );

create policy "poll_votes_member" on public.poll_votes
  for all using (
    exists (
      select 1 from public.polls p
      where p.id = poll_id and public.is_trip_member(p.trip_id)
    )
  ) with check (
    exists (
      select 1 from public.polls p
      where p.id = poll_id and public.is_trip_member(p.trip_id)
    )
  );

create policy "checklist_lists_member" on public.checklist_lists
  for all using (public.is_trip_member(trip_id)) with check (public.is_trip_member(trip_id));

create policy "checklist_items_member" on public.checklist_items
  for all using (public.is_trip_member(trip_id)) with check (public.is_trip_member(trip_id));

create policy "custom_tables_member" on public.custom_tables
  for all using (public.is_trip_member(trip_id)) with check (public.is_trip_member(trip_id));

create policy "custom_table_columns_member" on public.custom_table_columns
  for all using (
    exists (
      select 1 from public.custom_tables t
      where t.id = table_id and public.is_trip_member(t.trip_id)
    )
  ) with check (
    exists (
      select 1 from public.custom_tables t
      where t.id = table_id and public.is_trip_member(t.trip_id)
    )
  );

create policy "custom_table_rows_member" on public.custom_table_rows
  for all using (
    exists (
      select 1 from public.custom_tables t
      where t.id = table_id and public.is_trip_member(t.trip_id)
    )
  ) with check (
    exists (
      select 1 from public.custom_tables t
      where t.id = table_id and public.is_trip_member(t.trip_id)
    )
  );

create policy "notes_member" on public.notes
  for all using (public.is_trip_member(trip_id)) with check (public.is_trip_member(trip_id));
