"use client";

import React from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export function TopBar({
  title,
  backHref,
  right,
}: {
  title: string;
  backHref?: string;
  right?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between bg-[var(--bg-canvas)]/92 backdrop-blur-sm px-5 pt-5 pb-3">
      <div className="flex items-center gap-2 min-w-0">
        {backHref && (
          <Link
            href={backHref}
            aria-label="Wróć"
            className="-ml-2.5 flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-high)] hover:text-[var(--text-on-surface)] transition-colors"
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={1.75} />
          </Link>
        )}
        <h1 className="font-display text-[22px] font-semibold tracking-tight text-[var(--text-on-surface)] truncate">
          {title}
        </h1>
      </div>
      {right && <div className="flex items-center gap-1 shrink-0">{right}</div>}
    </header>
  );
}
