-- Planer Wyjazdowy — Migration 003: Explicit table grants for Supabase roles
-- Fixes: "permission denied for table trips" (PostgreSQL 42501)
-- Row Level Security policies from 002_auth_rls.sql remain strictly enforced.

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on table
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
  public.notes
to authenticated;

grant usage, select on all sequences in schema public to authenticated;

-- Allow lookup/join RPCs to be executed by the intended roles
grant execute on function public.lookup_trip_by_invite_code(text) to anon, authenticated;
grant execute on function public.join_trip_by_invite_code(text, text) to authenticated;
grant execute on function public.reset_trip_invite_code(uuid) to authenticated;
grant execute on function public.remove_trip_participant(uuid, uuid) to authenticated;
