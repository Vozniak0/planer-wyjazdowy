"use client";

import React, { useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { useTrip } from "@/components/providers/TripProvider";
import { TopBar } from "@/components/ui/TopBar";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { BottomSheet } from "@/components/ui/BottomSheet";
import {
  addTableColumn,
  addTableRow,
  createCustomTable,
  deleteCustomTable,
  deleteTableColumn,
  deleteTableRow,
  updateTableCell,
} from "@/lib/repository/tripRepository";
import type { CustomColumnType } from "@/types/trip";

export default function TablesPage() {
  const { bundle, loading, refresh, patchBundle } = useTrip();
  const [activeTableId, setActiveTableId] = useState("");
  const [newTableOpen, setNewTableOpen] = useState(false);
  const [newTableTitle, setNewTableTitle] = useState("");
  const [newColOpen, setNewColOpen] = useState(false);
  const [newColTitle, setNewColTitle] = useState("");
  const [newColType, setNewColType] = useState<CustomColumnType>("text");
  const [confirmDeleteTable, setConfirmDeleteTable] = useState(false);

  if (loading || !bundle) {
    return (
      <div className="px-5 pt-16 text-center text-sm text-[var(--text-secondary)]">
        Wczytywanie tabel...
      </div>
    );
  }

  const tables = bundle.tables;
  const currentTable =
    tables.find((t) => t.id === activeTableId) ?? tables[0] ?? null;

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableTitle.trim()) return;
    const t = await createCustomTable(bundle.trip.id, newTableTitle);
    setNewTableTitle("");
    setNewTableOpen(false);
    setActiveTableId(t.id);
    await refresh();
  };

  const handleAddColumn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTable || !newColTitle.trim()) return;
    await addTableColumn(bundle.trip.id, currentTable.id, newColTitle, newColType);
    setNewColTitle("");
    setNewColType("text");
    setNewColOpen(false);
    await refresh();
  };

  return (
    <main className="pb-10">
      <TopBar
        title="Tabele"
        backHref={`/trips/${bundle.trip.id}`}
        right={
          <Button variant="ghost" size="sm" onClick={() => setNewTableOpen(true)}>
            <Plus className="h-4 w-4" /> Tabela
          </Button>
        }
      />

      {/* Table switcher */}
      {tables.length > 0 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar px-5 pb-4 pt-1">
          {tables.map((t) => {
            const active = t.id === currentTable?.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTableId(t.id);
                  setConfirmDeleteTable(false);
                }}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                    : "bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                {t.title}
              </button>
            );
          })}
        </div>
      )}

      <div className="px-5 space-y-4">
        {!currentTable ? (
          <Card className="py-10 text-center space-y-4">
            <p className="text-sm text-[var(--text-secondary)]">
              Brak mini-tabel. Stwórz np. „Kto co bierze na grilla”.
            </p>
            <Button size="sm" onClick={() => setNewTableOpen(true)}>
              <Plus className="h-4 w-4" /> Nowa tabela
            </Button>
          </Card>
        ) : (
          <>
            <Card className="p-0 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--border-subtle)]/70 gap-2">
                <h2 className="font-display text-base font-semibold text-[var(--text-on-surface)] truncate">
                  {currentTable.title}
                </h2>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteTable(true)}
                  aria-label="Usuń tabelę"
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--error)] hover:bg-[var(--error-bg)]/50 transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.65} />
                  Usuń tabelę
                </button>
              </div>
              {confirmDeleteTable && (
                <div className="border-b border-[var(--error)]/25 bg-[var(--error-bg)]/40 px-4 py-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--error)]">
                    Usunąć całą tabelę?
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmDeleteTable(false)}
                    >
                      Anuluj
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={async () => {
                        await deleteCustomTable(bundle.trip.id, currentTable.id);
                        setConfirmDeleteTable(false);
                        setActiveTableId("");
                        await refresh();
                      }}
                    >
                      Usuń
                    </Button>
                  </div>
                </div>
              )}

              <div
                className="overflow-x-auto overscroll-x-contain"
                style={{ WebkitOverflowScrolling: "touch" }}
              >
                <table className="w-full text-left border-collapse min-w-[340px]">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)]/70 bg-[var(--surface-low)]/60">
                      {currentTable.columns.map((col) => (
                        <th
                          key={col.id}
                          className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)] whitespace-nowrap"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span>{col.title}</span>
                            {currentTable.columns.length > 1 && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteTableColumn(
                                    bundle.trip.id,
                                    currentTable.id,
                                    col.id
                                  );
                                  await refresh();
                                }}
                                aria-label={`Usuń kolumnę ${col.title}`}
                                className="opacity-40 hover:opacity-100 hover:text-[var(--error)] cursor-pointer"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        </th>
                      ))}
                      <th className="w-8" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]/60">
                    {currentTable.rows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={currentTable.columns.length + 1}
                          className="px-4 py-6 text-center text-xs text-[var(--text-secondary)]"
                        >
                          Dodaj pierwszy wiersz poniżej.
                        </td>
                      </tr>
                    ) : (
                      currentTable.rows.map((row) => (
                        <tr key={row.id} className="align-middle">
                          {currentTable.columns.map((col) => {
                            const val = row.cells[col.id];
                            if (col.col_type === "checkbox") {
                              const checked = Boolean(val);
                              return (
                                <td key={col.id} className="px-3 py-3 text-center">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const nextVal = !checked;
                                      patchBundle((prev) => ({
                                        ...prev,
                                        tables: prev.tables.map((tb) =>
                                          tb.id !== currentTable.id
                                            ? tb
                                            : {
                                                ...tb,
                                                rows: tb.rows.map((rw) =>
                                                  rw.id !== row.id
                                                    ? rw
                                                    : {
                                                        ...rw,
                                                        cells: {
                                                          ...rw.cells,
                                                          [col.id]: nextVal,
                                                        },
                                                      }
                                                ),
                                              }
                                        ),
                                      }));
                                      try {
                                        await updateTableCell(
                                          bundle.trip.id,
                                          currentTable.id,
                                          row.id,
                                          col.id,
                                          nextVal
                                        );
                                      } finally {
                                        await refresh();
                                      }
                                    }}
                                    className="mx-auto flex h-9 w-9 items-center justify-center rounded-full active:scale-95 transition-transform cursor-pointer"
                                  >
                                    <span
                                      className={`flex h-5 w-5 items-center justify-center rounded-[6px] border transition-colors ${
                                        checked
                                          ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                                          : "border-[var(--outline)]/50"
                                      }`}
                                    >
                                      {checked && <Check className="h-3 w-3" strokeWidth={2.8} />}
                                    </span>
                                  </button>
                                </td>
                              );
                            }
                            if (col.col_type === "person") {
                              return (
                                <td key={col.id} className="px-2 py-2">
                                  <select
                                    value={typeof val === "string" ? val : ""}
                                    onChange={async (e) => {
                                      await updateTableCell(
                                        bundle.trip.id,
                                        currentTable.id,
                                        row.id,
                                        col.id,
                                        e.target.value || null
                                      );
                                      await refresh();
                                    }}
                                    className="w-full min-w-[90px] rounded-[10px] bg-[var(--surface-low)] px-2 py-1.5 text-xs font-medium text-[var(--text-on-surface)] focus:outline-none cursor-pointer"
                                  >
                                    <option value="">Wybierz...</option>
                                    {bundle.participants.map((p) => (
                                      <option key={p.id} value={p.id}>
                                        {p.display_name}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                              );
                            }
                            return (
                              <td key={col.id} className="px-2 py-2">
                                <input
                                  enterKeyHint="done"
                                  defaultValue={typeof val === "string" ? val : ""}
                                  placeholder="Wpisz..."
                                  onBlur={async (e) => {
                                    if (e.target.value === (val ?? "")) return;
                                    await updateTableCell(
                                      bundle.trip.id,
                                      currentTable.id,
                                      row.id,
                                      col.id,
                                      e.target.value
                                    );
                                    await refresh();
                                  }}
                                  className="w-full min-w-[120px] rounded-[10px] bg-transparent px-2.5 py-2 text-sm sm:text-xs text-[var(--text-on-surface)] focus:bg-[var(--surface-low)] focus:outline-none"
                                />
                              </td>
                            );
                          })}
                          <td className="pr-2 py-2 text-right">
                            <button
                              type="button"
                              onClick={async () => {
                                patchBundle((prev) => ({
                                  ...prev,
                                  tables: prev.tables.map((tb) =>
                                    tb.id !== currentTable.id
                                      ? tb
                                      : {
                                          ...tb,
                                          rows: tb.rows.filter(
                                            (rw) => rw.id !== row.id
                                          ),
                                        }
                                  ),
                                }));
                                try {
                                  await deleteTableRow(
                                    bundle.trip.id,
                                    currentTable.id,
                                    row.id
                                  );
                                } finally {
                                  await refresh();
                                }
                              }}
                              aria-label="Usuń wiersz"
                              className="p-1 text-[var(--text-secondary)] hover:text-[var(--error)] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>

            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="secondary"
                onClick={async () => {
                  await addTableRow(bundle.trip.id, currentTable.id);
                  await refresh();
                }}
              >
                <Plus className="h-4 w-4" /> Wiersz
              </Button>
              <Button
                variant="secondary"
                onClick={() => setNewColOpen(true)}
              >
                <Plus className="h-4 w-4" /> Kolumna
              </Button>
            </div>
          </>
        )}
      </div>

      <BottomSheet
        open={newTableOpen}
        onClose={() => setNewTableOpen(false)}
        title="Nowa tabela"
      >
        <form onSubmit={handleCreateTable} className="space-y-4">
          <input
            required
            placeholder="np. Kto co bierze na grilla"
            value={newTableTitle}
            onChange={(e) => setNewTableTitle(e.target.value)}
            className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm focus:outline-none focus:border-[var(--text-primary)]"
          />
          <Button type="submit" size="lg">
            Utwórz tabelę
          </Button>
        </form>
      </BottomSheet>

      <BottomSheet
        open={newColOpen}
        onClose={() => setNewColOpen(false)}
        title="Nowa kolumna"
      >
        <form onSubmit={handleAddColumn} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Nazwa kolumny
            </label>
            <input
              required
              placeholder="np. Ilość, Uwagi, Status"
              value={newColTitle}
              onChange={(e) => setNewColTitle(e.target.value)}
              className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm focus:outline-none focus:border-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Typ kolumny
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "text", label: "Tekst" },
                  { id: "checkbox", label: "Checkbox" },
                  { id: "person", label: "Osoba" },
                ] as { id: CustomColumnType; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setNewColType(t.id)}
                  className={`rounded-full py-2 text-xs font-semibold cursor-pointer ${
                    newColType === t.id
                      ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                      : "bg-[var(--surface-low)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <Button type="submit" size="lg">
            Dodaj kolumnę
          </Button>
        </form>
      </BottomSheet>
    </main>
  );
}
