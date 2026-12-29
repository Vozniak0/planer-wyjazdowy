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
        {Array.from({ length: 6 }).map((_, idx) => (
          <Skeleton key={idx} className="h-[92px] rounded-[22px]" />
        ))}
      </div>
    </main>
  );
}
