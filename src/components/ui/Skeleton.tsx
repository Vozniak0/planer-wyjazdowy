import React from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-[16px] bg-[var(--surface-high)]/75",
        className
      )}
    />
  );
}

export function TripOverviewSkeleton() {
  return (
    <main className="px-5 pt-5 pb-6" aria-label="Wczytywanie wyjazdu">
      <div className="flex items-center justify-between mb-10">
        <Skeleton className="h-10 w-10 rounded-full" />
        <Skeleton className="h-5 w-32 rounded-full" />
        <div className="flex gap-1">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-10 w-10 rounded-full" />
        </div>
      </div>

      <div className="flex flex-col items-center mb-12">
        <Skeleton className="h-16 w-24 rounded-[18px]" />
        <Skeleton className="h-4 w-28 mt-3 rounded-full" />
      </div>

      <div className="space-y-6 px-1 mb-10">
        <div>
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-3 w-20 mt-2" />
        </div>
        <div className="flex items-center gap-3.5">
          <Skeleton className="h-7 w-7 rounded-full" />
          <div>
            <Skeleton className="h-6 w-16" />
            <Skeleton className="h-3 w-28 mt-1.5" />
          </div>
        </div>
        <div>
          <Skeleton className="h-6 w-10" />
          <Skeleton className="h-3 w-24 mt-1.5" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, idx) => (
          <Skeleton key={idx} className="h-[92px] rounded-[22px]" />
        ))}
        <Skeleton className="col-span-2 h-[92px] rounded-[22px]" />
      </div>
    </main>
  );
}

export function TripModuleSkeleton({
  variant,
}: {
  variant: "schedule" | "expenses" | "polls" | "lists" | "notes";
}) {
  return (
    <main className="pb-10" aria-label="Wczytywanie modułu">
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <div className="flex items-center gap-2">
          <Skeleton className="h-11 w-11 -ml-2.5 rounded-full" />
          <Skeleton className="h-6 w-36 rounded-full" />
        </div>
        {variant === "lists" && <Skeleton className="h-9 w-20 rounded-full" />}
      </div>

      {variant === "schedule" && (
        <>
          <div className="flex gap-2 px-5 pb-4 pt-1">
            <Skeleton className="h-12 w-24 rounded-full shrink-0" />
            <Skeleton className="h-12 w-24 rounded-full shrink-0" />
            <Skeleton className="h-12 w-24 rounded-full shrink-0" />
          </div>
          <div className="px-5 space-y-3 mt-1">
            <Skeleton className="h-24 w-full rounded-[24px]" />
            <Skeleton className="h-24 w-full rounded-[24px]" />
            <Skeleton className="h-20 w-full rounded-[24px]" />
          </div>
        </>
      )}

      {variant === "expenses" && (
        <div className="px-5 space-y-6">
          <div className="flex flex-col items-center py-4">
            <Skeleton className="h-10 w-40 rounded-[16px]" />
            <Skeleton className="h-3.5 w-28 mt-2.5 rounded-full" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-14 w-28 rounded-[18px] shrink-0" />
            <Skeleton className="h-14 w-28 rounded-[18px] shrink-0" />
            <Skeleton className="h-14 w-28 rounded-[18px] shrink-0" />
          </div>
          <Skeleton className="h-36 w-full rounded-[24px]" />
          <div className="space-y-2.5">
            <Skeleton className="h-4 w-32 rounded-full" />
            <Skeleton className="h-20 w-full rounded-[24px]" />
            <Skeleton className="h-20 w-full rounded-[24px]" />
          </div>
        </div>
      )}

      {variant === "polls" && (
        <div className="px-5 space-y-4 mt-1">
          <Skeleton className="h-48 w-full rounded-[24px]" />
          <Skeleton className="h-44 w-full rounded-[24px]" />
        </div>
      )}

      {variant === "lists" && (
        <>
          <div className="flex gap-2 px-5 pb-4 pt-1">
            <Skeleton className="h-9 w-28 rounded-full shrink-0" />
            <Skeleton className="h-9 w-24 rounded-full shrink-0" />
            <Skeleton className="h-9 w-24 rounded-full shrink-0" />
          </div>
          <div className="px-5 space-y-4">
            <div className="flex gap-2">
              <Skeleton className="h-12 flex-1 rounded-full" />
              <Skeleton className="h-12 w-12 rounded-full shrink-0" />
            </div>
            <Skeleton className="h-56 w-full rounded-[24px]" />
          </div>
        </>
      )}

      {variant === "notes" && (
        <div className="px-5 space-y-3 mt-1">
          <Skeleton className="h-32 w-full rounded-[24px]" />
          <Skeleton className="h-28 w-full rounded-[24px]" />
          <Skeleton className="h-28 w-full rounded-[24px]" />
        </div>
      )}
    </main>
  );
}
