import type {
  ChecklistItem,
  ChecklistList,
  CurrencyCode,
  CustomColumnType,
  CustomTable,
  CustomTableColumn,
  CustomTableRow,
  Expense,
  Note,
  Participant,
  Poll,
  ScheduleItem,
  Settlement,
  SplitType,
  Trip,
  TripBundle,
} from "@/types/trip";
import { createMazurySeed } from "@/lib/repository/seedData";
import { generateId, generateInviteCode } from "@/lib/format";
import { buildEqualSplits } from "@/lib/expenses/simplifyDebts";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  ensureGuestSession,
  getCurrentUser,
  type AppUser,
} from "@/lib/auth/authService";

export const DEMO_TRIP_ID = "mazury-2026-demo";

const STORAGE_KEY = "planer-wyjazdowy:bundles:v2";
const SESSION_KEY_PREFIX = "planer-wyjazdowy:participant:";

export type TripAccessResult =
  | { status: "ok"; bundle: TripBundle; isOwner: boolean; isDemo: boolean }
  | { status: "forbidden" }
  | { status: "not_found" };

export interface TripInvitePreview {
  id: string;
  title: string;
  start_date: string;
  end_date: string;
  currency: CurrencyCode;
  invite_code: string;
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function readLocalBundles(): Record<string, TripBundle> {
  if (!isBrowser()) return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, TripBundle>;
  } catch {
    return {};
  }
}

function writeLocalBundles(bundles: Record<string, TripBundle>) {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bundles));
}

export function getStoredParticipantId(tripId: string): string | null {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(`${SESSION_KEY_PREFIX}${tripId}`);
}

export function setStoredParticipantId(tripId: string, participantId: string) {
  if (!isBrowser()) return;
  window.localStorage.setItem(`${SESSION_KEY_PREFIX}${tripId}`, participantId);
}

export function isDemoMode(): boolean {
  return !isSupabaseConfigured();
}

export function isDemoTripId(tripId: string): boolean {
  return tripId === DEMO_TRIP_ID;
}

export function ensureDemoTrip(): TripBundle {
  const bundles = readLocalBundles();
  if (bundles[DEMO_TRIP_ID]) {
    return bundles[DEMO_TRIP_ID];
  }
  const seed = createMazurySeed();
  seed.trip.id = DEMO_TRIP_ID;
  seed.trip.invite_code = "DEMO26";
  for (const p of seed.participants) p.trip_id = DEMO_TRIP_ID;
  for (const s of seed.schedule) s.trip_id = DEMO_TRIP_ID;
  for (const e of seed.expenses) e.trip_id = DEMO_TRIP_ID;
  for (const st of seed.settlements) st.trip_id = DEMO_TRIP_ID;
  for (const poll of seed.polls) poll.trip_id = DEMO_TRIP_ID;
  for (const l of seed.checklistLists) l.trip_id = DEMO_TRIP_ID;
  for (const i of seed.checklistItems) i.trip_id = DEMO_TRIP_ID;
  for (const t of seed.tables) t.trip_id = DEMO_TRIP_ID;
  for (const n of seed.notes) n.trip_id = DEMO_TRIP_ID;
  bundles[DEMO_TRIP_ID] = seed;
  writeLocalBundles(bundles);
  return seed;
}

export function migrateLocalGuestTripsToUser(guestId: string, newUserId: string) {
  const bundles = readLocalBundles();
  let changed = false;
  for (const bundle of Object.values(bundles)) {
    if (bundle.trip.id === DEMO_TRIP_ID) continue;
    for (const p of bundle.participants) {
      if (p.user_id === guestId) {
        p.user_id = newUserId;
        changed = true;
      }
    }
  }
  if (changed) writeLocalBundles(bundles);
}

function isUserMemberOfLocalBundle(bundle: TripBundle, user: AppUser | null): boolean {
  if (!user) return false;
  if (bundle.trip.owner_id === user.id) return true;
  return bundle.participants.some((p) => p.user_id === user.id);
}

function isUserOwnerOfBundle(bundle: TripBundle, user: AppUser | null): boolean {
  if (!user || user.isAnonymous) return false;
  if (bundle.trip.owner_id === user.id) return true;
  return bundle.participants.some((p) => p.user_id === user.id && p.role === "owner");
}

/**
 * Returns ONLY trips that the current user (account or guest session) belongs to.
 * Never returns the demo trip or another user's trips.
 */
