"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Compass,
  LogOut,
  Moon,
  Plus,
  Sun,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Skeleton } from "@/components/ui/Skeleton";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import {
  DEMO_TRIP_ID,
  createTrip,
  ensureDemoTrip,
  findTripByInviteCode,
  isDemoMode,
  listMyTrips,
} from "@/lib/repository/tripRepository";
import { daysUntil, formatShortDate, pluralDaysPl } from "@/lib/format";
import type { CurrencyCode, Trip } from "@/types/trip";

const MY_TRIPS_CACHE_PREFIX = "planer-wyjazdowy:my-trips-cache:v1:";

function readCachedTrips(userId: string): Trip[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${MY_TRIPS_CACHE_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Trip[]) : null;
  } catch {
    return null;
  }
}

function writeCachedTrips(userId: string, list: Trip[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${MY_TRIPS_CACHE_PREFIX}${userId}`,
      JSON.stringify(list)
    );
  } catch {
    // ignore storage errors
  }
}

function clearCachedTrips(userId: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(`${MY_TRIPS_CACHE_PREFIX}${userId}`);
  } catch {
    // ignore storage errors
  }
}

export default function HomePage() {
  const router = useRouter();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { user, loading: authLoading, isAuthenticated, isGuest, signOut } = useAuth();

  const [trips, setTrips] = useState<Trip[]>([]);
  const [tripsLoading, setTripsLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [joinError, setJoinError] = useState("");
  const [createError, setCreateError] = useState("");

  const [title, setTitle] = useState("");
  const [creatorName, setCreatorName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>("PLN");

  const loadTrips = useCallback(async () => {
    if (!user) {
      setTrips([]);
      setTripsLoading(false);
      return;
    }

    const cached = readCachedTrips(user.id);
    if (cached) {
      setTrips(cached);
      setTripsLoading(false);
    } else {
      setTripsLoading(true);
    }

    const fresh = await listMyTrips(user);
    setTrips(fresh);
    writeCachedTrips(user.id, fresh);
    setTripsLoading(false);
  }, [user]);

  useEffect(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    setStartDate(todayIso);
    setEndDate(todayIso);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    void loadTrips();
  }, [authLoading, loadTrips]);

  useEffect(() => {
    if (user && !user.isAnonymous && !creatorName) {
      setCreatorName(user.displayName);
    }
  }, [user, creatorName]);

  const handleSignOut = async () => {
    if (user) clearCachedTrips(user.id);
    setTrips([]);
    await signOut();
  };

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError("");
    if (!title.trim()) return;
    try {
      const { trip } = await createTrip({
        title,
        start_date: startDate,
        end_date: endDate < startDate ? startDate : endDate,
        currency,
        creator_name: creatorName || user?.displayName || "Organizator",
      });
      setCreateOpen(false);
      router.push(`/trips/${trip.id}`);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Nie udało się utworzyć wyjazdu.");
    }
  };

  const handleJoinCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError("");
    const found = await findTripByInviteCode(inviteCode);
    if (!found) {
      setJoinError(
        isDemoMode()
          ? "Nie znaleziono wyjazdu w tej przeglądarce. Bez podłączonego Supabase (.env.local) wyjazdy zapisują się tylko lokalnie i nie są widoczne między komputerem a telefonem."
          : "Nie znaleziono wyjazdu o takim kodzie."
      );
      return;
    }
    setJoinOpen(false);
    router.push(`/join/${found.invite_code}`);
  };

  const handleOpenDemo = () => {
    ensureDemoTrip();
    router.push(`/trips/${DEMO_TRIP_ID}`);
  };

  const renderTripCard = (trip: Trip) => {
    const diff = daysUntil(trip.start_date);
    return (
      <Link key={trip.id} href={`/trips/${trip.id}`} className="block">
        <Card className="flex items-center justify-between gap-4 hover:border-[var(--text-primary)]/40 transition-[transform,border-color] duration-120 ease-out active:scale-[0.98]">
          <div className="min-w-0">
            <div className="font-display text-lg font-semibold text-[var(--text-on-surface)] truncate">
              {trip.title}
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5 font-mono-num">
              {formatShortDate(trip.start_date)} – {formatShortDate(trip.end_date)} · {trip.currency}
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <div className="font-mono-num text-xl font-bold text-[var(--text-primary)] leading-none">
                {diff >= 0 ? diff : 0}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] mt-1">
                {diff > 0 ? pluralDaysPl(diff) : diff === 0 ? "dziś" : "trwał"}
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[var(--text-secondary)]" />
          </div>
        </Card>
      </Link>
    );
  };

  return (
    <main className="min-h-dvh px-5 pt-10 pb-12 flex flex-col">
      <div className="flex items-center justify-between mb-10">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]">
            <Compass className="h-5 w-5" strokeWidth={1.8} />
          </div>
          <div>
            <div className="font-display text-lg font-semibold leading-tight text-[var(--text-on-surface)]">
              Planer Wyjazdowy
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              {authLoading
                ? " "
                : isAuthenticated
                  ? user?.displayName
                  : isDemoMode()
                    ? "Tryb lokalny"
                    : "Prywatne wyjazdy"}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Przełącz motyw"
            className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-high)] transition-colors cursor-pointer"
          >
            {resolvedTheme === "light" ? (
              <Moon className="h-5 w-5" strokeWidth={1.75} />
            ) : (
              <Sun className="h-5 w-5" strokeWidth={1.75} />
            )}
          </button>
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              aria-label="Wyloguj się"
              className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-high)] transition-colors cursor-pointer"
            >
              <LogOut className="h-5 w-5" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>

      {authLoading || tripsLoading ? (
        <div className="flex-1 flex flex-col" aria-label="Wczytywanie">
          <div className="mb-8 space-y-2.5">
            <Skeleton className="h-9 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
          <div className="space-y-3 mb-8 flex-1">
            <Skeleton className="h-[82px] w-full rounded-[24px]" />
            <Skeleton className="h-[82px] w-full rounded-[24px]" />
          </div>
          <div className="space-y-2.5">
            <Skeleton className="h-13 w-full rounded-full" />
            <Skeleton className="h-13 w-full rounded-full" />
          </div>
        </div>
      ) : isAuthenticated ? (
        <>
          <section className="mb-8">
            <h1 className="font-display text-[30px] font-semibold leading-[1.15] tracking-tight text-[var(--text-on-surface)] mb-2">
              Twoje wyjazdy
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Widzisz wyłącznie wyjazdy, które utworzyłeś lub do których dołączyłeś.
            </p>
          </section>

          <section className="space-y-3 mb-8 flex-1">
            {trips.length === 0 ? (
              <Card className="py-10 text-center space-y-2">
                <div className="text-sm font-medium text-[var(--text-on-surface)]">
                  Nie masz jeszcze żadnego wyjazdu
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Utwórz nowy wyjazd albo dołącz kodem od znajomych.
                </p>
              </Card>
            ) : (
              trips.map(renderTripCard)
            )}
          </section>

          <div className="space-y-2.5">
            <Button size="lg" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" strokeWidth={2.2} />
              Nowy wyjazd
            </Button>
            <Button variant="secondary" size="lg" onClick={() => setJoinOpen(true)}>
              <Users className="h-4 w-4" strokeWidth={1.9} />
              Dołącz kodem zaproszenia
            </Button>
          </div>
        </>
      ) : (
        <>
          <section className="mb-10">
            <h1 className="font-display text-[32px] font-semibold leading-[1.12] tracking-tight text-[var(--text-on-surface)] mb-3">
              Planuj wyjazdy bez chaosu
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Harmonogram, wydatki, ankiety, listy, tabele i notatki dostępne tylko dla uczestników wyjazdu.
            </p>
          </section>

          {trips.length > 0 && (
            <section className="mb-8 space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Ostatnie wyjazdy (jako gość)
                </span>
                {isGuest && (
                  <Link
                    href="/auth?upgrade=1"
                    className="text-xs font-semibold text-[var(--text-primary)] hover:underline"
                  >
                    Przypisz do konta
                  </Link>
                )}
              </div>
              {trips.map(renderTripCard)}
            </section>
          )}

          <div className="mt-auto space-y-2.5">
            <Link href="/auth?mode=login" className="block">
              <Button size="lg">Zaloguj się</Button>
            </Link>
            <Link href={isGuest ? "/auth?upgrade=1" : "/auth?mode=register"} className="block">
              <Button variant="secondary" size="lg">
                Załóż konto
              </Button>
            </Link>
            <Button variant="ghost" size="lg" onClick={() => setJoinOpen(true)}>
              <Users className="h-4 w-4" strokeWidth={1.9} />
              Dołącz kodem zaproszenia
            </Button>
            <div className="pt-3 text-center">
              <button
                type="button"
                onClick={handleOpenDemo}
                className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline-offset-4 hover:underline cursor-pointer"
              >
                Otwórz demo (Mazury 2026)
              </button>
            </div>
          </div>
        </>
      )}

      <BottomSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nowy wyjazd"
      >
        <form onSubmit={handleCreateTrip} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Nazwa wyjazdu
            </label>
            <input
              required
              placeholder="np. Bieszczady majówka"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm focus:outline-none focus:border-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Twoje imię / nick
            </label>
            <input
              required
              placeholder="np. Ania"
              value={creatorName}
              onChange={(e) => setCreatorName(e.target.value)}
              className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm focus:outline-none focus:border-[var(--text-primary)]"
            />
          </div>
          <div className="grid grid-cols-1 gap-3">
            <div className="min-w-0">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Start
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-w-0 max-w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm font-mono-num focus:outline-none focus:border-[var(--text-primary)]"
              />
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Koniec
              </label>
              <input
                type="date"
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-w-0 max-w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm font-mono-num focus:outline-none focus:border-[var(--text-primary)]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Waluta
            </label>
            <div className="flex flex-wrap gap-2">
              {(["PLN", "EUR", "USD", "GBP", "CZK"] as CurrencyCode[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-mono-num font-bold cursor-pointer ${
                    currency === c
                      ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                      : "bg-[var(--surface-low)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          {createError && (
            <p className="text-xs text-[var(--error)]">{createError}</p>
          )}
          <Button type="submit" size="lg">
            Utwórz wyjazd
          </Button>
        </form>
      </BottomSheet>

      <BottomSheet
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        title="Dołącz do wyjazdu"
      >
        <form onSubmit={handleJoinCode} className="space-y-4">
          <p className="text-sm text-[var(--text-secondary)]">
            Wpisz 6-znakowy kod zaproszenia otrzymany od organizatora.
          </p>
          <input
            required
            placeholder="KOD"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
            className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-center font-mono-num text-xl font-bold tracking-[0.2em] uppercase focus:outline-none focus:border-[var(--text-primary)]"
          />
          {joinError && (
            <p className="text-xs text-[var(--error)]">{joinError}</p>
          )}
          <Button type="submit" size="lg">
            Dalej
          </Button>
        </form>
      </BottomSheet>
    </main>
  );
}
