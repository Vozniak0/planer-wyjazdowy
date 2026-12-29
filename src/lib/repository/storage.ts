import type { TripBundle } from "@/types/trip";
import { createMazurySeed } from "@/lib/repository/seedData";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export const DEMO_TRIP_ID = "mazury-2026-demo";

const STORAGE_KEY = "planer-wyjazdowy:bundles:v2";
const SESSION_KEY_PREFIX = "planer-wyjazdowy:participant:";

export function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function isDemoMode(): boolean {
  return !isSupabaseConfigured();
}

export function isDemoTripId(tripId: string): boolean {
  return tripId === DEMO_TRIP_ID;
}

export function nextSortOrder(): number {
  // Fits comfortably inside PostgreSQL int4 (max 2,147,483,647) for ~68 years from 2023.
  return Math.max(0, Math.floor((Date.now() - 1_700_000_000_000) / 1000));
}

export function throwIfError(
  error: { message: string } | null,
  context: string
) {
  if (error) {
    console.error(`[Supabase:${context}]`, error);
    throw new Error(error.message);
  }
}

export function readLocalBundles(): Record<string, TripBundle> {
  if (!isBrowser()) return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, TripBundle>;
  } catch {
    return {};
  }
}

export function writeLocalBundles(bundles: Record<string, TripBundle>) {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bundles));
}

export function mutateLocal(
  tripId: string,
  fn: (bundle: TripBundle) => void
): TripBundle | null {
  const bundles = readLocalBundles();
  const target = bundles[tripId];
  if (!target) return null;
  fn(target);
  writeLocalBundles(bundles);
  return { ...target };
}

export function getStoredParticipantId(tripId: string): string | null {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(`${SESSION_KEY_PREFIX}${tripId}`);
}

export function setStoredParticipantId(tripId: string, participantId: string) {
  if (!isBrowser()) return;
  window.localStorage.setItem(`${SESSION_KEY_PREFIX}${tripId}`, participantId);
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
