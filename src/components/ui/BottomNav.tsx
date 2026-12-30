"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Calendar,
  CheckSquare,
  Compass,
  FileText,
  MoreHorizontal,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BottomSheet } from "@/components/ui/BottomSheet";

export function BottomNav({ tripId }: { tripId: string }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  const base = `/trips/${tripId}`;
  const isOverview = pathname === base;
  const isSchedule = pathname.startsWith(`${base}/schedule`);
  const isExpenses = pathname.startsWith(`${base}/expenses`);
  const isMore =
    pathname.startsWith(`${base}/polls`) ||
    pathname.startsWith(`${base}/lists`) ||
    pathname.startsWith(`${base}/tables`) ||
    pathname.startsWith(`${base}/notes`);

  const moreLinks = [
    { href: `${base}/polls`, label: "Ankiety", desc: "Głosowania grupy", icon: BarChart3 },
    { href: `${base}/lists`, label: "Listy", desc: "Checklisty i tabele", icon: CheckSquare },
    { href: `${base}/notes`, label: "Notatki", desc: "Ważne informacje i kody", icon: FileText },
  ];

  return (
    <>
      <nav
        aria-label="Nawigacja główna"
        className="fixed bottom-0 left-1/2 z-30 w-full max-w-[440px] -translate-x-1/2 border-t border-[var(--border-subtle)]/80 bg-[var(--bg-canvas)]/95 backdrop-blur-md px-4 pt-2 pb-[max(12px,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-4 gap-1">
          <Link
            href={base}
            className={cn(
              "flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[11px] font-medium transition-colors touch-manipulation",
              isOverview
                ? "text-[var(--text-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-on-surface)]"
            )}
          >
            <Compass className="h-5 w-5" strokeWidth={isOverview ? 2.2 : 1.65} />
            <span>Przegląd</span>
          </Link>
          <Link
            href={`${base}/schedule`}
            className={cn(
              "flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[11px] font-medium transition-colors touch-manipulation",
              isSchedule
                ? "text-[var(--text-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-on-surface)]"
            )}
          >
            <Calendar className="h-5 w-5" strokeWidth={isSchedule ? 2.2 : 1.65} />
            <span>Plan</span>
          </Link>
          <Link
            href={`${base}/expenses`}
            className={cn(
              "flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[11px] font-medium transition-colors touch-manipulation",
              isExpenses
                ? "text-[var(--text-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-on-surface)]"
            )}
          >
            <Wallet className="h-5 w-5" strokeWidth={isExpenses ? 2.2 : 1.65} />
            <span>Wydatki</span>
          </Link>
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={cn(
              "flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[11px] font-medium transition-colors touch-manipulation cursor-pointer",
              isMore
                ? "text-[var(--text-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-on-surface)]"
            )}
          >
            <MoreHorizontal className="h-5 w-5" strokeWidth={isMore ? 2.2 : 1.65} />
            <span>Więcej</span>
          </button>
        </div>
      </nav>

      <BottomSheet
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title="Moduły wyjazdu"
      >
        <div className="grid grid-cols-1 gap-2.5">
          {moreLinks.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMoreOpen(false)}
                className={cn(
                  "flex items-center gap-4 rounded-[20px] border px-4 py-3.5 transition-colors",
                  active
                    ? "border-[var(--text-primary)] bg-[var(--surface-low)]"
                    : "border-[var(--border-subtle)] bg-[var(--surface-card)] hover:bg-[var(--surface-low)]"
                )}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--badge-bg)] text-[var(--badge-fg)]">
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <div className="text-[15px] font-semibold text-[var(--text-on-surface)]">
                    {item.label}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {item.desc}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </BottomSheet>
    </>
  );
}