export async function listMyTrips(userOverride?: AppUser | null): Promise<Trip[]> {
  const user = userOverride !== undefined ? userOverride : await getCurrentUser();
  if (!user) return [];

  const supabase = getSupabaseClient();
  if (supabase) {
    // RLS already filters `trips` to rows where `is_trip_member(id)` is true
    const { data, error } = await supabase
      .from("trips")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) return data as Trip[];
    return [];
  }

  const bundles = readLocalBundles();
  return Object.values(bundles)
    .filter((b) => b.trip.id !== DEMO_TRIP_ID && isUserMemberOfLocalBundle(b, user))
    .map((b) => b.trip)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function findTripByInviteCode(
  code: string
): Promise<TripInvitePreview | null> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.rpc("lookup_trip_by_invite_code", {
      p_code: normalized,
    });
    if (!error && Array.isArray(data) && data.length > 0) {
      return data[0] as TripInvitePreview;
    }
    return null;
  }

  const bundles = readLocalBundles();
  if (normalized === "DEMO26") {
    const demo = ensureDemoTrip();
    return {
      id: demo.trip.id,
      title: demo.trip.title,
      start_date: demo.trip.start_date,
      end_date: demo.trip.end_date,
      currency: demo.trip.currency,
      invite_code: demo.trip.invite_code,
    };
  }
  const match = Object.values(bundles).find(
    (b) => b.trip.id !== DEMO_TRIP_ID && b.trip.invite_code.toUpperCase() === normalized
  );
  if (!match) return null;
  return {
    id: match.trip.id,
    title: match.trip.title,
    start_date: match.trip.start_date,
    end_date: match.trip.end_date,
    currency: match.trip.currency,
    invite_code: match.trip.invite_code,
  };
}

export async function createTrip(input: {
  title: string;
  description?: string;
  start_date: string;
  end_date: string;
  currency: CurrencyCode;
  creator_name: string;
}): Promise<{ trip: Trip; participant: Participant }> {
  const user = await getCurrentUser();
  if (!user || user.isAnonymous) {
    throw new Error("Musisz się zalogować, aby utworzyć nowy wyjazd.");
  }

  const now = new Date().toISOString();
  const trip: Trip = {
    id: generateId(),
    title: input.title.trim(),
    description: (input.description ?? "").trim(),
    start_date: input.start_date,
    end_date: input.end_date,
    currency: input.currency,
    invite_code: generateInviteCode(6),
    owner_id: user.id,
    created_at: now,
  };
  const participant: Participant = {
    id: generateId(),
    trip_id: trip.id,
    user_id: user.id,
    display_name: input.creator_name.trim() || user.displayName || "Organizator",
    guest_token: null,
    role: "owner",
    created_at: now,
  };

  const supabase = getSupabaseClient();
  if (supabase) {
    const { error: tripErr } = await supabase.from("trips").insert(trip);
    if (tripErr) {
      throw new Error(tripErr.message);
    }
    const { error: partErr } = await supabase.from("participants").insert(participant);
    if (partErr) {
      throw new Error(partErr.message);
    }
    await supabase.from("checklist_lists").insert([
      { id: generateId(), trip_id: trip.id, title: "Do zabrania", sort_order: 0 },
      { id: generateId(), trip_id: trip.id, title: "Zakupy", sort_order: 1 },
    ]);
    setStoredParticipantId(trip.id, participant.id);
    return { trip, participant };
  }

  const bundles = readLocalBundles();
  bundles[trip.id] = {
    trip,
    participants: [participant],
    schedule: [],
    expenses: [],
    settlements: [],
    polls: [],
    checklistLists: [
      { id: generateId(), trip_id: trip.id, title: "Do zabrania", sort_order: 0, created_at: now },
      { id: generateId(), trip_id: trip.id, title: "Zakupy", sort_order: 1, created_at: now },
    ],
    checklistItems: [],
    tables: [],
    notes: [],
  };
  writeLocalBundles(bundles);
  setStoredParticipantId(trip.id, participant.id);
  return { trip, participant };
}

export interface UnclaimedParticipant {
  id: string;
  display_name: string;
}

export async function lookupUnclaimedParticipants(
  code: string
): Promise<UnclaimedParticipant[]> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return [];

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.rpc("lookup_unclaimed_participants", {
      p_code: normalized,
    });
    if (!error && Array.isArray(data)) {
      return data as UnclaimedParticipant[];
    }
    return [];
  }

  const bundles = readLocalBundles();
  const target =
    normalized === "DEMO26"
      ? ensureDemoTrip()
      : Object.values(bundles).find(
          (b) =>
            b.trip.id !== DEMO_TRIP_ID &&
            b.trip.invite_code.toUpperCase() === normalized
        );
  if (!target) return [];
  return target.participants
    .filter((p) => !p.user_id && p.role !== "owner")
    .map((p) => ({ id: p.id, display_name: p.display_name }));
}

