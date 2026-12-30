"use client";

import React, { useEffect, useId, useRef, useState } from "react";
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
 * - Supports touch swipe-down-to-dismiss on the grabber/header area.
 * - Provides ARIA dialog semantics and focus restoration on close.
 * - Compensates for desktop scrollbar width when locking body scroll.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: BottomSheetProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{ startY: number; startTime: number } | null>(
    null
  );
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [vvBox, setVvBox] = useState<{ top: number; height: number } | null>(
    null
  );

  useEffect(() => {
    if (!open) return;

    const prevFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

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

    // Move focus into dialog without scrolling the page
    const focusTimer = window.requestAnimationFrame(() => {
      dialogRef.current?.focus({ preventScroll: true });
    });

    return () => {
      window.cancelAnimationFrame(focusTimer);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      if (vv) {
        vv.removeEventListener("resize", syncViewport);
        vv.removeEventListener("scroll", syncViewport);
      }
      setDragY(0);
      setIsDragging(false);
      dragStateRef.current = null;
      if (prevFocused && prevFocused.isConnected) {
        prevFocused.focus({ preventScroll: true });
      }
    };
  }, [open, onClose]);

  const handleHeaderTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    dragStateRef.current = {
      startY: e.touches[0].clientY,
      startTime: Date.now(),
    };
    setIsDragging(true);
  };

  const handleHeaderTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || e.touches.length !== 1) return;
    const dy = Math.max(0, e.touches[0].clientY - drag.startY);
    setDragY(dy);
  };

  const handleHeaderTouchEnd = () => {
    const drag = dragStateRef.current;
    dragStateRef.current = null;
    setIsDragging(false);
    if (!drag) return;

    const elapsed = Math.max(1, Date.now() - drag.startTime);
    const velocity = dragY / elapsed;
    if (dragY > 75 || (dragY > 24 && velocity > 0.45)) {
      setDragY(0);
      onClose();
    } else {
      setDragY(0);
    }
  };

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
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : "Panel"}
        tabIndex={-1}
        className="w-full max-w-[440px] flex flex-col rounded-t-[32px] bg-[var(--surface-card)] animate-sheet-in overflow-hidden focus:outline-none"
        style={{
          maxHeight: vvBox ? `${Math.max(220, vvBox.height - 16)}px` : "88dvh",
          transform: dragY > 0 ? `translate3d(0, ${dragY}px, 0)` : undefined,
          transition: isDragging
            ? "none"
            : "transform 200ms cubic-bezier(0.2, 0, 0, 1)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="shrink-0 px-6 pt-3 pb-1 touch-none select-none"
          onTouchStart={handleHeaderTouchStart}
          onTouchMove={handleHeaderTouchMove}
          onTouchEnd={handleHeaderTouchEnd}
          onTouchCancel={handleHeaderTouchEnd}
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border-subtle)]" />
          {title && (
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2
                id={titleId}
                className="font-display text-xl font-semibold text-[var(--text-on-surface)] truncate"
              >
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Zamknij"
                className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-high)] transition-colors cursor-pointer"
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
