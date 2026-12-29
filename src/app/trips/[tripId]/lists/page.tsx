"use client";

import React, { useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { useTrip } from "@/components/providers/TripProvider";
import { TopBar } from "@/components/ui/TopBar";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { formatRatio } from "@/lib/format";
import {
  addChecklistItem,
  assignChecklistItem,
  createChecklistList,
  deleteChecklistItem,
  deleteChecklistList,
  toggleChecklistItem,
} from "@/lib/repository/tripRepository";

export default function ListsPage() {
  const { bundle, loading, refresh, patchBundle } = useTrip();
  const [activeListId, setActiveListId] = useState("");
  const [quickLabel, setQuickLabel] = useState("");
  const [newListOpen, setNewListOpen] = useState(false);
  const [newListTitle, setNewListTitle] = useState("");
  const [confirmDeleteList, setConfirmDeleteList] = useState(false);

  if (loading || !bundle) {
    return (
      <div className="px-5 pt-16 text-center text-sm text-[var(--text-secondary)]">
        Wczytywanie list...
      </div>
    );
  }

  const lists = bundle.checklistLists;
  const currentListId =
    activeListId && lists.some((l) => l.id === activeListId)
      ? activeListId
      : lists[0]?.id ?? "";

  const items = bundle.checklistItems.filter((i) => i.list_id === currentListId);
  const doneCount = items.filter((i) => i.is_done).length;

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickLabel.trim() || !currentListId) return;
    await addChecklistItem(bundle.trip.id, currentListId, quickLabel);
    setQuickLabel("");
    await refresh();
  };

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListTitle.trim()) return;
    const created = await createChecklistList(bundle.trip.id, newListTitle);
    setNewListTitle("");
    setNewListOpen(false);
    setActiveListId(created.id);
    await refresh();
  };

  return (
    <main className="pb-10">
      <TopBar
        title="Listy"
        backHref={`/trips/${bundle.trip.id}`}
        right={
          <Button variant="ghost" size="sm" onClick={() => setNewListOpen(true)}>
            <Plus className="h-4 w-4" /> Lista
          </Button>
        }
      />

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar px-5 pb-4 pt-1">
        {lists.map((l) => {
          const listItems = bundle.checklistItems.filter((i) => i.list_id === l.id);
          const lDone = listItems.filter((i) => i.is_done).length;
          const active = l.id === currentListId;
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => {
                setActiveListId(l.id);
                setConfirmDeleteList(false);
              }}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                  : "bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              <span>{l.title}</span>
              <span className="font-mono-num opacity-75">
                {formatRatio(lDone, listItems.length)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="px-5 space-y-4">
        {/* Inline quick add */}
        {currentListId && (
          <form onSubmit={handleQuickAdd} className="flex gap-2">
            <input
              placeholder="Dodaj pozycję..."
              enterKeyHint="done"
              value={quickLabel}
              onChange={(e) => setQuickLabel(e.target.value)}
              className="flex-1 min-w-0 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-3 text-base sm:text-sm focus:outline-none focus:border-[var(--text-primary)]"
            />
            <Button type="submit" className="h-12 w-12 p-0 shrink-0" aria-label="Dodaj">
              <Plus className="h-5 w-5" />
            </Button>
          </form>
        )}

        <div className="flex items-center justify-between px-1 text-xs text-[var(--text-secondary)]">
          <span>Postęp listy</span>
          <div className="flex items-center gap-3">
            <span className="font-mono-num font-bold text-[var(--text-primary)]">
              {formatRatio(doneCount, items.length)}
            </span>
            {currentListId && !confirmDeleteList && (
              <button
                type="button"
                onClick={() => setConfirmDeleteList(true)}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--error-bg)]/50 hover:text-[var(--error)] transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.7} />
                Usuń listę
              </button>
            )}
          </div>
        </div>

        {currentListId && confirmDeleteList && (
          <div className="rounded-[18px] bg-[var(--error-bg)]/40 border border-[var(--error)]/30 p-3 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--error)]">
              Usunąć całą listę wraz z pozycjami?
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDeleteList(false)}
              >
                Anuluj
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={async () => {
                  await deleteChecklistList(bundle.trip.id, currentListId);
                  setConfirmDeleteList(false);
                  setActiveListId("");
                  await refresh();
                }}
              >
                Usuń
              </Button>
            </div>
          </div>
        )}

        <Card className="p-0 overflow-hidden divide-y divide-[var(--border-subtle)]/70">
          {items.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--text-secondary)]">
              Ta lista jest pusta.
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 px-4 py-3.5"
              >
                <button
                  type="button"
                  onClick={async () => {
                    const nextDone = !item.is_done;
                    patchBundle((prev) => ({
                      ...prev,
                      checklistItems: prev.checklistItems.map((it) =>
                        it.id === item.id ? { ...it, is_done: nextDone } : it
                      ),
                    }));
                    try {
                      await toggleChecklistItem(bundle.trip.id, item.id, nextDone);
                    } finally {
                      await refresh();
                    }
                  }}
                  aria-label={item.is_done ? "Odznacz" : "Zaznacz"}
                  className="-m-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full active:scale-95 transition-transform cursor-pointer"
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-[8px] border transition-colors ${
                      item.is_done
                        ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                        : "border-[var(--outline)]/50 bg-transparent"
                    }`}
                  >
                    {item.is_done && <Check className="h-3.5 w-3.5" strokeWidth={2.6} />}
                  </span>
                </button>

                <span
                  className={`flex-1 min-w-0 text-sm transition-colors ${
                    item.is_done
                      ? "line-through text-[var(--text-secondary)]"
                      : "text-[var(--text-on-surface)]"
                  }`}
                >
                  {item.label}
                </span>

                <select
                  aria-label="Przypisz osobę"
                  value={item.assignee_id ?? ""}
                  onChange={async (e) => {
                    const nextAssignee = e.target.value || null;
                    patchBundle((prev) => ({
                      ...prev,
                      checklistItems: prev.checklistItems.map((it) =>
                        it.id === item.id
                          ? { ...it, assignee_id: nextAssignee }
                          : it
                      ),
                    }));
                    try {
                      await assignChecklistItem(
                        bundle.trip.id,
                        item.id,
                        nextAssignee
                      );
                    } finally {
                      await refresh();
                    }
                  }}
                  className="max-w-[92px] rounded-full bg-[var(--badge-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--badge-fg)] focus:outline-none cursor-pointer"
                >
                  <option value="">Kto?</option>
                  {bundle.participants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.display_name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={async () => {
                    patchBundle((prev) => ({
                      ...prev,
                      checklistItems: prev.checklistItems.filter(
                        (i) => i.id !== item.id
                      ),
                    }));
                    try {
                      await deleteChecklistItem(bundle.trip.id, item.id);
                    } finally {
                      await refresh();
                    }
                  }}
                  aria-label="Usuń pozycję"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--error)] hover:bg-[var(--error-bg)]/50 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                </button>
              </div>
            ))
          )}
        </Card>
      </div>

      <BottomSheet
        open={newListOpen}
        onClose={() => setNewListOpen(false)}
        title="Nowa lista"
      >
        <form onSubmit={handleCreateList} className="space-y-4">
          <input
            required
            placeholder="np. Na plażę, Apteczka"
            value={newListTitle}
            onChange={(e) => setNewListTitle(e.target.value)}
            className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm focus:outline-none focus:border-[var(--text-primary)]"
          />
          <Button type="submit" size="lg">
            Utwórz listę
          </Button>
        </form>
      </BottomSheet>
    </main>
  );
}
