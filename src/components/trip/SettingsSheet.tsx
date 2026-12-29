"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Moon, Sun, Trash2, User } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import type { CurrencyCode, Participant, Trip } from "@/types/trip";
import {
  deleteTrip,
  isDemoMode,
  removeParticipant,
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
    await updateTripMeta(trip.id, {
      title: title.trim(),
      start_date: startDate,
      end_date: endDate < startDate ? startDate : endDate,
      currency,
    });
    await onSaved();
    setSaving(false);
    onClose();
  };

  const handleRemoveParticipant = async (participantId: string) => {
    if (!isOwner) return;
    await removeParticipant(trip.id, participantId);
    await onSaved();
  };

  const handleDeleteTrip = async () => {
    if (!isOwner || isDemo) return;
    await deleteTrip(trip.id);
    onClose();
    router.push("/");
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Ustawienia">
      <div className="mb-6">
        <div className="text-xs font-medium text-[var(--text-secondary)] mb-2">
          Motyw aplikacji
        </div>
        <div className="grid grid-cols-2 gap-2 rounded-full bg-[var(--surface-low)] p-1 border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`flex items-center justify-center gap-2 rounded-full py-2 text-sm font-medium transition-colors cursor-pointer ${
              theme === "light"
                ? "bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm"
                : "text-[var(--text-secondary)]"
            }`}
          >
            <Sun className="h-4 w-4" strokeWidth={1.75} />
            Jasny
          </button>
          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`flex items-center justify-center gap-2 rounded-full py-2 text-sm font-medium transition-colors cursor-pointer ${
              theme === "dark"
                ? "bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm"
                : "text-[var(--text-secondary)]"
            }`}
          >
            <Moon className="h-4 w-4" strokeWidth={1.75} />
            Ciemny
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
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Uczestnicy ({participants.length})
          </span>
          {currentParticipant && (
            <span className="text-xs text-[var(--text-secondary)]">
              Jako:{" "}
              <strong className="text-[var(--text-on-surface)]">
                {currentParticipant.display_name}
              </strong>
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2 mb-5">
          {participants.map((p) => (
            <span
              key={p.id}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-low)] border border-[var(--border-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-on-surface)]"
            >
              <User className="h-3 w-3 text-[var(--text-secondary)]" />
              {p.display_name}
              {p.role === "owner" && (
                <span className="text-[10px] text-[var(--text-secondary)]">· wł.</span>
              )}
              {isOwner && !isDemo && p.role !== "owner" && (
                <button
                  type="button"
                  onClick={() => void handleRemoveParticipant(p.id)}
                  aria-label={`Usuń uczestnika ${p.display_name}`}
                  className="ml-0.5 text-[var(--text-secondary)] hover:text-[var(--error)] cursor-pointer"
                >
                  ×
                </button>
              )}
            </span>
          ))}
        </div>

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
