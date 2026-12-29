"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "fab";
  size?: "sm" | "md" | "lg";
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-semibold transition-[transform,opacity,background-color,color] duration-120 ease-out active:scale-[0.97] disabled:opacity-45 disabled:pointer-events-none touch-manipulation cursor-pointer",
        variant === "primary" &&
          "rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)]",
        variant === "secondary" &&
          "rounded-full bg-[var(--badge-bg)] text-[var(--badge-fg)] hover:opacity-90",
        variant === "ghost" &&
          "rounded-full bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-high)] hover:text-[var(--text-on-surface)]",
        variant === "danger" &&
          "rounded-full bg-[var(--error-bg)] text-[var(--error)] hover:opacity-90",
        variant === "fab" &&
          "h-14 w-14 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] shadow-lg hover:bg-[var(--btn-primary-hover)]",
        variant !== "fab" && size === "sm" && "h-9 px-4 text-xs",
        variant !== "fab" && size === "md" && "h-11 px-5 text-sm",
        variant !== "fab" && size === "lg" && "h-13 px-6 text-[15px] w-full",
        className
      )}
      {...props}
    />
  );
}