export async function joinTripByInviteCode(
  code: string,
  displayName: string,
  claimParticipantId?: string | null
): Promise<{ tripId: string; participantId: string }> {
  const normalized = code.trim().toUpperCase();
  const cleanName = displayName.trim() || "Gość";
  const user = await ensureGuestSession();

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.rpc("claim_or_join_trip", {
      p_code: normalized,
      p_participant_id: claimParticipantId ?? null,
      p_display_name: cleanName,
    });
    if (error || !Array.isArray(data) || data.length === 0) {
      throw new Error(error?.message || "Nie udało się dołączyć do wyjazdu.");
    }
    const row = data[0] as { trip_id: string; participant_id: string };
    setStoredParticipantId(row.trip_id, row.participant_id);
    return { tripId: row.trip_id, participantId: row.participant_id };
  }

  const bundles = readLocalBundles();
  if (normalized === "DEMO26") {
    const demo = ensureDemoTrip();
    if (claimParticipantId) {
      const unclaimed = demo.participants.find(
        (p) => p.id === claimParticipantId && !p.user_id && p.role !== "owner"
      );
      if (unclaimed) {
        unclaimed.user_id = user.id;
        bundles[DEMO_TRIP_ID] = demo;
        writeLocalBundles(bundles);
        setStoredParticipantId(demo.trip.id, unclaimed.id);
        return { tripId: demo.trip.id, participantId: unclaimed.id };
      }
    }
    let demoMember = demo.participants.find(
      (p) => p.display_name.toLowerCase() === cleanName.toLowerCase()
    );
    if (!demoMember) {
      demoMember = {
        id: generateId(),
        trip_id: demo.trip.id,
        user_id: user.id,
        display_name: cleanName,
        guest_token: user.isAnonymous ? user.id : null,
        role: "member",
        created_at: new Date().toISOString(),
      };
      demo.participants.push(demoMember);
      bundles[DEMO_TRIP_ID] = demo;
      writeLocalBundles(bundles);
    }
    setStoredParticipantId(demo.trip.id, demoMember.id);
    return { tripId: demo.trip.id, participantId: demoMember.id };
  }
  const bundle = Object.values(bundles).find(
    (b) => b.trip.id !== DEMO_TRIP_ID && b.trip.invite_code.toUpperCase() === normalized
  );
  if (!bundle) {
    throw new Error("Nie znaleziono wyjazdu o takim kodzie.");
  }

  let existing = bundle.participants.find((p) => p.user_id === user.id);
  if (!existing && claimParticipantId) {
    const unclaimed = bundle.participants.find(
      (p) => p.id === claimParticipantId && !p.user_id && p.role !== "owner"
    );
    if (unclaimed) {
      unclaimed.user_id = user.id;
      unclaimed.guest_token = user.isAnonymous ? user.id : null;
      writeLocalBundles(bundles);
      setStoredParticipantId(bundle.trip.id, unclaimed.id);
      return { tripId: bundle.trip.id, participantId: unclaimed.id };
    }
  }
  if (!existing) {
    existing = {
      id: generateId(),
      trip_id: bundle.trip.id,
      user_id: user.id,
      display_name: cleanName,
      guest_token: user.isAnonymous ? user.id : null,
      role: "member",
      created_at: new Date().toISOString(),
    };
    bundle.participants.push(existing);
    writeLocalBundles(bundles);
  }
  setStoredParticipantId(bundle.trip.id, existing.id);
  return { tripId: bundle.trip.id, participantId: existing.id };
}

