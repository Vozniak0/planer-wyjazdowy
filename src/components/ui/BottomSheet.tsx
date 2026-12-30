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
 * Stable, interactive mobile & desktop bottom sheet:
 * - Supports pointer drag (touch, mouse, stylus) on the grabber/header in BOTH
 *   directions: drag UP to expand to full height (with subtle rubber-band at max),
 *   drag DOWN to collapse or dismiss.
 * - Keeps `.animate-sheet-in` on a separate outer wrapper so CSS `@keyframes`
 *   never overrides the live inline `transform` / `height` during dragging.
 * - Stores `onClose` in a ref so parent re-renders while editing inputs inside
 *   the sheet never reset drag state, re-lock scroll, or steal input focus.
 * - Tracks `window.visualViewport` directly so it moves cleanly with the OS
 *   keyboard without bouncing.
 * - Provides ARIA dialog semantics and focus restoration on close.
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
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const dragRef = useRef<{
    pointerId: number;
    startY: number;
    startTime: number;
    startHeight: number;
    wasExpanded: boolean;
    lastDy: number;
  } | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [translateY, setTranslateY] = useState(0);
  const [liveHeight, setLiveHeight] = useState<number | null>(null);
  const [viewportMetrics, setViewportMetrics] = useState<{
    visibleHeight: number;
    keyboardInset: number;
  } | null>(null);

  useEffect(() => {
    if (!open) return;

    const prevFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);

    // Robust iOS + desktop body scroll lock:
    // Using `position: fixed` prevents iOS Safari from scrolling the background
    // page when focusing an input inside the sheet, and preserves scrollY on close.
    const savedScrollY = window.scrollY;
    const prevBodyStyle = {
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top: document.body.style.top,
      left: document.body.style.left,
      right: document.body.style.right,
      width: document.body.style.width,
      paddingRight: document.body.style.paddingRight,
    };
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${savedScrollY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const isFormControlFocused = () => {
      const el = document.activeElement;
      if (!el) return false;
      const tag = el.tagName;
      return (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        (el instanceof HTMLElement && el.isContentEditable)
      );
    };

    const syncViewport = () => {
      const layoutH = window.innerHeight;
      const vv = window.visualViewport;
      if (!vv) {
        setViewportMetrics({ visibleHeight: layoutH, keyboardInset: 0 });
        return;
      }

      const vvH = Math.round(vv.height);
      const vvTop = Math.max(0, Math.round(vv.offsetTop));
      // An iOS software keyboard is >= 220px tall, whereas Safari's collapsible
      // bottom toolbar alone can be ~80-120px. Also, once focus leaves all form
      // controls (e.g. tapping ✓ Done), the keyboard is closing/closed.
      const keyboardOpen = isFormControlFocused() && vvH < layoutH - 150;

      if (!keyboardOpen) {
        // If vvH is still small because the keyboard is mid-dismiss animation,
        // fall back to layoutH so the sheet never stays clipped to keyboard height.
        const safeH = vvH >= layoutH - 150 ? Math.min(vvH, layoutH) : layoutH;
        setViewportMetrics({
          visibleHeight: Math.max(240, safeH),
          keyboardInset: 0,
        });
        return;
      }

      // Distance from the bottom of the layout viewport to the bottom of the
      // visible area above the OS keyboard.
      const inset = Math.max(0, layoutH - (vvTop + vvH));
      setViewportMetrics({
        visibleHeight: Math.max(240, vvH),
        keyboardInset: inset,
      });
    };

    const recoveryTimers: number[] = [];
    const clearRecoveryTimers = () => {
      for (const id of recoveryTimers) window.clearTimeout(id);
      recoveryTimers.length = 0;
    };

    const scheduleSyncSequence = (delays: number[], resetScroll: boolean) => {
      clearRecoveryTimers();
      for (const delay of delays) {
        const id = window.setTimeout(() => {
          if (resetScroll && !isFormControlFocused()) {
            window.scrollTo(0, 0);
          }
          syncViewport();
        }, delay);
        recoveryTimers.push(id);
      }
    };

    const onFocusIn = () => {
      if (isFormControlFocused()) {
        scheduleSyncSequence([60, 200, 420], false);
      }
    };

    const onFocusOut = () => {
      // Immediately clear keyboard skirt on next frame if focus left all inputs
      // (e.g. user tapped ✓ Done on iOS keyboard bar), then re-sync after animation.
      window.requestAnimationFrame(() => {
        if (!isFormControlFocused()) {
          window.scrollTo(0, 0);
          syncViewport();
        }
      });
      scheduleSyncSequence([80, 220, 480], true);
    };

    syncViewport();
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener("resize", syncViewport);
      vv.addEventListener("scroll", syncViewport);
    }
    window.addEventListener("resize", syncViewport);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);

    // Move focus into dialog without scrolling the page (only on initial open)
    const focusTimer = window.requestAnimationFrame(() => {
      dialogRef.current?.focus({ preventScroll: true });
    });

    return () => {
      window.cancelAnimationFrame(focusTimer);
      clearRecoveryTimers();
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", syncViewport);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      if (vv) {
        vv.removeEventListener("resize", syncViewport);
        vv.removeEventListener("scroll", syncViewport);
      }

      document.body.style.overflow = prevBodyStyle.overflow;
      document.body.style.position = prevBodyStyle.position;
      document.body.style.top = prevBodyStyle.top;
      document.body.style.left = prevBodyStyle.left;
      document.body.style.right = prevBodyStyle.right;
      document.body.style.width = prevBodyStyle.width;
      document.body.style.paddingRight = prevBodyStyle.paddingRight;
      window.scrollTo(0, savedScrollY);

      dragRef.current = null;
      setIsDragging(false);
      setExpanded(false);
      setTranslateY(0);
      setLiveHeight(null);
      setViewportMetrics(null);
      if (prevFocused && prevFocused.isConnected) {
        prevFocused.focus({ preventScroll: true });
      }
    };
  }, [open]);

  const getMaxSheetHeight = () => {
    const vh =
      viewportMetrics?.visibleHeight ??
      (typeof window !== "undefined" ? window.innerHeight : 760);
    return Math.max(240, Math.round(vh - 16));
  };

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    // Let the close button handle its own click cleanly
    if ((e.target as HTMLElement).closest("button")) return;

    const sheetEl = dialogRef.current;
    if (!sheetEl) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      startTime: Date.now(),
      startHeight: sheetEl.getBoundingClientRect().height,
      wasExpanded: expanded,
      lastDy: 0,
    };
    setIsDragging(true);
  };

  const handleHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dy = e.clientY - drag.startY;
    drag.lastDy = dy;
    const maxH = getMaxSheetHeight();

    if (dy < 0) {
      // Dragging UP: expand height smoothly toward maxH; rubber-band if already at max
      const upward = -dy;
      const targetH = drag.startHeight + upward;
      if (targetH <= maxH) {
        setLiveHeight(Math.round(targetH));
        setTranslateY(0);
      } else {
        const overflow = targetH - maxH;
        const damped = Math.round(Math.min(28, overflow * 0.2));
        setLiveHeight(maxH);
        setTranslateY(-damped);
      }
    } else {
      // Dragging DOWN
      if (drag.wasExpanded) {
        const collapsedFloor = Math.max(240, Math.round(maxH * 0.58));
        const shrinkRange = Math.max(0, drag.startHeight - collapsedFloor);
        if (dy <= shrinkRange) {
          setLiveHeight(Math.round(drag.startHeight - dy));
          setTranslateY(0);
        } else {
          setLiveHeight(collapsedFloor);
          setTranslateY(Math.round(dy - shrinkRange));
        }
      } else {
        setLiveHeight(null);
        setTranslateY(Math.round(dy));
      }
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const dy = drag.lastDy;
    const elapsed = Math.max(1, Date.now() - drag.startTime);
    const velocity = dy / elapsed; // positive = down, negative = up
    const wasExpanded = drag.wasExpanded;

    dragRef.current = null;
    setIsDragging(false);

    if (dy < -48 || (dy < -18 && velocity < -0.35)) {
      // Snap to expanded full-height detent
      setExpanded(true);
      setLiveHeight(null);
      setTranslateY(0);
      return;
    }

    if (dy > 75 || (dy > 24 && velocity > 0.45)) {
      if (wasExpanded && dy < 180 && velocity < 0.85) {
        // Collapse from expanded back to default detent
        setExpanded(false);
        setLiveHeight(null);
        setTranslateY(0);
        return;
      }
      // Dismiss sheet (blur any active input so iOS keyboard closes cleanly)
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setExpanded(false);
      setLiveHeight(null);
      setTranslateY(0);
      onCloseRef.current();
      return;
    }

    // Spring back to current detent
    setLiveHeight(null);
    setTranslateY(0);
  };

  if (!open) return null;

  const maxH = getMaxSheetHeight();
  const keyboardInset = viewportMetrics?.keyboardInset ?? 0;
  const scrimOpacity =
    translateY > 0 ? Math.max(0.15, 1 - translateY / 320) : 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center animate-fade-in"
      onClick={() => onCloseRef.current()}
    >
      {/* Full-viewport scrim (extends beyond safe areas so iOS keyboard/toolbar never reveals the page underneath) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -inset-y-24 inset-x-0"
        style={{
          backgroundColor: "var(--scrim)",
          opacity: scrimOpacity,
          transition: isDragging ? "none" : "opacity 200ms ease-out",
        }}
      />

      {/* Separate entrance animation wrapper so CSS keyframes never override live drag transform */}
      <div className="relative z-10 w-full max-w-[440px] flex flex-col justify-end animate-sheet-in">
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
          aria-label={title ? undefined : "Panel"}
          data-expanded={expanded ? "true" : "false"}
          tabIndex={-1}
          className="w-full flex flex-col rounded-t-[32px] bg-[var(--surface-card)] overflow-hidden focus:outline-none"
          style={{
            maxHeight: `${maxH}px`,
            height:
              liveHeight !== null
                ? `${liveHeight}px`
                : expanded
                  ? `${maxH}px`
                  : undefined,
            transform:
              translateY !== 0 ? `translate3d(0, ${translateY}px, 0)` : undefined,
            transition: isDragging
              ? "none"
              : "transform 220ms cubic-bezier(0.2, 0, 0, 1), height 220ms cubic-bezier(0.2, 0, 0, 1)",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            data-sheet-handle="true"
            className="shrink-0 px-6 pt-3 pb-1 touch-none select-none cursor-grab active:cursor-grabbing"
            onPointerDown={handleHeaderPointerDown}
            onPointerMove={handleHeaderPointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
          >
            <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-[var(--border-subtle)]" />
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
                  onClick={() => onCloseRef.current()}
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

        {/* Opaque skirt behind the iOS keyboard & translucent accessory bar so the underlying page never bleeds through */}
        {keyboardInset > 0 && translateY <= 0 && (
          <div
            aria-hidden="true"
            data-keyboard-skirt="true"
            className="w-full shrink-0 bg-[var(--surface-card)]"
            style={{ height: `${keyboardInset}px` }}
            onClick={(e) => e.stopPropagation()}
          />
        )}
      </div>
    </div>
  );
}
