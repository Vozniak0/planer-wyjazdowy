"use client";

import React, { useMemo, useState } from "react";
import { ArrowRight, Check, Plus, Trash2 } from "lucide-react";
import { useTrip } from "@/components/providers/TripProvider";
import { TopBar } from "@/components/ui/TopBar";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { BottomSheet } from "@/components/ui/BottomSheet";
import {
  formatCurrency,
  formatShortDate,
  parseAmountToCents,
} from "@/lib/format";
import { simplifyDebts } from "@/lib/expenses/simplifyDebts";
import {
  addExpense,
  clearTripSettlements,
  deleteExpense,
  deleteSettlement,
  recordSettlement,
} from "@/lib/repository/tripRepository";
import type { SplitType } from "@/types/trip";

export default function ExpensesPage() {
  const { bundle, loading, currentParticipant, refresh } = useTrip();
  const [sheetOpen, setSheetOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [paidBy, setPaidBy] = useState("");
  const [splitType, setSplitType] = useState<SplitType>("equal");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const transfers = useMemo(() => {
    if (!bundle) return [];
    return simplifyDebts(bundle.participants, bundle.expenses, bundle.settlements);
  }, [bundle]);

  if (loading || !bundle) {
    return (
      <div className="px-5 pt-16 text-center text-sm text-[var(--text-secondary)]">
        Wczytywanie wydatków...
      </div>
    );
  }

  const { trip, participants, expenses, settlements } = bundle;
  const totalCents = expenses.reduce((sum, e) => sum + e.amount_cents, 0);
  const nameOf = (id: string) =>
    participants.find((p) => p.id === id)?.display_name ?? "Uczestnik";

  const openAddSheet = () => {
    setTitle("");
    setAmountInput("");
    setPaidBy(currentParticipant?.id ?? participants[0]?.id ?? "");
    setSplitType("equal");
    setSelectedIds(participants.map((p) => p.id));
    setCustomAmounts({});
    setFormError("");
    setSheetOpen(true);
  };

  const toggleParticipant = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    const cents = parseAmountToCents(amountInput);
    if (!title.trim() || !cents) {
      setFormError("Podaj tytuł oraz poprawną kwotę większą od 0.");
      return;
    }
    if (!paidBy) {
      setFormError("Wybierz osobę, która zapłaciła.");
      return;
    }

    if (splitType === "equal") {
      if (selectedIds.length === 0) {
        setFormError("Zaznacz przynajmniej jedną osobę do podziału.");
        return;
      }
      setSaving(true);
      await addExpense(trip.id, {
        title,
        amount_cents: cents,
        paid_by: paidBy,
        split_type: "equal",
        expense_date: new Date().toISOString().slice(0, 10),
        participant_ids: selectedIds,
      });
    } else {
      const customSplits = participants.map((p) => ({
        participant_id: p.id,
        amount_cents: customAmounts[p.id]
          ? parseAmountToCents(customAmounts[p.id]) ?? 0
          : 0,
      }));
      const sum = customSplits.reduce((acc, s) => acc + s.amount_cents, 0);
      if (sum !== cents) {
        setFormError(
          `Suma podziału (${formatCurrency(sum, trip.currency)}) musi być równa kwocie wydatku (${formatCurrency(cents, trip.currency)}).`
        );
        return;
      }
      setSaving(true);
      await addExpense(trip.id, {
        title,
        amount_cents: cents,
        paid_by: paidBy,
        split_type: "custom",
        expense_date: new Date().toISOString().slice(0, 10),
        participant_ids: customSplits.filter((s) => s.amount_cents > 0).map((s) => s.participant_id),
        custom_splits: customSplits.filter((s) => s.amount_cents > 0),
      });
    }

    await refresh();
    setSaving(false);
    setSheetOpen(false);
  };

  const handleSettle = async (fromId: string, toId: string, amountCents: number) => {
    await recordSettlement(trip.id, fromId, toId, amountCents);
    await refresh();
  };

  const handleDeleteExpense = async (id: string) => {
    const remainingExpenses = expenses.filter((e) => e.id !== id);
    await deleteExpense(trip.id, id);
    if (remainingExpenses.length === 0 && settlements.length > 0) {
      await clearTripSettlements(trip.id);
    }
    await refresh();
  };

  const handleDeleteSettlement = async (id: string) => {
    await deleteSettlement(trip.id, id);
    await refresh();
  };

  return (
    <main className="pb-10">
      <TopBar title="Wydatki" backHref={`/trips/${trip.id}`} />

      <div className="px-5 space-y-6">
        {/* Hero total */}
        <section className="text-center py-4">
          <div className="font-mono-num text-[38px] font-bold leading-none tracking-tight text-[var(--text-primary)]">
            {formatCurrency(totalCents, trip.currency, false)}
          </div>
          <div className="mt-2 text-xs text-[var(--text-secondary)]">
            łączne wydatki · {trip.currency}
          </div>
        </section>

        {/* Simplified settlements card */}
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-base font-semibold text-[var(--text-on-surface)]">
              Rozliczenia
            </h2>
            <span className="font-mono-num text-xs text-[var(--text-secondary)]">
              {transfers.length === 0 ? "0 przelewów" : `${transfers.length} przelewów`}
            </span>
          </div>

          {transfers.length === 0 ? (
            <div className="flex items-center gap-2 text-sm text-[var(--success)] py-2">
              <Check className="h-4 w-4" strokeWidth={2.2} />
              Wszyscy są rozliczeni!
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]/70">
              {transfers.map((t, idx) => (
                <div
                  key={`${t.fromParticipantId}-${t.toParticipantId}-${idx}`}
                  className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-medium text-[var(--text-on-surface)]">
                      <span>{nameOf(t.fromParticipantId)}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[var(--text-secondary)] shrink-0" />
                      <span>{nameOf(t.toParticipantId)}</span>
                    </div>
                    <div className="font-mono-num text-xs font-bold text-[var(--text-primary)] mt-0.5">
                      {formatCurrency(t.amountCents, trip.currency)}
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      handleSettle(t.fromParticipantId, t.toParticipantId, t.amountCents)
                    }
                  >
                    Rozlicz
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Expense history */}
        <section>
          <h2 className="font-display text-sm font-semibold text-[var(--text-secondary)] mb-3 px-1">
            Historia wydatków
          </h2>
          {expenses.length === 0 ? (
            <Card className="py-8 text-center text-sm text-[var(--text-secondary)]">
              Brak wpisanych wydatków.
            </Card>
          ) : (
            <div className="space-y-2.5">
              {expenses.map((exp) => (
                <Card
                  key={exp.id}
                  className="flex items-center justify-between gap-3 py-4"
                >
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold text-[var(--text-on-surface)] truncate">
                      {exp.title}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                      Zapłacił(a) {nameOf(exp.paid_by)} ·{" "}
                      {exp.split_type === "equal"
                        ? `na ${exp.splits.length} os.`
                        : "podział własny"}{" "}
                      · {formatShortDate(exp.expense_date)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="font-mono-num text-sm font-bold text-[var(--text-primary)]">
                      {formatCurrency(exp.amount_cents, trip.currency, false)}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteExpense(exp.id)}
                      aria-label="Usuń wydatek"
                      className="p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--error)] hover:bg-[var(--error-bg)]/50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.65} />
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>

        {settlements.length > 0 && (
          <section>
            <h2 className="font-display text-sm font-semibold text-[var(--text-secondary)] mb-2 px-1">
              Oznaczone jako spłacone
            </h2>
            <div className="space-y-2">
              {settlements.map((st) => (
                <div
                  key={st.id}
                  className="rounded-[18px] bg-[var(--surface-low)] border border-[var(--border-subtle)]/60 px-4 py-3 flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]"
                >
                  <span className="truncate">
                    {nameOf(st.from_participant_id)} → {nameOf(st.to_participant_id)}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono-num font-bold text-[var(--success)]">
                      {formatCurrency(st.amount_cents, trip.currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteSettlement(st.id)}
                      aria-label="Cofnij rozliczenie"
                      className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--error)] hover:bg-[var(--error-bg)]/50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.65} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <Button
        variant="fab"
        aria-label="Dodaj wydatek"
        onClick={openAddSheet}
        className="fixed bottom-24 right-5 z-20"
      >
        <Plus className="h-6 w-6" strokeWidth={2} />
      </Button>

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Dodaj wydatek"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Za co?
            </label>
            <input
              required
              placeholder="np. Paliwo, zakupy, pizza"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm focus:outline-none focus:border-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Kwota ({trip.currency})
              </label>
              <input
                required
                inputMode="decimal"
                placeholder="0,00"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full min-w-0 max-w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm font-mono-num focus:outline-none focus:border-[var(--text-primary)]"
              />
            </div>
            <div className="min-w-0">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Kto zapłacił?
              </label>
              <select
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value)}
                className="w-full min-w-0 max-w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-3 py-3 text-sm focus:outline-none focus:border-[var(--text-primary)]"
              >
                {participants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.display_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-full bg-[var(--surface-low)] p-1 border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setSplitType("equal")}
              className={`rounded-full py-2 text-xs font-semibold cursor-pointer ${
                splitType === "equal"
                  ? "bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              Po równo
            </button>
            <button
              type="button"
              onClick={() => setSplitType("custom")}
              className={`rounded-full py-2 text-xs font-semibold cursor-pointer ${
                splitType === "custom"
                  ? "bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              Kwoty własne
            </button>
          </div>

          {splitType === "equal" ? (
            <div className="flex flex-wrap gap-2">
              {participants.map((p) => {
                const active = selectedIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleParticipant(p.id)}
                    className={`rounded-full px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                        : "bg-[var(--surface-low)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                    }`}
                  >
                    {p.display_name}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {participants.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3">
                  <span className="text-sm text-[var(--text-on-surface)]">
                    {p.display_name}
                  </span>
                  <input
                    inputMode="decimal"
                    placeholder="0,00"
                    value={customAmounts[p.id] ?? ""}
                    onChange={(e) =>
                      setCustomAmounts((prev) => ({ ...prev, [p.id]: e.target.value }))
                    }
                    className="w-28 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-3 py-2 text-right text-sm font-mono-num focus:outline-none focus:border-[var(--text-primary)]"
                  />
                </div>
              ))}
            </div>
          )}

          {formError && <p className="text-xs text-[var(--error)]">{formError}</p>}

          <Button type="submit" size="lg" disabled={saving}>
            {saving ? "Dodawanie..." : "Zapisz wydatek"}
          </Button>
        </form>
      </BottomSheet>
    </main>
  );
}
