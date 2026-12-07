import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

type Variant = "primary" | "quiet" | "ghost" | "danger" | "link";
type Size = "md" | "sm";

const variants: Record<Variant, string> = {
  primary: "bg-sea-green text-midnight hover:brightness-95",
  quiet: "bg-page text-midnight hover:bg-sea-mist/60",
  ghost: "bg-panel text-midnight shadow-panel hover:bg-page",
  danger: "bg-raspberry-ink text-white hover:brightness-95",
  link: "bg-transparent px-0 text-sea-green-ink hover:underline",
};

const sizes: Record<Size, string> = {
  md: "h-[38px] px-4 text-sm",
  sm: "h-8 px-3 text-xs",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-[10px] font-semibold whitespace-nowrap transition disabled:cursor-not-allowed disabled:opacity-60",
        sizes[size],
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}

/** A square icon-only button for row actions. */
export function IconButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "grid size-8 place-items-center rounded-lg text-slate transition hover:bg-page hover:text-midnight",
        className,
      )}
      {...props}
    />
  );
}