export async function loadTripAccess(tripId: string): Promise<TripAccessResult> {
  if (isDemoTripId(tripId)) {
    const demo = ensureDemoTrip();
    return { status: "ok", bundle: demo, isOwner: true, isDemo: true };
  }

  const user = await getCurrentUser();
  const supabase = getSupabaseClient();

  if (supabase) {
    if (!user) return { status: "forbidden" };

    const { data: trip, error } = await supabase
      .from("trips")
      .select("*")
      .eq("id", tripId)
      .maybeSingle();

    if (error || !trip) {
      return { status: "forbidden" };
    }

    const [
      participantsRes,
      scheduleRes,
      expensesRes,
      settlementsRes,
      pollsRes,
      listsRes,
      itemsRes,
      tablesRes,
      notesRes,
    ] = await Promise.all([
      supabase.from("participants").select("*").eq("trip_id", tripId).order("created_at"),
      supabase.from("schedule_items").select("*").eq("trip_id", tripId).order("day_date").order("time_slot"),
      supabase.from("expenses").select("*").eq("trip_id", tripId).order("expense_date", { ascending: false }).order("created_at", { ascending: false }),
      supabase.from("settlements").select("*").eq("trip_id", tripId).order("settled_at", { ascending: false }),
      supabase.from("polls").select("*").eq("trip_id", tripId).order("created_at", { ascending: false }),
      supabase.from("checklist_lists").select("*").eq("trip_id", tripId).order("sort_order"),
      supabase.from("checklist_items").select("*").eq("trip_id", tripId).order("sort_order"),
      supabase.from("custom_tables").select("*").eq("trip_id", tripId).order("created_at"),
      supabase.from("notes").select("*").eq("trip_id", tripId).order("is_pinned", { ascending: false }).order("updated_at", { ascending: false }),
    ]);

    const expenseRows = (expensesRes.data ?? []) as Omit<Expense, "splits">[];
    const pollRows = (pollsRes.data ?? []) as Omit<Poll, "options" | "votes">[];
    const tableRows = (tablesRes.data ?? []) as Omit<CustomTable, "columns" | "rows">[];

    const expenseIds = expenseRows.map((e) => e.id);
    const pollIds = pollRows.map((p) => p.id);
    const tableIds = tableRows.map((t) => t.id);

    // Fetch child rows ONLY for parents that actually belong to this trip
    // (avoids full table scans and skips round-trips when sections are empty).
    const [splitsRes, pollOptionsRes, pollVotesRes, colsRes, rowsRes] =
      await Promise.all([
        expenseIds.length > 0
          ? supabase.from("expense_splits").select("*").in("expense_id", expenseIds)
          : Promise.resolve({ data: [] as Expense["splits"] }),
        pollIds.length > 0
          ? supabase.from("poll_options").select("*").in("poll_id", pollIds).order("sort_order")
          : Promise.resolve({ data: [] as Poll["options"] }),
        pollIds.length > 0
          ? supabase.from("poll_votes").select("*").in("poll_id", pollIds)
          : Promise.resolve({ data: [] as Poll["votes"] }),
        tableIds.length > 0
          ? supabase.from("custom_table_columns").select("*").in("table_id", tableIds).order("sort_order")
          : Promise.resolve({ data: [] as CustomTableColumn[] }),
        tableIds.length > 0
          ? supabase.from("custom_table_rows").select("*").in("table_id", tableIds).order("sort_order")
          : Promise.resolve({ data: [] as CustomTableRow[] }),
      ]);

    const allSplits = (splitsRes.data ?? []) as Expense["splits"];
    const expenses: Expense[] = expenseRows.map((e) => ({
      ...e,
      splits: allSplits.filter((s) => s.expense_id === e.id),
    }));

    const allOpts = (pollOptionsRes.data ?? []) as Poll["options"];
    const allVotes = (pollVotesRes.data ?? []) as Poll["votes"];
    const polls: Poll[] = pollRows.map((p) => ({
      ...p,
      options: allOpts.filter((o) => o.poll_id === p.id),
      votes: allVotes.filter((v) => v.poll_id === p.id),
    }));

    const allCols = (colsRes.data ?? []) as CustomTableColumn[];
    const allRows = (rowsRes.data ?? []) as CustomTableRow[];
    const tables: CustomTable[] = tableRows.map((t) => ({
      ...t,
      columns: allCols.filter((c) => c.table_id === t.id),
      rows: allRows.filter((r) => r.table_id === t.id),
    }));

    const bundle: TripBundle = {
      trip: trip as Trip,
      participants: (participantsRes.data ?? []) as Participant[],
      schedule: (scheduleRes.data ?? []) as ScheduleItem[],
      expenses,
      settlements: (settlementsRes.data ?? []) as Settlement[],
      polls,
      checklistLists: (listsRes.data ?? []) as ChecklistList[],
      checklistItems: (itemsRes.data ?? []) as ChecklistItem[],
      tables,
      notes: (notesRes.data ?? []) as Note[],
    };

    return {
      status: "ok",
      bundle,
      isOwner: isUserOwnerOfBundle(bundle, user),
      isDemo: false,
    };
  }

  const bundles = readLocalBundles();
  const bundle = bundles[tripId];
  if (!bundle) return { status: "not_found" };
  if (!isUserMemberOfLocalBundle(bundle, user)) return { status: "forbidden" };

  return {
    status: "ok",
    bundle,
    isOwner: isUserOwnerOfBundle(bundle, user),
    isDemo: false,
  };
}

function mutateLocal(tripId: string, fn: (bundle: TripBundle) => void): TripBundle | null {
  const bundles = readLocalBundles();
  const target = bundles[tripId];
  if (!target) return null;
  fn(target);
  writeLocalBundles(bundles);
  return { ...target };
}

export async function updateTripMeta(
  tripId: string,
  patch: Partial<Pick<Trip, "title" | "description" | "start_date" | "end_date" | "currency">>
) {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase.from("trips").update(patch).eq("id", tripId);
    if (error) throw new Error(error.message);
    return;
  }
  mutateLocal(tripId, (b) => {
    b.trip = { ...b.trip, ...patch };
  });
}

export async function resetInviteCode(tripId: string): Promise<string> {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { data, error } = await supabase.rpc("reset_trip_invite_code", {
      p_trip_id: tripId,
    });
    if (error || !data) {
      throw new Error(error?.message || "Nie udało się zresetować kodu zaproszenia.");
    }
    return data as string;
  }

  const newCode = generateInviteCode(6);
  mutateLocal(tripId, (b) => {
    b.trip = { ...b.trip, invite_code: newCode };
  });
  return newCode;
}

export async function addManualParticipant(
  tripId: string,
  displayName: string
): Promise<Participant> {
  const participant: Participant = {
    id: generateId(),
    trip_id: tripId,
    user_id: null,
    display_name: displayName.trim(),
    guest_token: null,
    role: "member",
    created_at: new Date().toISOString(),
  };
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase.from("participants").insert(participant);
    throwIfError(error, "addManualParticipant");
    return participant;
  }
  mutateLocal(tripId, (b) => {
    b.participants.push(participant);
  });
  return participant;
}

