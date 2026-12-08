import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

/** Tinted pill with a solid dot: Midnight text stays readable on every colour. */
export function Pill({
  dot,
  tint,
  children,
  className,
}: {
  dot: string;
  tint: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap text-ink",
        tint,
        className,
      )}
    >
      <i className={cn("size-[7px] rounded-full", dot)} />
      {children}
    </span>
  );
}

export function LateTag({ children = "Late", className }: { children?: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-full bg-danger px-2 text-[11px] font-bold whitespace-nowrap text-white",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function SoonTag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-full bg-marigold/35 px-2 text-[11px] font-semibold whitespace-nowrap text-ink",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "num inline-flex h-5 items-center rounded-md bg-page px-[7px] text-[11px] text-ink-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}
