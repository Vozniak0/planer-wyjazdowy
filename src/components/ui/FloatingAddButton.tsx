"use client";

import React from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Anchors the primary floating action button inside the 440px mobile column
 * across phone, tablet, and desktop viewports while respecting bottom safe-area insets.
 */
export function FloatingAddButton({
  onClick,
  label,
  className,
}: {
  onClick: () => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "fixed z-20 right-5 sm:right-[max(20px,calc(50%-220px+20px))] bottom-[calc(5.25rem+env(safe-area-inset-bottom))] flex h-14 w-14 items-center justify-center rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] shadow-lg hover:bg-[var(--btn-primary-hover)] transition-[transform,opacity,background-color] duration-120 ease-out active:scale-[0.94] touch-manipulation cursor-pointer",
        className
      )}
    >
      <Plus className="h-6 w-6" strokeWidth={2.1} />
    </button>
  );
}
