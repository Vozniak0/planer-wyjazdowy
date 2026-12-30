"use client";

import React, { useState } from "react";
import { Check, Pencil, Plus, Trash2, User, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/providers/ToastProvider";
import {
  addManualParticipant,
  removeParticipant,
  renameParticipant,
} from "@/lib/repository/tripRepository";
import type { Participant } from "@/types/trip";

export function ParticipantsManager({
  tripId,
  participants,
  currentParticipant,
  isOwner,
  isDemo,
  onChanged,
}: {
  tripId: string;
  participants: Participant[];
  currentParticipant: Participant | null;
  isOwner: boolean;
  isDemo: boolean;
  onChanged: () => Promise<void>;
}) {
  const toast = useToast();
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner || !newName.trim()) return;
    setAdding(true);
    try {
      await addManualParticipant(tripId, newName);
      setNewName("");
      await onChanged();
      toast.success("Dodano uczestnika");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nie udało się dodać uczestnika."
      );
    } finally {
      setAdding(false);
    }
  };

  const handleRename = async (participantId: string) => {
    if (!isOwner || !editingName.trim()) {
      setEditingId(null);
      return;
    }
    try {
      await renameParticipant(tripId, participantId, editingName);
      setEditingId(null);
      await onChanged();
      toast.success("Zmieniono nazwę");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nie udało się zmienić nazwy."
      );
    }
  };

  const handleRemove = async (participantId: string) => {
    if (!isOwner) return;
    try {
      await removeParticipant(tripId, participantId);
      setConfirmRemoveId(null);
      await onChanged();
      toast.info("Usunięto uczestnika");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nie udało się usunąć uczestnika."
      );
    }
  };

  return (
    <div>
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

      {isOwner && !isDemo && (
        <form onSubmit={handleAdd} className="flex gap-2 mb-3">
          <input
            enterKeyHint="done"
            placeholder="Dodaj uczestnika ręcznie..."
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="flex-1 min-w-0 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-2.5 text-xs text-[var(--text-on-surface)] focus:outline-none focus:border-[var(--text-primary)]"
          />
          <Button
            type="submit"
            size="sm"
            disabled={adding || !newName.trim()}
            className="h-11 w-11 p-0 shrink-0"
            aria-label="Dodaj uczestnika"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </form>
      )}

      <div className="space-y-1.5 mb-5">
        {participants.map((p) => {
          const isUnclaimed = !p.user_id && p.role !== "owner";
          const isEditing = editingId === p.id;
          const isConfirmingRemove = confirmRemoveId === p.id;
          return (
            <div
              key={p.id}
              className="rounded-[14px] bg-[var(--surface-low)] border border-[var(--border-subtle)]/80 px-3 py-2 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                {isEditing ? (
                  <div className="flex items-center gap-1 flex-1 min-w-0">
                    <input
                      enterKeyHint="done"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void handleRename(p.id);
                        } else if (e.key === "Escape") {
                          setEditingId(null);
                        }
                      }}
                      className="flex-1 min-w-0 rounded-[10px] border border-[var(--text-primary)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleRename(p.id)}
                      aria-label="Zapisz nazwę"
                      className="-my-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--success)] hover:bg-[var(--surface-high)] transition-colors cursor-pointer"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      aria-label="Anuluj"
                      className="-my-1.5 -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-high)] transition-colors cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2 min-w-0 py-1">
                      <User className="h-3.5 w-3.5 text-[var(--text-secondary)] shrink-0" />
                      <span className="font-medium text-[var(--text-on-surface)] truncate">
                        {p.display_name}
                      </span>
                      {p.role === "owner" && (
                        <span className="text-[10px] text-[var(--text-secondary)] shrink-0">
                          właściciel
                        </span>
                      )}
                      {isUnclaimed && (
                        <span className="rounded-full bg-[var(--badge-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--badge-fg)] shrink-0">
                          nieprzypisany
                        </span>
                      )}
                    </div>
                    {isOwner && !isDemo && (
                      <div className="flex items-center shrink-0 -mr-2 -my-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmRemoveId(null);
                            setEditingId(p.id);
                            setEditingName(p.display_name);
                          }}
                          aria-label={`Zmień nazwę ${p.display_name}`}
                          className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-high)] transition-colors cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" strokeWidth={1.65} />
                        </button>
                        {p.role !== "owner" && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmRemoveId(isConfirmingRemove ? null : p.id)
                            }
                            aria-label={`Usuń uczestnika ${p.display_name}`}
                            className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--error)] hover:bg-[var(--error-bg)]/50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.65} />
                          </button>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>

              {isConfirmingRemove && (
                <div className="mt-2 pt-2 border-t border-[var(--error)]/25 space-y-2">
                  <p className="text-[11px] text-[var(--error)] leading-snug">
                    Usunąć <strong>{p.display_name}</strong>? Powiązane wydatki i rozliczenia tej osoby również zostaną usunięte.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmRemoveId(null)}
                    >
                      Anuluj
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => void handleRemove(p.id)}
                    >
                      Usuń
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