export async function renameParticipant(
  tripId: string,
  participantId: string,
  displayName: string
) {
  const cleanName = displayName.trim();
  if (!cleanName) return;
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase
      .from("participants")
      .update({ display_name: cleanName })
      .eq("id", participantId);
    throwIfError(error, "renameParticipant");
    return;
  }
  mutateLocal(tripId, (b) => {
    const target = b.participants.find((p) => p.id === participantId);
    if (target) target.display_name = cleanName;
  });
}

export async function removeParticipant(tripId: string, participantId: string) {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase.rpc("remove_trip_participant", {
      p_trip_id: tripId,
      p_participant_id: participantId,
    });
    if (error) throw new Error(error.message);
    return;
  }
  mutateLocal(tripId, (b) => {
    const target = b.participants.find((p) => p.id === participantId);
    if (!target || target.role === "owner") return;
    b.participants = b.participants.filter((p) => p.id !== participantId);
  });
}

export async function deleteTrip(tripId: string) {
  if (isDemoTripId(tripId)) return;
  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from("trips").delete().eq("id", tripId);
    if (error) throw new Error(error.message);
    return;
  }
  const bundles = readLocalBundles();
  delete bundles[tripId];
  writeLocalBundles(bundles);
}

/* ---------- SCHEDULE ---------- */

export async function saveScheduleItem(
  tripId: string,
  item: Omit<ScheduleItem, "id" | "trip_id" | "created_at" | "sort_order"> & { id?: string }
) {
  const now = new Date().toISOString();
  const record: ScheduleItem = {
    id: item.id ?? generateId(),
    trip_id: tripId,
    day_date: item.day_date,
    time_slot: item.time_slot,
    title: item.title.trim(),
    location: item.location.trim(),
    notes: item.notes.trim(),
    sort_order: 0,
    created_by: item.created_by,
    created_at: now,
  };
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    if (item.id) {
      await supabase.from("schedule_items").update({
        day_date: record.day_date,
        time_slot: record.time_slot,
        title: record.title,
        location: record.location,
        notes: record.notes,
      }).eq("id", item.id);
    } else {
      await supabase.from("schedule_items").insert(record);
    }
    return;
  }
  mutateLocal(tripId, (b) => {
    const idx = b.schedule.findIndex((s) => s.id === record.id);
    if (idx >= 0) b.schedule[idx] = { ...b.schedule[idx], ...record };
    else b.schedule.push(record);
    b.schedule.sort((a, c) =>
      a.day_date === c.day_date
        ? a.time_slot.localeCompare(c.time_slot)
        : a.day_date.localeCompare(c.day_date)
    );
  });
}

export async function deleteScheduleItem(tripId: string, id: string) {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    await supabase.from("schedule_items").delete().eq("id", id);
    return;
  }
  mutateLocal(tripId, (b) => {
    b.schedule = b.schedule.filter((s) => s.id !== id);
  });
}

/* ---------- EXPENSES & SETTLEMENTS ---------- */

export async function addExpense(
  tripId: string,
  input: {
    title: string;
    amount_cents: number;
    paid_by: string;
    split_type: SplitType;
    expense_date: string;
    participant_ids: string[];
    custom_splits?: { participant_id: string; amount_cents: number }[];
  }
) {
  const id = generateId();
  const now = new Date().toISOString();
  const rawSplits =
    input.split_type === "custom" && input.custom_splits
      ? input.custom_splits
      : buildEqualSplits(input.amount_cents, input.participant_ids);

  const splits = rawSplits.map((s) => ({
    id: generateId(),
    expense_id: id,
    participant_id: s.participant_id,
    amount_cents: s.amount_cents,
  }));

  const expense: Expense = {
    id,
    trip_id: tripId,
    title: input.title.trim(),
    amount_cents: input.amount_cents,
    paid_by: input.paid_by,
    split_type: input.split_type,
    expense_date: input.expense_date,
    created_at: now,
    splits,
  };

  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error: expErr } = await supabase.from("expenses").insert({
      id: expense.id,
      trip_id: tripId,
      title: expense.title,
      amount_cents: expense.amount_cents,
      paid_by: expense.paid_by,
      split_type: expense.split_type,
      expense_date: expense.expense_date,
      created_at: expense.created_at,
    });
    throwIfError(expErr, "addExpense");
    if (splits.length > 0) {
      const { error: splitsErr } = await supabase.from("expense_splits").insert(splits);
      throwIfError(splitsErr, "addExpense.splits");
    }
    return;
  }

  mutateLocal(tripId, (b) => {
    b.expenses.unshift(expense);
  });
}

