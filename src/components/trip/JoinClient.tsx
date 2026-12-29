"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Compass } from "lucide-react";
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
  type TripInvitePreview,
} from "@/lib/repository/tripRepository";

export function JoinClient({ code }: { code: string }) {
  const router = useRouter();
  const { user, refreshAuth, isAuthenticated } = useAuth();
  const [trip, setTrip] = useState<TripInvitePreview | null>(null);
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
    void (async () => {
      const found = await findTripByInviteCode(code);
      setTrip(found);
      setLoading(false);
    })();
  }, [code]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trip || !nick.trim()) return;
    setError(null);
    setSubmitting(true);
    try {
      const { tripId } = await joinTripByInviteCode(trip.invite_code, nick);
      await refreshAuth();
      router.push(`/trips/${tripId}`);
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
      <div className="relative z-10 rounded-t-[32px] bg-[var(--surface-card)] px-6 pt-7 pb-9 shadow-[0_-8px_40px_rgba(24,18,35,0.08)] animate-sheet-in">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-[14px] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]">
          <Compass className="h-6 w-6" strokeWidth={1.85} />
        </div>

        <h1 className="font-display text-[26px] font-semibold tracking-tight text-[var(--text-on-surface)] mb-1.5">
          {trip ? trip.title : "Planer Wyjazdowy"}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-6">
          Wspólne planowanie wyjazdu w najprostszej możliwej formie.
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
        ) : (
          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Twoje imię lub nick
              </label>
              <input
                required
                autoFocus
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
