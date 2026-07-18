import { cloneElement, type InputHTMLAttributes, type ReactElement } from "react";

interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactElement<InputHTMLAttributes<HTMLInputElement>>;
}

export function Field({ label, htmlFor, error, hint, children }: FieldProps) {
  const messageId = `${htmlFor}-${error ? "error" : "hint"}`;
  const control = cloneElement(children, {
    "aria-describedby": error || hint ? messageId : undefined,
    "aria-invalid": error ? true : undefined,
  });

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-ink">
        {label}
      </label>
      {control}
      {hint && !error && (
        <p id={messageId} className="text-xs leading-5 text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={messageId} role="alert" className="text-xs leading-5 text-accent-red">
          {error}
        </p>
      )}
    </div>
  );
}

const inputClasses =
  "min-h-11 w-full rounded-sm border border-border bg-canvas-raised px-3.5 py-2.5 text-sm text-ink shadow-[inset_0_1px_0_rgba(28,32,31,.02)] transition-colors placeholder:text-ink-faint focus:border-accent focus:outline-none aria-[invalid=true]:border-accent-red";

export { inputClasses };
