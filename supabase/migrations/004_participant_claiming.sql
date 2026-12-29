-- Planer Wyjazdowy — Migration 004: Manual placeholder participants & claiming
-- Placeholder participants are rows in public.participants with user_id IS NULL.
-- Fixes PL/pgSQL ambiguity with RETURNS TABLE(trip_id, participant_id) by aliasing table columns.

-- 1. Allow the trip owner to add manual placeholder participants (user_id IS NULL)
drop policy if exists "participants_insert_owner_self" on public.participants;
drop policy if exists "participants_insert_owner_or_placeholder" on public.participants;

create policy "participants_insert_owner_or_placeholder" on public.participants
  for insert with check (
    (
      user_id = auth.uid()
      and exists (
        select 1 from public.trips t
        where t.id = trip_id and t.owner_id = auth.uid()
      )
    )
    or (
      user_id is null
      and role = 'member'
      and public.is_trip_owner(trip_id)
    )
  );

-- 2. Public (invite-code-scoped) lookup of unclaimed placeholder names ONLY
create or replace function public.lookup_unclaimed_participants(p_code text)
returns table (
  id uuid,
  display_name text
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.display_name
  from public.participants p
  join public.trips t on t.id = p.trip_id
  where upper(t.invite_code) = upper(trim(p_code))
    and p.user_id is null
    and p.role <> 'owner'
  order by p.created_at asc;
$$;

-- 3. Claim an existing unclaimed placeholder OR join as a brand new participant
create or replace function public.claim_or_join_trip(
  p_code text,
  p_participant_id uuid default null,
  p_display_name text default null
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
  v_existing_id uuid;
  v_claimed_id uuid;
  v_uid uuid := auth.uid();
  v_name text := nullif(trim(coalesce(p_display_name, '')), '');
begin
  if v_uid is null then
    raise exception 'Authentication required (anonymous or account session)';
  end if;

  select t.id into v_trip_id
  from public.trips as t
  where upper(t.invite_code) = upper(trim(p_code))
  limit 1;

  if v_trip_id is null then
    raise exception 'Trip not found for invite code';
  end if;

  -- Idempotent: if this user already belongs to the trip, return their row
  select p.id into v_existing_id
  from public.participants as p
  where p.trip_id = v_trip_id and p.user_id = v_uid
  limit 1;

  if v_existing_id is not null then
    return query select v_trip_id, v_existing_id;
    return;
  end if;

  -- Attempt to claim the chosen unclaimed placeholder row
  if p_participant_id is not null then
    update public.participants as p
    set user_id = v_uid
    where p.id = p_participant_id
      and p.trip_id = v_trip_id
      and p.user_id is null
      and p.role <> 'owner'
    returning p.id into v_claimed_id;

    if v_claimed_id is not null then
      return query select v_trip_id, v_claimed_id;
      return;
    end if;
  end if;

  -- Fallback: create a new participant row
  if v_name is null then
    v_name := 'Gość';
  end if;

  insert into public.participants as p (trip_id, user_id, display_name, role)
  values (v_trip_id, v_uid, v_name, 'member')
  returning p.id into v_claimed_id;

  return query select v_trip_id, v_claimed_id;
end;
$$;

grant execute on function public.lookup_unclaimed_participants(text) to anon, authenticated;
grant execute on function public.claim_or_join_trip(text, uuid, text) to authenticated;