export async function updateExpense(
  tripId: string,
  expenseId: string,
  input: {
    title: string;
    amount_cents: number;
    paid_by: string;
    split_type: SplitType;
    expense_date: string;
    participant_ids: string[];
    custom_splits?: { participant_id: string; amount_cents: number }[];
  }
) {
  const rawSplits =
    input.split_type === "custom" && input.custom_splits
      ? input.custom_splits
      : buildEqualSplits(input.amount_cents, input.participant_ids);

  const splits = rawSplits.map((s) => ({
    id: generateId(),
    expense_id: expenseId,
    participant_id: s.participant_id,
    amount_cents: s.amount_cents,
  }));

  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error: expErr } = await supabase
      .from("expenses")
      .update({
        title: input.title.trim(),
        amount_cents: input.amount_cents,
        paid_by: input.paid_by,
        split_type: input.split_type,
        expense_date: input.expense_date,
      })
      .eq("id", expenseId);
    throwIfError(expErr, "updateExpense");
    const { error: delErr } = await supabase
      .from("expense_splits")
      .delete()
      .eq("expense_id", expenseId);
    throwIfError(delErr, "updateExpense.deleteSplits");
    if (splits.length > 0) {
      const { error: insErr } = await supabase.from("expense_splits").insert(splits);
      throwIfError(insErr, "updateExpense.insertSplits");
    }
    return;
  }

  mutateLocal(tripId, (b) => {
    const idx = b.expenses.findIndex((e) => e.id === expenseId);
    if (idx < 0) return;
    b.expenses[idx] = {
      ...b.expenses[idx],
      title: input.title.trim(),
      amount_cents: input.amount_cents,
      paid_by: input.paid_by,
      split_type: input.split_type,
      expense_date: input.expense_date,
      splits,
    };
  });
}

export async function deleteExpense(tripId: string, expenseId: string) {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase.from("expenses").delete().eq("id", expenseId);
    throwIfError(error, "deleteExpense");
    return;
  }
  mutateLocal(tripId, (b) => {
    b.expenses = b.expenses.filter((e) => e.id !== expenseId);
  });
}

export async function recordSettlement(
  tripId: string,
  fromParticipantId: string,
  toParticipantId: string,
  amountCents: number
) {
  const settlement: Settlement = {
    id: generateId(),
    trip_id: tripId,
    from_participant_id: fromParticipantId,
    to_participant_id: toParticipantId,
    amount_cents: amountCents,
    settled_at: new Date().toISOString(),
  };
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase.from("settlements").insert(settlement);
    throwIfError(error, "recordSettlement");
    return;
  }
  mutateLocal(tripId, (b) => {
    b.settlements.unshift(settlement);
  });
}

export async function deleteSettlement(tripId: string, settlementId: string) {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase
      .from("settlements")
      .delete()
      .eq("id", settlementId);
    throwIfError(error, "deleteSettlement");
    return;
  }
  mutateLocal(tripId, (b) => {
    b.settlements = b.settlements.filter((s) => s.id !== settlementId);
  });
}

export async function clearTripSettlements(tripId: string) {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase
      .from("settlements")
      .delete()
      .eq("trip_id", tripId);
    throwIfError(error, "clearTripSettlements");
    return;
  }
  mutateLocal(tripId, (b) => {
    b.settlements = [];
  });
}

/* ---------- POLLS ---------- */

export async function createPoll(
  tripId: string,
  input: {
    question: string;
    allow_multiple: boolean;
    options: string[];
    created_by: string | null;
  }
) {
  const id = generateId();
  const now = new Date().toISOString();
  const poll: Poll = {
    id,
    trip_id: tripId,
    question: input.question.trim(),
    allow_multiple: input.allow_multiple,
    is_closed: false,
    created_by: input.created_by,
    created_at: now,
    options: input.options
      .map((l) => l.trim())
      .filter(Boolean)
      .map((label, idx) => ({
        id: generateId(),
        poll_id: id,
        label,
        sort_order: idx,
      })),
    votes: [],
  };

  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    await supabase.from("polls").insert({
      id: poll.id,
      trip_id: tripId,
      question: poll.question,
      allow_multiple: poll.allow_multiple,
      is_closed: false,
      created_by: poll.created_by,
      created_at: now,
    });
    if (poll.options.length > 0) {
      await supabase.from("poll_options").insert(poll.options);
    }
    return;
  }
  mutateLocal(tripId, (b) => {
    b.polls.unshift(poll);
  });
}

export async function togglePollVote(
  tripId: string,
  pollId: string,
  optionId: string,
  participantId: string,
  allowMultiple: boolean
) {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    if (!allowMultiple) {
      await supabase
        .from("poll_votes")
        .delete()
        .eq("poll_id", pollId)
        .eq("participant_id", participantId);
    }
    const { data: existing } = await supabase
      .from("poll_votes")
      .select("id")
      .eq("option_id", optionId)
      .eq("participant_id", participantId)
      .maybeSingle();
    if (existing) {
      if (allowMultiple) {
        await supabase.from("poll_votes").delete().eq("id", existing.id);
      }
    } else {
      await supabase.from("poll_votes").insert({
        id: generateId(),
        poll_id: pollId,
        option_id: optionId,
        participant_id: participantId,
      });
    }
    return;
  }

  mutateLocal(tripId, (b) => {
    const poll = b.polls.find((p) => p.id === pollId);
    if (!poll || poll.is_closed) return;
    const already = poll.votes.find(
      (v) => v.option_id === optionId && v.participant_id === participantId
    );
    if (already) {
      poll.votes = poll.votes.filter((v) => v.id !== already.id);
      return;
    }
    if (!allowMultiple) {
      poll.votes = poll.votes.filter((v) => v.participant_id !== participantId);
    }
    poll.votes.push({
      id: generateId(),
      poll_id: pollId,
      option_id: optionId,
      participant_id: participantId,
      created_at: new Date().toISOString(),
    });
  });
}

