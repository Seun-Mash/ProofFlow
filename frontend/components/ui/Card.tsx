import type { HTMLAttributes } from "react";

export function Card({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`surface-shadow rounded-md border border-border bg-canvas-raised p-5 sm:p-6 ${className}`}
      {...props}
    />
  );
}
