"use client";

import React, { useState } from "react";
import { Pin, Plus, Trash2 } from "lucide-react";
import { useTrip } from "@/components/providers/TripProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { TopBar } from "@/components/ui/TopBar";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FloatingAddButton } from "@/components/ui/FloatingAddButton";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { formatShortDate } from "@/lib/format";
import { deleteNote, saveNote } from "@/lib/repository/tripRepository";
import type { Note } from "@/types/trip";

export default function NotesPage() {
  const { bundle, loading, currentParticipant, refresh } = useTrip();
  const toast = useToast();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isPinned, setIsPinned] = useState(false);

  if (loading || !bundle) {
    return (
      <div className="px-5 pt-16 text-center text-sm text-[var(--text-secondary)]">
        Wczytywanie notatek...
      </div>
    );
  }

  const nameOf = (id: string | null) =>
    bundle.participants.find((p) => p.id === id)?.display_name ?? "Uczestnik";

  const openNew = () => {
    setEditing(null);
    setTitle("");
    setContent("");
    setIsPinned(false);
    setSheetOpen(true);
  };

  const openEdit = (note: Note) => {
    setEditing(note);
    setTitle(note.title);
    setContent(note.content);
    setIsPinned(note.is_pinned);
    setSheetOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;
    await saveNote(bundle.trip.id, {
      id: editing?.id,
      title,
      content,
      is_pinned: isPinned,
      author_id: editing?.author_id ?? currentParticipant?.id ?? null,
    });
    await refresh();
    setSheetOpen(false);
    toast.success(editing ? "Zapisano notatkę" : "Dodano notatkę");
  };

  const handleDelete = async () => {
    if (!editing) return;
    await deleteNote(bundle.trip.id, editing.id);
    await refresh();
    setSheetOpen(false);
    toast.success("Usunięto notatkę");
  };

  const pinned = bundle.notes.filter((n) => n.is_pinned);
  const regular = bundle.notes.filter((n) => !n.is_pinned);

  const renderNoteCard = (note: Note) => (
    <button
      key={note.id}
      type="button"
      onClick={() => openEdit(note)}
      className="w-full text-left block cursor-pointer"
    >
      <Card className="hover:border-[var(--text-primary)]/40 transition-colors">
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <h3 className="font-display text-base font-semibold text-[var(--text-on-surface)]">
            {note.title}
          </h3>
          {note.is_pinned && (
            <Pin
              className="h-3.5 w-3.5 text-[var(--text-primary)] shrink-0 mt-1"
              strokeWidth={2}
            />
          )}
        </div>
        {note.content && (
          <p className="text-xs text-[var(--text-secondary)] whitespace-pre-line line-clamp-4 leading-relaxed mb-3">
            {note.content}
          </p>
        )}
        <div className="text-[11px] text-[var(--text-secondary)] font-mono-num">
          {nameOf(note.author_id)} · {formatShortDate(note.updated_at)}
        </div>
      </Card>
    </button>
  );

  return (
    <main className="pb-10">
      <TopBar title="Notatki" backHref={`/trips/${bundle.trip.id}`} />

      <div className="px-5 space-y-6 mt-1">
        {bundle.notes.length === 0 ? (
          <Card className="py-10 text-center text-sm text-[var(--text-secondary)]">
            Brak notatek. Zapisz kody, adresy lub ważne informacje.
          </Card>
        ) : (
          <>
            {pinned.length > 0 && (
              <section className="space-y-3">
                <div className="text-xs font-medium text-[var(--text-secondary)] px-1">
                  Przypięte
                </div>
                {pinned.map(renderNoteCard)}
              </section>
            )}
            {regular.length > 0 && (
              <section className="space-y-3">
                {pinned.length > 0 && (
                  <div className="text-xs font-medium text-[var(--text-secondary)] px-1">
                    Pozostałe
                  </div>
                )}
                {regular.map(renderNoteCard)}
              </section>
            )}
          </>
        )}
      </div>

      <FloatingAddButton label="Nowa notatka" onClick={openNew} />

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? "Edytuj notatkę" : "Nowa notatka"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <input
            placeholder="Tytuł"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm font-semibold focus:outline-none focus:border-[var(--text-primary)]"
          />
          <textarea
            rows={5}
            placeholder="Treść notatki..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm leading-relaxed focus:outline-none focus:border-[var(--text-primary)] resize-none"
          />
          <label className="flex items-center gap-3 text-sm text-[var(--text-on-surface)] cursor-pointer">
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--text-primary)]"
            />
            Przypnij na górze
          </label>
          <Button type="submit" size="lg">
            {editing ? "Zapisz zmiany" : "Dodaj notatkę"}
          </Button>
          {editing && (
            <Button variant="danger" size="lg" onClick={handleDelete}>
              <Trash2 className="h-4 w-4" /> Usuń notatkę
            </Button>
          )}
        </form>
      </BottomSheet>
    </main>
  );
}
