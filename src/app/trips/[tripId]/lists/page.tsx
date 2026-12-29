"use client";

import React, { useState } from "react";
import { Check, CheckSquare, Plus, Table2, Trash2 } from "lucide-react";
import { useTrip } from "@/components/providers/TripProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { TopBar } from "@/components/ui/TopBar";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { TableEditor } from "@/components/trip/TableEditor";
import { formatRatio } from "@/lib/format";
import {
  addChecklistItem,
  assignChecklistItem,
  createChecklistList,
  createCustomTable,
  deleteChecklistItem,
  deleteChecklistList,
  toggleChecklistItem,
} from "@/lib/repository/tripRepository";

type TabKey = `list:${string}` | `table:${string}`;

export default function ListsPage() {
  const { bundle, loading, refresh, patchBundle } = useTrip();
  const toast = useToast();
  const [selectedKey, setSelectedKey] = useState<TabKey | "">("");
  const [quickLabel, setQuickLabel] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [createKind, setCreateKind] = useState<"list" | "table">("list");
  const [createTitle, setCreateTitle] = useState("");
  const [confirmDeleteList, setConfirmDeleteList] = useState(false);

  if (loading || !bundle) {
    return (
      <div className="px-5 pt-16 text-center text-sm text-[var(--text-secondary)]">
        Wczytywanie list...
      </div>
    );
  }

  const tabs: {
    key: TabKey;
    kind: "list" | "table";
    id: string;
    title: string;
    meta: string;
  }[] = [
    ...bundle.checklistLists.map((l) => {
      const listItems = bundle.checklistItems.filter((i) => i.list_id === l.id);
      const done = listItems.filter((i) => i.is_done).length;
      return {
        key: `list:${l.id}` as TabKey,
        kind: "list" as const,
        id: l.id,
        title: l.title,
        meta: formatRatio(done, listItems.length),
      };
    }),
    ...bundle.tables.map((t) => ({
      key: `table:${t.id}` as TabKey,
      kind: "table" as const,
      id: t.id,
      title: t.title,
      meta: `${t.rows.length}`,
    })),
  ];

  const activeTab =
    tabs.find((t) => t.key === selectedKey) ?? tabs[0] ?? null;

  const activeListId = activeTab?.kind === "list" ? activeTab.id : "";
  const activeTable =
    activeTab?.kind === "table"
      ? bundle.tables.find((t) => t.id === activeTab.id) ?? null
      : null;

  const items = activeListId
    ? bundle.checklistItems.filter((i) => i.list_id === activeListId)
    : [];
  const doneCount = items.filter((i) => i.is_done).length;

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickLabel.trim() || !activeListId) return;
    try {
      await addChecklistItem(bundle.trip.id, activeListId, quickLabel);
      setQuickLabel("");
      await refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nie udało się dodać pozycji."
      );
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createTitle.trim()) return;
    try {
      if (createKind === "list") {
        const created = await createChecklistList(bundle.trip.id, createTitle);
        setSelectedKey(`list:${created.id}`);
        toast.success("Utworzono checklistę");
      } else {
        const created = await createCustomTable(bundle.trip.id, createTitle);
        setSelectedKey(`table:${created.id}`);
        toast.success("Utworzono tabelę");
      }
      setCreateTitle("");
      setCreateKind("list");
      setCreateOpen(false);
      await refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nie udało się utworzyć."
      );
    }
  };

  return (
    <main className="pb-10">
      <TopBar
        title="Listy"
        backHref={`/trips/${bundle.trip.id}`}
        right={
          <Button variant="ghost" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> Nowa
          </Button>
        }
      />

      {/* Unified horizontal tabs (checklists + tables) */}
      {tabs.length > 0 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar px-5 pb-4 pt-1">
          {tabs.map((tab) => {
            const active = tab.key === activeTab?.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setSelectedKey(tab.key);
                  setConfirmDeleteList(false);
                }}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                    : "bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                {tab.kind === "table" && (
                  <Table2 className="h-3.5 w-3.5 opacity-80" strokeWidth={1.85} />
                )}
                <span>{tab.title}</span>
                <span className="font-mono-num opacity-75">{tab.meta}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="px-5 space-y-4">
        {!activeTab ? (
          <Card className="py-10 text-center space-y-4">
            <p className="text-sm text-[var(--text-secondary)]">
              Brak list i tabel. Dodaj np. „Do zabrania” albo tabelę „Grill”.
            </p>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" /> Utwórz pierwszą
            </Button>
          </Card>
        ) : activeTab.kind === "table" && activeTable ? (
          <TableEditor
            tripId={bundle.trip.id}
            table={activeTable}
            participants={bundle.participants}
            patchBundle={patchBundle}
            refresh={refresh}
            onDeleted={() => setSelectedKey("")}
          />
        ) : (
          <>
            <form onSubmit={handleQuickAdd} className="flex gap-2">
              <input
                placeholder="Dodaj pozycję..."
                enterKeyHint="done"
                value={quickLabel}
                onChange={(e) => setQuickLabel(e.target.value)}
                className="flex-1 min-w-0 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-3 text-base sm:text-sm focus:outline-none focus:border-[var(--text-primary)]"
              />
              <Button
                type="submit"
                className="h-12 w-12 p-0 shrink-0"
                aria-label="Dodaj"
              >
                <Plus className="h-5 w-5" />
              </Button>
            </form>

            <div className="flex items-center justify-between px-1 text-xs text-[var(--text-secondary)]">
              <span>Postęp listy</span>
              <div className="flex items-center gap-3">
                <span className="font-mono-num font-bold text-[var(--text-primary)]">
                  {formatRatio(doneCount, items.length)}
                </span>
                {activeListId && !confirmDeleteList && (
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

            {activeListId && confirmDeleteList && (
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
                      try {
                        await deleteChecklistList(bundle.trip.id, activeListId);
                        setConfirmDeleteList(false);
                        setSelectedKey("");
                        await refresh();
                        toast.success("Usunięto listę");
                      } catch (err) {
                        toast.error(
                          err instanceof Error
                            ? err.message
                            : "Nie udało się usunąć listy."
                        );
                      }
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
                            it.id === item.id
                              ? { ...it, is_done: nextDone }
                              : it
                          ),
                        }));
                        try {
                          await toggleChecklistItem(
                            bundle.trip.id,
                            item.id,
                            nextDone
                          );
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
                        {item.is_done && (
                          <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                        )}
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
          </>
        )}
      </div>

      <BottomSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nowa lista lub tabela"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setCreateKind("list")}
              className={`flex flex-col items-center gap-1.5 rounded-[18px] border p-3.5 text-center transition-colors cursor-pointer ${
                createKind === "list"
                  ? "border-[var(--text-primary)] bg-[var(--surface-low)] text-[var(--text-primary)]"
                  : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              <CheckSquare className="h-5 w-5" strokeWidth={1.75} />
              <span className="text-xs font-semibold">Checklista</span>
              <span className="text-[11px] opacity-75">
                Pozycje z checkboxem
              </span>
            </button>
            <button
              type="button"
              onClick={() => setCreateKind("table")}
              className={`flex flex-col items-center gap-1.5 rounded-[18px] border p-3.5 text-center transition-colors cursor-pointer ${
                createKind === "table"
                  ? "border-[var(--text-primary)] bg-[var(--surface-low)] text-[var(--text-primary)]"
                  : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              <Table2 className="h-5 w-5" strokeWidth={1.75} />
              <span className="text-xs font-semibold">Tabela</span>
              <span className="text-[11px] opacity-75">Własne kolumny</span>
            </button>
          </div>

          <input
            required
            placeholder={
              createKind === "list"
                ? "np. Na plażę, Apteczka"
                : "np. Kto co bierze na grilla"
            }
            value={createTitle}
            onChange={(e) => setCreateTitle(e.target.value)}
            className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm focus:outline-none focus:border-[var(--text-primary)]"
          />

          <Button type="submit" size="lg">
            {createKind === "list" ? "Utwórz checklistę" : "Utwórz tabelę"}
          </Button>
        </form>
      </BottomSheet>
    </main>
  );
}
