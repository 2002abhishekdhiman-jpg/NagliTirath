import * as React from "react";
import { cn } from "@/lib/utils";

const fieldBase =
  "w-full rounded-xl border border-gold/40 bg-white px-4 py-3 text-[0.95rem] text-brown placeholder:text-taupe/70 transition-colors focus:border-saffron focus:outline-none focus-visible:outline-2 focus-visible:outline-saffron aria-[invalid=true]:border-terracotta disabled:bg-cream/60 disabled:text-taupe";

type InputProps = Omit<React.ComponentProps<"input">, "className"> & {
  label?: string;
  hint?: string;
  error?: string;
  className?: string;
  inputClassName?: string;
};

export function Input({ label, hint, error, id, className, inputClassName, ...props }: InputProps) {
  const autoId = React.useId();
  const inputId = id ?? autoId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-brown">
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(fieldBase, inputClassName)}
        {...props}
      />
      {error ? (
        <p id={`${inputId}-error`} role="alert" className="text-xs font-medium text-terracotta">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-xs text-taupe">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type TextareaProps = Omit<React.ComponentProps<"textarea">, "className"> & {
  label?: string;
  hint?: string;
  error?: string;
  className?: string;
  textareaClassName?: string;
};

export function Textarea({
  label,
  hint,
  error,
  id,
  className,
  textareaClassName,
  ...props
}: TextareaProps) {
  const autoId = React.useId();
  const inputId = id ?? autoId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-brown">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(fieldBase, "min-h-32 resize-y leading-relaxed", textareaClassName)}
        {...props}
      />
      {error ? (
        <p id={`${inputId}-error`} role="alert" className="text-xs font-medium text-terracotta">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-xs text-taupe">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type SelectProps = Omit<React.ComponentProps<"select">, "className"> & {
  label?: string;
  error?: string;
  className?: string;
  selectClassName?: string;
  children: React.ReactNode;
};

export function Select({ label, error, id, className, selectClassName, children, ...props }: SelectProps) {
  const autoId = React.useId();
  const inputId = id ?? autoId;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-brown">
          {label}
        </label>
      )}
      <select
        id={inputId}
        aria-invalid={error ? true : undefined}
        className={cn(fieldBase, "appearance-none pr-8", selectClassName)}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p role="alert" className="text-xs font-medium text-terracotta">
          {error}
        </p>
      )}
    </div>
  );
}

type CheckboxProps = Omit<React.ComponentProps<"input">, "type"> & {
  label: React.ReactNode;
  error?: string;
};

export function Checkbox({ label, error, id, className, ...props }: CheckboxProps) {
  const autoId = React.useId();
  const inputId = id ?? autoId;
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="flex items-start gap-3">
        <input
          id={inputId}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          className="mt-1 size-4 shrink-0 accent-[#C95B2B]"
          {...props}
        />
        <label htmlFor={inputId} className="text-sm leading-relaxed text-brown-700">
          {label}
        </label>
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-terracotta">
          {error}
        </p>
      )}
    </div>
  );
}
