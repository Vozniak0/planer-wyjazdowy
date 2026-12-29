"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: BottomSheetProps) {
  const [viewportOffset, setViewportOffset] = useState<{
    bottomInset: number;
    maxHeight: number | null;
  }>({ bottomInset: 0, maxHeight: null });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const updateViewport = () => {
      const vv = window.visualViewport;
      if (!vv) {
        setViewportOffset({ bottomInset: 0, maxHeight: null });
        return;
      }
      const bottomInset = Math.max(
        0,
        Math.round(window.innerHeight - vv.height - vv.offsetTop)
      );
      const maxHeight = Math.max(220, Math.round(vv.height - 20));
      setViewportOffset({ bottomInset, maxHeight });
    };

    updateViewport();
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener("resize", updateViewport);
      vv.addEventListener("scroll", updateViewport);
    }

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      if (vv) {
        vv.removeEventListener("resize", updateViewport);
        vv.removeEventListener("scroll", updateViewport);
      }
    };
  }, [open, onClose]);

  const handleFocusCapture = (e: React.FocusEvent<HTMLDivElement>) => {
    const target = e.target;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement
    ) {
      setTimeout(() => {
        target.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 220);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center animate-fade-in"
      style={{
        backgroundColor: "var(--scrim)",
        paddingBottom: viewportOffset.bottomInset,
        transition: "padding-bottom 160ms ease-out",
      }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] overflow-y-auto overscroll-contain rounded-t-[32px] bg-[var(--surface-card)] px-6 pt-3 pb-[max(2rem,env(safe-area-inset-bottom))] animate-sheet-in"
        style={{
          maxHeight: viewportOffset.maxHeight
            ? `${viewportOffset.maxHeight}px`
            : "90dvh",
          scrollPaddingBottom: "24px",
        }}
        onFocusCapture={handleFocusCapture}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--border-subtle)]" />
        {title && (
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[var(--text-on-surface)]">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Zamknij"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-high)] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
