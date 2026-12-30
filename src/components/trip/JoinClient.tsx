"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Compass, User, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/components/providers/AuthProvider";
import {
  daysUntil,
  formatShortDate,
  pluralDaysPl,
} from "@/lib/format";
import {
  findTripByInviteCode,
  joinTripByInviteCode,
  listMyTrips,
  lookupUnclaimedParticipants,
  type TripInvitePreview,
  type UnclaimedParticipant,
} from "@/lib/repository/tripRepository";

export function JoinClient({ code }: { code: string }) {
  const router = useRouter();
  const { user, loading: authLoading, refreshAuth, isAuthenticated } = useAuth();
  const [trip, setTrip] = useState<TripInvitePreview | null>(null);
  const [unclaimed, setUnclaimed] = useState<UnclaimedParticipant[]>([]);
  const [useNewName, setUseNewName] = useState(false);
  const [loading, setLoading] = useState(true);
  const [nick, setNick] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user?.displayName && !nick) {
      setNick(user.displayName);
    }
  }, [isAuthenticated, user, nick]);

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    void (async () => {
      const [found, myTrips] = await Promise.all([
        findTripByInviteCode(code),
        user ? listMyTrips(user) : Promise.resolve([]),
      ]);
      if (cancelled) return;

      // Guard: if the user already belongs to this trip, skip the join screen completely
      if (found && myTrips.some((t) => t.id === found.id)) {
        router.replace(`/trips/${found.id}`);
        return;
      }

      const freeList = found ? await lookupUnclaimedParticipants(code) : [];
      if (cancelled) return;

      setTrip(found);
      setUnclaimed(freeList);
      setUseNewName(freeList.length === 0);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [code, authLoading, user, router]);

  const handleClaim = async (person: UnclaimedParticipant) => {
    if (!trip) return;
    setError(null);
    setSubmitting(true);
    try {
      const { tripId } = await joinTripByInviteCode(
        trip.invite_code,
        person.display_name,
        person.id
      );
      await refreshAuth();
      router.replace(`/trips/${tripId}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Nie udało się przypisać uczestnika."
      );
      setSubmitting(false);
    }
  };

  const handleJoinNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trip || !nick.trim()) return;
    setError(null);
    setSubmitting(true);
    try {
      const { tripId } = await joinTripByInviteCode(trip.invite_code, nick);
      await refreshAuth();
      router.replace(`/trips/${tripId}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Nie udało się dołączyć do wyjazdu."
      );
      setSubmitting(false);
    }
  };

  const daysLeft = trip ? daysUntil(trip.start_date) : null;

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[var(--bg-canvas)] flex flex-col justify-end">
      {/* Subtle real-trip header above the join bottom sheet (no fake demo stats) */}
      {trip && daysLeft !== null && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none flex-1 flex flex-col items-center justify-center px-7 pb-10 text-center opacity-55"
        >
          <div className="font-mono-num text-[64px] font-bold leading-none text-[var(--text-primary)]">
            {daysLeft >= 0 ? daysLeft : 0}
          </div>
          <div className="text-sm text-[var(--text-secondary)] mt-2.5">
            {daysLeft > 0
              ? `${pluralDaysPl(daysLeft)} do wyjazdu`
              : daysLeft === 0
                ? "wyjazd zaczyna się dziś"
                : "wyjazd już się odbył"}
          </div>
          <div className="font-mono-num text-xs text-[var(--text-secondary)] mt-4">
            {formatShortDate(trip.start_date)} – {formatShortDate(trip.end_date)} · {trip.currency}
          </div>
        </div>
      )}

      {/* Miles-inspired rounded white bottom sheet */}
      <div className="relative z-10 rounded-t-[32px] bg-[var(--surface-card)] px-6 pt-7 pb-[max(2.25rem,env(safe-area-inset-bottom))] shadow-[0_-8px_40px_rgba(24,18,35,0.08)] animate-sheet-in max-h-[82dvh] overflow-y-auto">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-[14px] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]">
          <Compass className="h-6 w-6" strokeWidth={1.85} />
        </div>

        <h1 className="font-display text-[26px] font-semibold tracking-tight text-[var(--text-on-surface)] mb-1.5">
          {trip ? trip.title : "Planer Wyjazdowy"}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-6">
          {unclaimed.length > 0 && !useNewName
            ? "Wybierz, kim jesteś na liście uczestników, albo dodaj się jako nowa osoba."
            : "Wspólne planowanie wyjazdu w najprostszej możliwej formie."}
        </p>

        {loading ? (
          <div className="py-6 text-sm text-[var(--text-secondary)]">
            Szukanie wyjazdu...
          </div>
        ) : !trip ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--error)]">
              Nie znaleziono wyjazdu dla kodu{" "}
              <span className="font-mono-num font-bold">{code}</span>.
            </p>
            <Link href="/" className="block">
              <Button size="lg">Wróć na stronę główną</Button>
            </Link>
          </div>
        ) : unclaimed.length > 0 && !useNewName ? (
          <div className="space-y-2.5">
            {unclaimed.map((person) => (
              <button
                key={person.id}
                type="button"
                disabled={submitting}
                onClick={() => void handleClaim(person)}
                className="w-full flex items-center justify-between gap-3 rounded-[18px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3.5 text-left hover:border-[var(--text-primary)] transition-[transform,border-color] duration-120 ease-out active:scale-[0.98] disabled:opacity-50 cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--badge-bg)] text-[var(--badge-fg)] shrink-0">
                    <User className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                  <span className="text-sm font-semibold text-[var(--text-on-surface)] truncate">
                    {person.display_name}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 text-[var(--text-secondary)] shrink-0" />
              </button>
            ))}

            <button
              type="button"
              onClick={() => setUseNewName(true)}
              className="w-full flex items-center justify-center gap-2 rounded-[18px] border border-dashed border-[var(--border-subtle)] px-4 py-3 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <UserPlus className="h-4 w-4" strokeWidth={1.75} />
              Nie ma mnie na liście
            </button>

            {error && <p className="text-xs text-[var(--error)] pt-1">{error}</p>}
          </div>
        ) : (
          <form onSubmit={handleJoinNew} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Twoje imię lub nick
              </label>
              <input
                required
                placeholder="np. Kasia"
                value={nick}
                onChange={(e) => setNick(e.target.value)}
                className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3.5 text-sm text-[var(--text-on-surface)] focus:outline-none focus:border-[var(--text-primary)]"
              />
            </div>

            {error && <p className="text-xs text-[var(--error)]">{error}</p>}

            <Button type="submit" size="lg" disabled={submitting}>
              {submitting
                ? "Dołączanie..."
                : isAuthenticated
                  ? "Dołącz do wyjazdu"
                  : "Dołącz jako gość"}
            </Button>

            {unclaimed.length > 0 && (
              <button
                type="button"
                onClick={() => setUseNewName(false)}
                className="w-full text-center text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Wróć do wyboru z listy
              </button>
            )}

            {!isAuthenticated && (
              <div className="pt-1 text-center">
                <Link
                  href="/auth?mode=login"
                  className="text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  Zaloguj się
                </Link>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
