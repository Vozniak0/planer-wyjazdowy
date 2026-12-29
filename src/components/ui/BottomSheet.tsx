"use client";

import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

/**
 * Stable mobile bottom sheet:
 * - Tracks `window.visualViewport` directly (top + height) with NO competing
 *   CSS transition so it moves cleanly with the OS keyboard without bouncing.
 * - Uses a sticky header + scrollable body so adding/removing rows inside the
 *   sheet never jumps the drag handle or title.
 * - Compensates for desktop scrollbar width when locking body scroll.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: BottomSheetProps) {
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const [vvBox, setVvBox] = useState<{ top: number; height: number } | null>(
    null
  );

  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);

    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const syncViewport = () => {
      const vv = window.visualViewport;
      if (!vv) {
        setVvBox(null);
        return;
      }
      setVvBox({
        top: Math.max(0, Math.round(vv.offsetTop)),
        height: Math.max(240, Math.round(vv.height)),
      });
    };

    syncViewport();
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener("resize", syncViewport);
      vv.addEventListener("scroll", syncViewport);
    }

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      if (vv) {
        vv.removeEventListener("resize", syncViewport);
        vv.removeEventListener("scroll", syncViewport);
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-x-0 z-50 flex items-end justify-center animate-fade-in"
      style={{
        backgroundColor: "var(--scrim)",
        top: vvBox ? `${vvBox.top}px` : 0,
        height: vvBox ? `${vvBox.height}px` : "100dvh",
      }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] flex flex-col rounded-t-[32px] bg-[var(--surface-card)] animate-sheet-in overflow-hidden"
        style={{
          maxHeight: vvBox ? `${Math.max(220, vvBox.height - 16)}px` : "88dvh",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-6 pt-3 pb-1">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border-subtle)]" />
          {title && (
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold text-[var(--text-on-surface)] truncate">
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Zamknij"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-high)] transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>
          )}
        </div>

        <div
          ref={scrollBodyRef}
          className="flex-1 overflow-y-auto overscroll-contain px-6 pt-1 pb-[max(1.75rem,env(safe-area-inset-bottom))]"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
