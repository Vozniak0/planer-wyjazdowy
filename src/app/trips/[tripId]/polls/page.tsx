"use client";

import React, { useState } from "react";
import { Lock, Plus, Trash2, Unlock } from "lucide-react";
import { useTrip } from "@/components/providers/TripProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { TopBar } from "@/components/ui/TopBar";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FloatingAddButton } from "@/components/ui/FloatingAddButton";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { TripModuleSkeleton } from "@/components/ui/Skeleton";
import { formatRatio } from "@/lib/format";
import {
  createPoll,
  deletePoll,
  togglePollClosed,
  togglePollVote,
} from "@/lib/repository/tripRepository";

export default function PollsPage() {
  const { bundle, loading, currentParticipant, refresh, patchBundle } = useTrip();
  const toast = useToast();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [options, setOptions] = useState(["", ""]);
  const [creating, setCreating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (loading || !bundle) {
    return <TripModuleSkeleton variant="polls" />;
  }

  const voterId = currentParticipant?.id ?? bundle.participants[0]?.id ?? "";

  const handleVote = async (pollId: string, optionId: string, isMulti: boolean) => {
    if (!voterId) return;
    // Optimistic instant feedback before Supabase round-trip completes
    patchBundle((prev) => ({
      ...prev,
      polls: prev.polls.map((p) => {
        if (p.id !== pollId || p.is_closed) return p;
        const already = p.votes.find(
          (v) => v.option_id === optionId && v.participant_id === voterId
        );
        if (already) {
          return {
            ...p,
            votes: p.votes.filter((v) => v.id !== already.id),
          };
        }
        const filtered = isMulti
          ? p.votes
          : p.votes.filter((v) => v.participant_id !== voterId);
        return {
          ...p,
          votes: [
            ...filtered,
            {
              id: `optimistic-${optionId}-${voterId}`,
              poll_id: pollId,
              option_id: optionId,
              participant_id: voterId,
              created_at: new Date().toISOString(),
            },
          ],
        };
      }),
    }));
    try {
      await togglePollVote(bundle.trip.id, pollId, optionId, voterId, isMulti);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nie udało się zapisać głosu."
      );
    } finally {
      await refresh();
    }
  };

  const handleToggleClosed = async (pollId: string, nextClosed: boolean) => {
    try {
      await togglePollClosed(bundle.trip.id, pollId, nextClosed);
      await refresh();
      toast.info(nextClosed ? "Zamknięto ankietę" : "Otwarto ankietę");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nie udało się zmienić statusu ankiety."
      );
    }
  };

  const handleDeletePoll = async (pollId: string) => {
    try {
      await deletePoll(bundle.trip.id, pollId);
      setConfirmDeleteId(null);
      await refresh();
      toast.success("Usunięto ankietę");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nie udało się usunąć ankiety."
      );
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = options.map((o) => o.trim()).filter(Boolean);
    if (!question.trim() || cleaned.length < 2) return;
    setCreating(true);
    try {
      await createPoll(bundle.trip.id, {
        question,
        allow_multiple: allowMultiple,
        options: cleaned,
        created_by: currentParticipant?.id ?? null,
      });
      await refresh();
      setQuestion("");
      setAllowMultiple(false);
      setOptions(["", ""]);
      setSheetOpen(false);
      toast.success("Utworzono ankietę");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nie udało się utworzyć ankiety."
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <main className="pb-10">
      <TopBar title="Ankiety" backHref={`/trips/${bundle.trip.id}`} />

      <div className="px-5 space-y-4 mt-1">
        {bundle.polls.length === 0 ? (
          <Card className="py-10 text-center text-sm text-[var(--text-secondary)]">
            Brak ankiet. Utwórz pierwsze głosowanie dla grupy.
          </Card>
        ) : (
          bundle.polls.map((poll) => {
            const uniqueVoters = new Set(poll.votes.map((v) => v.participant_id)).size;
            const totalParticipants = bundle.participants.length;
            const isConfirmingDelete = confirmDeleteId === poll.id;

            return (
              <Card key={poll.id} className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-display text-[17px] font-semibold leading-snug text-[var(--text-on-surface)]">
                      {poll.question}
                    </h2>
                    <div className="mt-1 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                      <span className="font-mono-num">
                        {formatRatio(uniqueVoters, totalParticipants)} głosów
                      </span>
                      <span>·</span>
                      <span>
                        {poll.is_closed
                          ? "zamknięta"
                          : poll.allow_multiple
                            ? "wielokrotny wybór"
                            : "jednokrotny wybór"}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center shrink-0 -mr-2 -mt-1.5">
                    <button
                      type="button"
                      onClick={() => void handleToggleClosed(poll.id, !poll.is_closed)}
                      aria-label={poll.is_closed ? "Otwórz ankietę" : "Zamknij ankietę"}
                      className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-high)] transition-colors cursor-pointer"
                    >
                      {poll.is_closed ? (
                        <Lock className="h-4 w-4" strokeWidth={1.75} />
                      ) : (
                        <Unlock className="h-4 w-4" strokeWidth={1.75} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDeleteId(isConfirmingDelete ? null : poll.id)
                      }
                      aria-label="Usuń ankietę"
                      className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--error)] hover:bg-[var(--error-bg)]/50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>

                {isConfirmingDelete && (
                  <div className="rounded-[18px] bg-[var(--error-bg)]/40 border border-[var(--error)]/30 p-3 space-y-2">
                    <p className="text-xs text-[var(--error)] font-medium">
                      Na pewno usunąć tę ankietę wraz z głosami?
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Anuluj
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => void handleDeletePoll(poll.id)}
                      >
                        Usuń
                      </Button>
                    </div>
                  </div>
                )}

                <div className="space-y-2.5">
                  {poll.options.map((opt) => {
                    const optVotes = poll.votes.filter((v) => v.option_id === opt.id);
                    const pct =
                      totalParticipants > 0
                        ? Math.round((optVotes.length / totalParticipants) * 100)
                        : 0;
                    const myVote = optVotes.some((v) => v.participant_id === voterId);

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={poll.is_closed}
                        onClick={() => handleVote(poll.id, opt.id, poll.allow_multiple)}
                        className={`w-full text-left rounded-[16px] border p-3 transition-colors cursor-pointer disabled:cursor-default ${
                          myVote
                            ? "border-[var(--text-primary)] bg-[var(--surface-low)]"
                            : "border-[var(--border-subtle)] bg-[var(--surface-card)] hover:bg-[var(--surface-low)]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-sm mb-2">
                          <span className={myVote ? "font-semibold text-[var(--text-primary)]" : "text-[var(--text-on-surface)]"}>
                            {opt.label}
                          </span>
                          <span className="font-mono-num text-xs text-[var(--text-secondary)] shrink-0">
                            {formatRatio(optVotes.length, totalParticipants)}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[var(--surface-high)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[var(--text-primary)] transition-all duration-200"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </Card>
            );
          })
        )}
      </div>

      <FloatingAddButton
        label="Nowa ankieta"
        onClick={() => setSheetOpen(true)}
      />

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Nowa ankieta"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Pytanie
            </label>
            <input
              required
              placeholder="np. Gdzie jemy w sobotę?"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm focus:outline-none focus:border-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Opcje odpowiedzi
            </label>
            {options.map((opt, idx) => (
              <input
                key={idx}
                placeholder={`Opcja ${idx + 1}`}
                value={opt}
                onChange={(e) =>
                  setOptions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                }
                className="w-full rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-2.5 text-sm focus:outline-none focus:border-[var(--text-primary)]"
              />
            ))}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setOptions((prev) => [...prev, ""])}
            >
              <Plus className="h-4 w-4" /> Dodaj opcję
            </Button>
          </div>

          <label className="flex items-center gap-3 text-sm text-[var(--text-on-surface)] cursor-pointer">
            <input
              type="checkbox"
              checked={allowMultiple}
              onChange={(e) => setAllowMultiple(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--text-primary)]"
            />
            Zezwól na wybór kilku opcji
          </label>

          <Button type="submit" size="lg" disabled={creating}>
            {creating ? "Tworzenie..." : "Utwórz ankietę"}
          </Button>
        </form>
      </BottomSheet>
    </main>
  );
}
