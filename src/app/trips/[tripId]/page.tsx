"use client";

import React, { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  BarChart3,
  Calendar,
  CheckSquare,
  ChevronLeft,
  FileText,
  Lock,
  Settings,
  Share2,
  Wallet,
} from "lucide-react";
import { useTrip } from "@/components/providers/TripProvider";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { Button } from "@/components/ui/Button";
import { TripOverviewSkeleton } from "@/components/ui/Skeleton";
import {
  daysUntil,
  formatCurrency,
  formatRatio,
  pluralDaysPl,
} from "@/lib/format";

// Lazy-load modal sheets so the initial mobile overview chunk stays lean
const ShareInviteSheet = dynamic(
  () =>
    import("@/components/trip/ShareInviteSheet").then(
      (mod) => mod.ShareInviteSheet
    ),
  { ssr: false }
);

const SettingsSheet = dynamic(
  () =>
    import("@/components/trip/SettingsSheet").then((mod) => mod.SettingsSheet),
  { ssr: false }
);

export default function TripOverviewPage() {
  const {
    bundle,
    loading,
    accessStatus,
    isOwner,
    isDemo,
    currentParticipant,
    refresh,
  } = useTrip();
  const [shareOpen, setShareOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  if (loading) {
    return <TripOverviewSkeleton />;
  }

  if (accessStatus === "forbidden") {
    return (
      <main className="px-5 pt-24 text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[20px] bg-[var(--badge-bg)] text-[var(--badge-fg)]">
          <Lock className="h-6 w-6" strokeWidth={1.75} />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-semibold text-[var(--text-on-surface)]">
            Brak dostępu do wyjazdu
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Ten wyjazd jest prywatny. Zaloguj się na właściwe konto albo dołącz kodem zaproszenia.
          </p>
        </div>
        <div className="space-y-2.5 max-w-[280px] mx-auto pt-2">
          <Link href="/auth?mode=login" className="block">
            <Button size="lg">Zaloguj się</Button>
          </Link>
          <Link href="/" className="block">
            <Button variant="secondary" size="lg">
              Wróć na stronę główną
            </Button>
          </Link>
        </div>
      </main>
    );
  }

  if (!bundle || accessStatus === "not_found") {
    return (
      <div className="px-5 pt-16 text-center space-y-4">
        <p className="text-sm text-[var(--text-secondary)]">
          Nie znaleziono tego wyjazdu.
        </p>
        <Link href="/" className="inline-block">
          <Button>Lista wyjazdów</Button>
        </Link>
      </div>
    );
  }

  const {
    trip,
    participants,
    schedule,
    expenses,
    polls,
    checklistItems,
    tables,
    notes,
  } = bundle;

  const daysLeft = daysUntil(trip.start_date);
  const totalExpensesCents = expenses.reduce((sum, e) => sum + e.amount_cents, 0);
  const doneItems = checklistItems.filter((i) => i.is_done).length;
  const totalItems = checklistItems.length;
  const openPolls = polls.filter((p) => !p.is_closed).length;
  const base = `/trips/${trip.id}`;

  const modules = [
    { href: `${base}/schedule`, label: "Harmonogram", meta: `${schedule.length}`, icon: Calendar },
    { href: `${base}/expenses`, label: "Wydatki", meta: `${expenses.length}`, icon: Wallet },
    { href: `${base}/polls`, label: "Ankiety", meta: `${openPolls} otw.`, icon: BarChart3 },
    { href: `${base}/notes`, label: "Notatki", meta: `${notes.length}`, icon: FileText },
  ];
  const listsMeta =
    tables.length > 0
      ? `${formatRatio(doneItems, totalItems)} · ${tables.length} tab.`
      : formatRatio(doneItems, totalItems);

  return (
    <main className="px-5 pt-5 pb-6">
      <header className="flex items-center justify-between mb-10">
        <Link
          href="/"
          aria-label="Wyjdź do ekranu głównego"
          title="Wyjdź do ekranu głównego"
          className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-high)] hover:text-[var(--text-on-surface)] transition-colors"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={1.75} />
        </Link>

        <div className="flex flex-col items-center min-w-0 px-2">
          <span className="font-display text-sm font-semibold text-[var(--text-on-surface)] tracking-tight truncate max-w-[180px]">
            {trip.title}
          </span>
          {isDemo && (
            <span className="text-[10px] font-medium text-[var(--text-secondary)]">
              Tryb demo
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5 -mr-2">
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            aria-label="Zaproś na wyjazd"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-high)] transition-colors cursor-pointer"
          >
            <Share2 className="h-5 w-5" strokeWidth={1.65} />
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Ustawienia"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-high)] transition-colors cursor-pointer"
          >
            <Settings className="h-5 w-5" strokeWidth={1.65} />
          </button>
        </div>
      </header>

      <section className="text-center mb-12">
        <div className="font-mono-num text-[64px] font-bold leading-none tracking-[-0.04em] text-[var(--text-primary)]">
          {daysLeft >= 0 ? daysLeft : 0}
        </div>
        <div className="mt-2.5 text-sm text-[var(--text-secondary)]">
          {daysLeft > 0
            ? `${pluralDaysPl(daysLeft)} do wyjazdu`
            : daysLeft === 0
              ? "wyjazd zaczyna się dziś"
              : "wyjazd już się odbył"}
        </div>
      </section>

      <section className="space-y-6 px-1 mb-10">
        <Link href={`${base}/expenses`} className="block group">
          <div className="font-mono-num text-[26px] font-bold leading-tight text-[var(--text-on-surface)] group-hover:text-[var(--text-primary)] transition-colors">
            {formatCurrency(totalExpensesCents, trip.currency, false)}
          </div>
          <div className="text-xs text-[var(--text-secondary)] mt-0.5">
            wydatki · {trip.currency}
          </div>
        </Link>

        <Link href={`${base}/lists`} className="flex items-center gap-3.5 group">
          <ProgressRing value={doneItems} max={totalItems} size={28} strokeWidth={2.5} />
          <div>
            <div className="font-mono-num text-[22px] font-bold leading-tight text-[var(--text-on-surface)]">
              {formatRatio(doneItems, totalItems)}
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">
              rzeczy na listach
            </div>
          </div>
        </Link>

        <Link href={`${base}/polls`} className="block group">
          <div className="font-mono-num text-[22px] font-bold leading-tight text-[var(--text-on-surface)]">
            {openPolls}
          </div>
          <div className="text-xs text-[var(--text-secondary)] mt-0.5">
            {openPolls === 1 ? "otwarta ankieta" : "otwarte ankiety"}
          </div>
        </Link>
      </section>

      <section aria-label="Moduły wyjazdu" className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.href}
                href={m.href}
                className="rounded-[22px] bg-[var(--surface-card)] border border-[var(--border-subtle)]/70 p-4 flex flex-col justify-between gap-4 hover:border-[var(--text-primary)]/40 transition-colors active:scale-[0.98]"
              >
                <div className="flex items-center justify-between">
                  <Icon
                    className="h-5 w-5 text-[var(--text-primary)]"
                    strokeWidth={1.65}
                  />
                  <span className="font-mono-num text-xs text-[var(--text-secondary)]">
                    {m.meta}
                  </span>
                </div>
                <div className="text-[15px] font-semibold text-[var(--text-on-surface)]">
                  {m.label}
                </div>
              </Link>
            );
          })}
        </div>

        <Link
          href={`${base}/lists`}
          className="rounded-[22px] bg-[var(--surface-card)] border border-[var(--border-subtle)]/70 p-4 flex items-center justify-between gap-4 hover:border-[var(--text-primary)]/40 transition-colors active:scale-[0.98]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <CheckSquare
              className="h-5 w-5 text-[var(--text-primary)] shrink-0"
              strokeWidth={1.65}
            />
            <div className="min-w-0">
              <div className="text-[15px] font-semibold text-[var(--text-on-surface)]">
                Listy
              </div>
              <div className="text-xs text-[var(--text-secondary)]">
                Checklisty i tabele podziału
              </div>
            </div>
          </div>
          <span className="font-mono-num text-xs text-[var(--text-secondary)] shrink-0">
            {listsMeta}
          </span>
        </Link>
      </section>

      {shareOpen && (
        <ShareInviteSheet
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          trip={trip}
          isOwner={isOwner}
          isDemo={isDemo}
          onUpdated={refresh}
        />
      )}
      {settingsOpen && (
        <SettingsSheet
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          trip={trip}
          participants={participants}
          currentParticipant={currentParticipant}
          isOwner={isOwner}
          isDemo={isDemo}
          onSaved={refresh}
        />
      )}
    </main>
  );
}
