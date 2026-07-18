import { forwardRef, type ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "danger";

const VARIANT_CLASSES: Record<Variant, string> = {
  primary: "bg-accent text-accent-on",
  secondary: "border border-border bg-canvas-raised text-ink hover:border-accent",
  danger: "border border-accent-red text-accent-red hover:bg-accent-red hover:text-accent-on",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  busy?: boolean;
}

export function buttonClasses(variant: Variant = "primary"): string {
  return `inline-flex min-h-10 items-center justify-center gap-2 rounded-sm px-4 py-2 text-sm font-semibold transition-[transform,border-color,background-color,color,opacity] duration-150 ease-out hover:scale-[.96] active:scale-[.92] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:scale-100 ${VARIANT_CLASSES[variant]}`;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", className = "", disabled, busy = false, children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={`${buttonClasses(variant)} ${className}`}
      {...props}
    >
      {busy && (
        <span
          className="animate-spin h-3.5 w-3.5 rounded-full border-2 border-current border-r-transparent"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
});
