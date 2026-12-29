import React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[24px] bg-[var(--surface-card)] border border-[var(--border-subtle)]/70 p-5",
        className
      )}
      {...props}
    />
  );
}
