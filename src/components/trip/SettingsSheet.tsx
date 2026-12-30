"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Monitor, Moon, Sun, Trash2 } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { ParticipantsManager } from "@/components/trip/ParticipantsManager";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import type { CurrencyCode, Participant, Trip } from "@/types/trip";
import {
  deleteTrip,
  isDemoMode,
  updateTripMeta,
} from "@/lib/repository/tripRepository";

const CURRENCIES: CurrencyCode[] = ["PLN", "EUR", "USD", "GBP", "CZK"];

export function SettingsSheet({
  open,
  onClose,
  trip,
  participants,
  currentParticipant,
  isOwner,
  isDemo,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  trip: Trip;
  participants: Participant[];
  currentParticipant: Participant | null;
  isOwner: boolean;
  isDemo: boolean;
  onSaved: () => Promise<void>;
}) {
  const router = useRouter();
  const toast = useToast();
  const { theme, setTheme } = useTheme();
  const { isGuest, isAuthenticated } = useAuth();

  const [title, setTitle] = useState(trip.title);
  const [startDate, setStartDate] = useState(trip.start_date);
  const [endDate, setEndDate] = useState(trip.end_date);
  const [currency, setCurrency] = useState<CurrencyCode>(trip.currency);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setTitle(trip.title);
    setStartDate(trip.start_date);
    setEndDate(trip.end_date);
    setCurrency(trip.currency);
    setConfirmDelete(false);
  }, [trip, open]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner || !title.trim()) return;
    setSaving(true);
    try {
      await updateTripMeta(trip.id, {
        title: title.trim(),
        start_date: startDate,
        end_date: endDate < startDate ? startDate : endDate,
        currency,
      });
      await onSaved();
      toast.success("Zapisano ustawienia");
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nie udało się zapisać ustawień."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTrip = async () => {
    if (!isOwner || isDemo) return;
    try {
      await deleteTrip(trip.id);
      onClose();
      toast.success("Usunięto wyjazd");
      router.replace("/");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nie udało się usunąć wyjazdu."
      );
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Ustawienia">
      <div className="mb-6">
        <div className="text-xs font-medium text-[var(--text-secondary)] mb-2">
          Motyw aplikacji
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-full bg-[var(--surface-low)] p-1 border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-colors cursor-pointer ${
              theme === "light"
                ? "bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm"
                : "text-[var(--text-secondary)]"
            }`}
          >
            <Sun className="h-3.5 w-3.5" strokeWidth={1.85} />
            Jasny
          </button>
          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-colors cursor-pointer ${
              theme === "dark"
                ? "bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm"
                : "text-[var(--text-secondary)]"
            }`}
          >
            <Moon className="h-3.5 w-3.5" strokeWidth={1.85} />
            Ciemny
          </button>
          <button
            type="button"
            onClick={() => setTheme("system")}
            className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-colors cursor-pointer ${
              theme === "system"
                ? "bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm"
                : "text-[var(--text-secondary)]"
            }`}
          >
            <Monitor className="h-3.5 w-3.5" strokeWidth={1.85} />
            System
          </button>
        </div>
      </div>

      {isGuest && !isDemo && (
        <div className="mb-6 rounded-[20px] bg-[var(--surface-low)] border border-[var(--border-subtle)] p-4">
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-3">
            Korzystasz jako gość. Załóż konto, aby zapisać ten wyjazd na stałe i tworzyć własne.
          </p>
          <Link href="/auth?upgrade=1" onClick={onClose} className="block">
            <Button size="sm" className="w-full">
              Załóż konto, aby zapisać wyjazdy
            </Button>
          </Link>
        </div>
      )}

      {isOwner ? (
        <form onSubmit={handleSave} className="space-y-4 mb-6">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Nazwa wyjazdu
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm text-[var(--text-on-surface)] focus:outline-none focus:border-[var(--text-primary)]"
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
                className="w-full min-w-0 max-w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm font-mono-num text-[var(--text-on-surface)] focus:outline-none focus:border-[var(--text-primary)]"
              />
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Koniec
              </label>
              <input
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-w-0 max-w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm font-mono-num text-[var(--text-on-surface)] focus:outline-none focus:border-[var(--text-primary)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Waluta wyjazdu
            </label>
            <div className="flex flex-wrap gap-2">
              {CURRENCIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-mono-num font-bold transition-colors cursor-pointer ${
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

          <Button type="submit" size="lg" disabled={saving}>
            {saving ? "Zapisywanie..." : "Zapisz zmiany"}
          </Button>
        </form>
      ) : (
        <div className="mb-6 rounded-[18px] bg-[var(--surface-low)] border border-[var(--border-subtle)] px-4 py-3 text-xs text-[var(--text-secondary)]">
          Ustawienia wyjazdu, daty i walutę może edytować wyłącznie właściciel.
        </div>
      )}

      <div className="border-t border-[var(--border-subtle)] pt-5">
        <ParticipantsManager
          tripId={trip.id}
          participants={participants}
          currentParticipant={currentParticipant}
          isOwner={isOwner}
          isDemo={isDemo}
          onChanged={onSaved}
        />

        {isOwner && !isDemo && (
          <div className="mb-5">
            {confirmDelete ? (
              <div className="rounded-[18px] bg-[var(--error-bg)]/40 border border-[var(--error)]/30 p-3 space-y-2">
                <p className="text-xs text-[var(--error)] font-medium">
                  Na pewno usunąć cały wyjazd wraz z danymi?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDelete(false)}
                  >
                    Anuluj
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => void handleDeleteTrip()}
                  >
                    Usuń na zawsze
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant="danger"
                size="lg"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-4 w-4" /> Usuń wyjazd
              </Button>
            )}
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span>
            Tryb:{" "}
            <strong className="text-[var(--text-on-surface)]">
              {isDemo
                ? "Demo (Mazury 2026)"
                : isDemoMode()
                  ? "Lokalny"
                  : "Supabase Realtime"}
            </strong>
          </span>
          <Link
            href={isAuthenticated ? "/" : "/auth"}
            className="font-semibold text-[var(--text-primary)] underline-offset-4 hover:underline"
          >
            {isAuthenticated ? "Lista wyjazdów" : "Konto / logowanie"}
          </Link>
        </div>
      </div>
    </BottomSheet>
  );
}
