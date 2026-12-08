import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { useId } from "react";
import { cn } from "../../lib/cn";

const control =
  "w-full rounded-[10px] border-0 bg-page px-3 text-sm font-normal text-ink outline-none transition placeholder:text-ink-muted/70 focus:bg-panel focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-sea-green)_45%,var(--color-white))] aria-[invalid=true]:shadow-[0_0_0_2px_var(--color-raspberry-ink)]";

/** A labelled form control with its error underneath. The child gets the id and aria attributes. */
export function Field({
  label,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: (props: { id: string; "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = useId();
  const errId = `${id}-err`;
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-[13px] font-semibold">
        {label}
      </label>
      {children({ id, "aria-invalid": !!error, "aria-describedby": error ? errId : undefined })}
      <span
        id={errId}
        role={error ? "alert" : undefined}
        className={cn("min-h-4 text-xs leading-4", error ? "font-medium text-raspberry-ink" : "text-ink-muted")}
      >
        {error ?? hint ?? ""}
      </span>
    </div>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(control, "h-[42px]", className)} {...props} />;
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(control, "h-[42px] pr-8", className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(control, "min-h-24 py-2.5 leading-[22px]", className)} {...props} />;
}
