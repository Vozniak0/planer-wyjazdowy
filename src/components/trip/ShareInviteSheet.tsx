"use client";

import React, { useState } from "react";
import { Check, Copy, Link2, RefreshCw, Share } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/providers/ToastProvider";
import { resetInviteCode } from "@/lib/repository/tripRepository";
import type { Trip } from "@/types/trip";

export function ShareInviteSheet({
  open,
  onClose,
  trip,
  isOwner,
  isDemo,
  onUpdated,
}: {
  open: boolean;
  onClose: () => void;
  trip: Trip;
  isOwner: boolean;
  isDemo: boolean;
  onUpdated: () => Promise<void>;
}) {
  const toast = useToast();
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const [resetting, setResetting] = useState(false);

  const inviteUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/join/${trip.invite_code}`
      : `/join/${trip.invite_code}`;

  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const copyText = async (text: string, type: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      toast.success(type === "code" ? "Skopiowano kod" : "Skopiowano link zaproszenia");
      setTimeout(() => setCopied(null), 1800);
    } catch {
      toast.error("Nie udało się skopiować do schowka.");
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: `${trip.title} · Planer Wyjazdowy`,
        text: `Dołącz do wyjazdu „${trip.title}” (kod: ${trip.invite_code})`,
        url: inviteUrl,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      toast.error("Nie udało się otworzyć arkusza udostępniania.");
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await resetInviteCode(trip.id);
      await onUpdated();
      toast.success("Wygenerowano nowy kod zaproszenia");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Nie udało się zresetować kodu zaproszenia."
      );
    } finally {
      setResetting(false);
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Zaproś na wyjazd">
      <p className="text-sm text-[var(--text-secondary)] mb-5">
        Wyślij link lub kod znajomym. Mogą dołączyć jako gość bez zakładania konta.
      </p>

      <div className="rounded-[20px] bg-[var(--surface-low)] border border-[var(--border-subtle)] p-4 mb-4 flex items-center justify-between gap-3">
        <div>
          <div className="text-xs text-[var(--text-secondary)] mb-1">
            Kod zaproszenia
          </div>
          <div className="font-mono-num text-2xl font-bold tracking-[0.14em] text-[var(--text-primary)]">
            {trip.invite_code}
          </div>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => copyText(trip.invite_code, "code")}
        >
          {copied === "code" ? (
            <>
              <Check className="h-4 w-4" /> Skopiowano
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" /> Kopiuj
            </>
          )}
        </Button>
      </div>

      <div className="rounded-[20px] bg-[var(--surface-low)] border border-[var(--border-subtle)] p-4 mb-5 flex items-center gap-3">
        <Link2 className="h-4 w-4 text-[var(--text-secondary)] shrink-0" />
        <span className="text-xs font-mono-num text-[var(--text-on-surface)] truncate">
          {inviteUrl}
        </span>
      </div>

      <div className="space-y-2.5">
        {canNativeShare && (
          <Button size="lg" onClick={() => void handleNativeShare()}>
            <Share className="h-4 w-4" strokeWidth={1.9} />
            Udostępnij zaproszenie
          </Button>
        )}

        <Button
          variant={canNativeShare ? "secondary" : "primary"}
          size="lg"
          onClick={() => copyText(inviteUrl, "link")}
        >
          {copied === "link" ? "Link skopiowany" : "Skopiuj link zaproszenia"}
        </Button>

        {isOwner && !isDemo && (
          <Button
            variant="ghost"
            size="lg"
            disabled={resetting}
            onClick={() => void handleReset()}
          >
            <RefreshCw className={`h-4 w-4 ${resetting ? "animate-spin" : ""}`} />
            {resetting ? "Generowanie..." : "Wygeneruj nowy kod"}
          </Button>
        )}
      </div>
    </BottomSheet>
  );
}
