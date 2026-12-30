"use client";

import React, { useMemo, useState } from "react";
import { ExternalLink, MapPin, Plus, Trash2 } from "lucide-react";
import { useTrip } from "@/components/providers/TripProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { TopBar } from "@/components/ui/TopBar";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FloatingAddButton } from "@/components/ui/FloatingAddButton";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { TripModuleSkeleton } from "@/components/ui/Skeleton";
import { formatDayTab, getTripDays } from "@/lib/format";
import {
  deleteScheduleItem,
  saveScheduleItem,
} from "@/lib/repository/tripRepository";
import type { ScheduleItem } from "@/types/trip";

export default function SchedulePage() {
  const { bundle, loading, currentParticipant, refresh } = useTrip();
  const toast = useToast();
  const [selectedDay, setSelectedDay] = useState<string>("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [timeSlot, setTimeSlot] = useState("10:00");
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const days = useMemo(() => {
    if (!bundle) return [];
    const baseDays = getTripDays(bundle.trip.start_date, bundle.trip.end_date);
    const extraDays = bundle.schedule
      .map((s) => s.day_date)
      .filter((d) => !baseDays.includes(d));
    return Array.from(new Set([...baseDays, ...extraDays])).sort();
  }, [bundle]);

  const activeDay = selectedDay && days.includes(selectedDay) ? selectedDay : days[0] ?? "";

  if (loading || !bundle) {
    return <TripModuleSkeleton variant="schedule" />;
  }

  const dayItems = bundle.schedule
    .filter((s) => s.day_date === activeDay)
    .sort((a, b) => a.time_slot.localeCompare(b.time_slot));

  const openNew = () => {
    setEditing(null);
    setConfirmDelete(false);
    setTimeSlot("10:00");
    setTitle("");
    setLocation("");
    setNotes("");
    setSheetOpen(true);
  };

  const openEdit = (item: ScheduleItem) => {
    setEditing(item);
    setConfirmDelete(false);
    setTimeSlot(item.time_slot);
    setTitle(item.title);
    setLocation(item.location);
    setNotes(item.notes);
    setSheetOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !activeDay) return;
    setSaving(true);
    try {
      await saveScheduleItem(bundle.trip.id, {
        id: editing?.id,
        day_date: activeDay,
        time_slot: timeSlot || "09:00",
        title,
        location,
        notes,
        created_by: currentParticipant?.id ?? null,
      });
      await refresh();
      setSheetOpen(false);
      toast.success(editing ? "Zapisano punkt planu" : "Dodano punkt planu");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nie udało się zapisać punktu planu."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await deleteScheduleItem(bundle.trip.id, editing.id);
      await refresh();
      setConfirmDelete(false);
      setSheetOpen(false);
      toast.success("Usunięto punkt planu");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nie udało się usunąć punktu planu."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="pb-10">
      <TopBar title="Harmonogram" backHref={`/trips/${bundle.trip.id}`} />

      {/* Horizontal day tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar px-5 pb-4 pt-1">
        {days.map((day) => {
          const { weekday, shortDate } = formatDayTab(day);
          const active = day === activeDay;
          return (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day)}
              className={`shrink-0 rounded-full px-4 py-2 text-left transition-colors cursor-pointer ${
                active
                  ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                  : "bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              <div className="text-xs font-semibold leading-tight">{weekday}</div>
              <div className="font-mono-num text-[11px] opacity-80 mt-0.5">
                {shortDate}
              </div>
            </button>
          );
        })}
      </div>

      {/* Timeline */}
      <div className="px-5 space-y-3 mt-1">
        {dayItems.length === 0 ? (
          <Card className="py-10 text-center">
            <p className="text-sm text-[var(--text-secondary)] mb-4">
              Brak planów na ten dzień.
            </p>
            <Button size="sm" onClick={openNew}>
              <Plus className="h-4 w-4" /> Dodaj pierwszy punkt
            </Button>
          </Card>
        ) : (
          dayItems.map((item) => (
            <Card
              key={item.id}
              className="relative flex gap-4 items-start hover:border-[var(--text-primary)]/40 transition-[transform,border-color] duration-120 ease-out active:scale-[0.98]"
            >
              <button
                type="button"
                onClick={() => openEdit(item)}
                aria-label={`Edytuj punkt planu: ${item.title}`}
                className="absolute inset-0 rounded-[24px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]"
              />
              <div className="pointer-events-none font-mono-num text-sm font-bold text-[var(--text-primary)] pt-0.5 w-14 shrink-0">
                {item.time_slot}
              </div>
              <div className="pointer-events-none min-w-0 flex-1 border-l border-[var(--border-subtle)] pl-4">
                <div className="text-[15px] font-semibold text-[var(--text-on-surface)]">
                  {item.title}
                </div>
                {item.location && (
                  <a
                    href={
                      /^https?:\/\//i.test(item.location)
                        ? item.location
                        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.location)}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pointer-events-auto relative z-10 mt-1 inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline-offset-2 hover:underline max-w-full"
                  >
                    <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{item.location}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-65" />
                  </a>
                )}
                {item.notes && (
                  <p className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                    {item.notes}
                  </p>
                )}
              </div>
            </Card>
          ))
        )}
      </div>

      <FloatingAddButton
        label="Dodaj punkt harmonogramu"
        onClick={openNew}
      />

      <BottomSheet
        open={sheetOpen}
        onClose={() => {
          setSheetOpen(false);
          setConfirmDelete(false);
        }}
        title={editing ? "Edytuj punkt" : "Nowy punkt planu"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-[132px_1fr] gap-3">
            <div className="min-w-0">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Godzina
              </label>
              <input
                type="time"
                required
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full min-w-0 max-w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm font-mono-num focus:outline-none focus:border-[var(--text-primary)]"
              />
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Tytuł
              </label>
              <input
                required
                placeholder="np. Rejs łódką"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-w-0 max-w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm focus:outline-none focus:border-[var(--text-primary)]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Miejsce (opcjonalnie)
            </label>
            <input
              placeholder="np. Marina Stranda"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm focus:outline-none focus:border-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Notatka (opcjonalnie)
            </label>
            <textarea
              rows={2}
              placeholder="Krótkie info dla grupy..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm focus:outline-none focus:border-[var(--text-primary)] resize-none"
            />
          </div>

          <Button type="submit" size="lg" disabled={saving}>
            {saving ? "Zapisywanie..." : editing ? "Zapisz zmiany" : "Dodaj do planu"}
          </Button>
          {editing && (
            confirmDelete ? (
              <div className="rounded-[18px] bg-[var(--error-bg)]/40 border border-[var(--error)]/30 p-3 space-y-2">
                <p className="text-xs text-[var(--error)] font-medium">
                  Na pewno usunąć ten punkt z harmonogramu?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={saving}
                    onClick={() => setConfirmDelete(false)}
                  >
                    Anuluj
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    disabled={saving}
                    onClick={() => void handleDelete()}
                  >
                    Usuń
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant="danger"
                size="lg"
                disabled={saving}
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-4 w-4" /> Usuń punkt
              </Button>
            )
          )}
        </form>
      </BottomSheet>
    </main>
  );
}