export async function togglePollClosed(tripId: string, pollId: string, isClosed: boolean) {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    await supabase.from("polls").update({ is_closed: isClosed }).eq("id", pollId);
    return;
  }
  mutateLocal(tripId, (b) => {
    const poll = b.polls.find((p) => p.id === pollId);
    if (poll) poll.is_closed = isClosed;
  });
}

export async function deletePoll(tripId: string, pollId: string) {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    await supabase.from("polls").delete().eq("id", pollId);
    return;
  }
  mutateLocal(tripId, (b) => {
    b.polls = b.polls.filter((p) => p.id !== pollId);
  });
}

function nextSortOrder(): number {
  // Fits comfortably inside PostgreSQL int4 (max 2,147,483,647) for ~68 years from 2023.
  return Math.max(0, Math.floor((Date.now() - 1_700_000_000_000) / 1000));
}

function throwIfError(error: { message: string } | null, context: string) {
  if (error) {
    console.error(`[Supabase:${context}]`, error);
    throw new Error(error.message);
  }
}

/* ---------- CHECKLISTS ---------- */

export async function createChecklistList(tripId: string, title: string): Promise<ChecklistList> {
  const list: ChecklistList = {
    id: generateId(),
    trip_id: tripId,
    title: title.trim(),
    sort_order: nextSortOrder(),
    created_at: new Date().toISOString(),
  };
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase.from("checklist_lists").insert(list);
    throwIfError(error, "createChecklistList");
    return list;
  }
  mutateLocal(tripId, (b) => {
    b.checklistLists.push(list);
  });
  return list;
}

export async function deleteChecklistList(tripId: string, listId: string) {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase.from("checklist_lists").delete().eq("id", listId);
    throwIfError(error, "deleteChecklistList");
    return;
  }
  mutateLocal(tripId, (b) => {
    b.checklistLists = b.checklistLists.filter((l) => l.id !== listId);
    b.checklistItems = b.checklistItems.filter((i) => i.list_id !== listId);
  });
}

export async function addChecklistItem(
  tripId: string,
  listId: string,
  label: string,
  assigneeId: string | null = null
) {
  const item: ChecklistItem = {
    id: generateId(),
    list_id: listId,
    trip_id: tripId,
    label: label.trim(),
    is_done: false,
    assignee_id: assigneeId,
    sort_order: nextSortOrder(),
    created_at: new Date().toISOString(),
  };
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase.from("checklist_items").insert(item);
    throwIfError(error, "addChecklistItem");
    return;
  }
  mutateLocal(tripId, (b) => {
    b.checklistItems.unshift(item);
  });
}

export async function toggleChecklistItem(tripId: string, itemId: string, isDone: boolean) {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase.from("checklist_items").update({ is_done: isDone }).eq("id", itemId);
    throwIfError(error, "toggleChecklistItem");
    return;
  }
  mutateLocal(tripId, (b) => {
    const it = b.checklistItems.find((i) => i.id === itemId);
    if (it) it.is_done = isDone;
  });
}

export async function assignChecklistItem(tripId: string, itemId: string, assigneeId: string | null) {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase.from("checklist_items").update({ assignee_id: assigneeId }).eq("id", itemId);
    throwIfError(error, "assignChecklistItem");
    return;
  }
  mutateLocal(tripId, (b) => {
    const it = b.checklistItems.find((i) => i.id === itemId);
    if (it) it.assignee_id = assigneeId;
  });
}

export async function deleteChecklistItem(tripId: string, itemId: string) {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase.from("checklist_items").delete().eq("id", itemId);
    throwIfError(error, "deleteChecklistItem");
    return;
  }
  mutateLocal(tripId, (b) => {
    b.checklistItems = b.checklistItems.filter((i) => i.id !== itemId);
  });
}

/* ---------- CUSTOM MINI-TABLES ---------- */

export async function createCustomTable(tripId: string, title: string): Promise<CustomTable> {
  const id = generateId();
  const now = new Date().toISOString();
  const col1: CustomTableColumn = { id: generateId(), table_id: id, title: "Osoba", col_type: "person", sort_order: 0 };
  const col2: CustomTableColumn = { id: generateId(), table_id: id, title: "Pozycja", col_type: "text", sort_order: 1 };
  const col3: CustomTableColumn = { id: generateId(), table_id: id, title: "Gotowe", col_type: "checkbox", sort_order: 2 };
  const table: CustomTable = {
    id,
    trip_id: tripId,
    title: title.trim(),
    created_at: now,
    columns: [col1, col2, col3],
    rows: [],
  };
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error: tableErr } = await supabase.from("custom_tables").insert({ id, trip_id: tripId, title: table.title, created_at: now });
    throwIfError(tableErr, "createCustomTable");
    const { error: colsErr } = await supabase.from("custom_table_columns").insert(table.columns);
    throwIfError(colsErr, "createCustomTable.columns");
    return table;
  }
  mutateLocal(tripId, (b) => {
    b.tables.push(table);
  });
  return table;
}

export async function deleteCustomTable(tripId: string, tableId: string) {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase.from("custom_tables").delete().eq("id", tableId);
    throwIfError(error, "deleteCustomTable");
    return;
  }
  mutateLocal(tripId, (b) => {
    b.tables = b.tables.filter((t) => t.id !== tableId);
  });
}

export async function addTableColumn(
  tripId: string,
  tableId: string,
  title: string,
  colType: CustomColumnType
) {
  const col: CustomTableColumn = {
    id: generateId(),
    table_id: tableId,
    title: title.trim(),
    col_type: colType,
    sort_order: nextSortOrder(),
  };
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase.from("custom_table_columns").insert(col);
    throwIfError(error, "addTableColumn");
    return;
  }
  mutateLocal(tripId, (b) => {
    const t = b.tables.find((x) => x.id === tableId);
    if (t) t.columns.push(col);
  });
}

export async function deleteTableColumn(tripId: string, tableId: string, colId: string) {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase.from("custom_table_columns").delete().eq("id", colId);
    throwIfError(error, "deleteTableColumn");
    return;
  }
  mutateLocal(tripId, (b) => {
    const t = b.tables.find((x) => x.id === tableId);
    if (!t) return;
    t.columns = t.columns.filter((c) => c.id !== colId);
    t.rows = t.rows.map((r) => {
      const next = { ...r.cells };
      delete next[colId];
      return { ...r, cells: next };
    });
  });
}

export async function addTableRow(tripId: string, tableId: string) {
  const row: CustomTableRow = {
    id: generateId(),
    table_id: tableId,
    cells: {},
    sort_order: nextSortOrder(),
  };
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase.from("custom_table_rows").insert(row);
    throwIfError(error, "addTableRow");
    return;
  }
  mutateLocal(tripId, (b) => {
    const t = b.tables.find((x) => x.id === tableId);
    if (t) t.rows.push(row);
  });
}

export async function updateTableCell(
  tripId: string,
  tableId: string,
  rowId: string,
  colId: string,
  value: string | boolean | null
) {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { data, error: fetchErr } = await supabase
      .from("custom_table_rows")
      .select("cells")
      .eq("id", rowId)
      .maybeSingle();
    throwIfError(fetchErr, "updateTableCell.fetch");
    const cells = { ...((data?.cells as Record<string, string | boolean | null>) ?? {}), [colId]: value };
    const { error } = await supabase.from("custom_table_rows").update({ cells }).eq("id", rowId);
    throwIfError(error, "updateTableCell");
    return;
  }
  mutateLocal(tripId, (b) => {
    const t = b.tables.find((x) => x.id === tableId);
    const r = t?.rows.find((x) => x.id === rowId);
    if (r) r.cells = { ...r.cells, [colId]: value };
  });
}

export async function deleteTableRow(tripId: string, tableId: string, rowId: string) {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    const { error } = await supabase.from("custom_table_rows").delete().eq("id", rowId);
    throwIfError(error, "deleteTableRow");
    return;
  }
  mutateLocal(tripId, (b) => {
    const t = b.tables.find((x) => x.id === tableId);
    if (t) t.rows = t.rows.filter((r) => r.id !== rowId);
  });
}

/* ---------- NOTES ---------- */

export async function saveNote(
  tripId: string,
  input: { id?: string; title: string; content: string; is_pinned: boolean; author_id: string | null }
) {
  const now = new Date().toISOString();
  const note: Note = {
    id: input.id ?? generateId(),
    trip_id: tripId,
    title: input.title.trim() || "Bez tytułu",
    content: input.content,
    is_pinned: input.is_pinned,
    author_id: input.author_id,
    updated_at: now,
    created_at: now,
  };
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    if (input.id) {
      await supabase.from("notes").update({
        title: note.title,
        content: note.content,
        is_pinned: note.is_pinned,
        updated_at: now,
      }).eq("id", input.id);
    } else {
      await supabase.from("notes").insert(note);
    }
    return;
  }
  mutateLocal(tripId, (b) => {
    const idx = b.notes.findIndex((n) => n.id === note.id);
    if (idx >= 0) {
      b.notes[idx] = { ...b.notes[idx], title: note.title, content: note.content, is_pinned: note.is_pinned, updated_at: now };
    } else {
      b.notes.unshift(note);
    }
    b.notes.sort((a, c) =>
      a.is_pinned === c.is_pinned
        ? c.updated_at.localeCompare(a.updated_at)
        : a.is_pinned
          ? -1
          : 1
    );
  });
}

export async function deleteNote(tripId: string, noteId: string) {
  const supabase = getSupabaseClient();
  if (supabase && !isDemoTripId(tripId)) {
    await supabase.from("notes").delete().eq("id", noteId);
    return;
  }
  mutateLocal(tripId, (b) => {
    b.notes = b.notes.filter((n) => n.id !== noteId);
  });
}
