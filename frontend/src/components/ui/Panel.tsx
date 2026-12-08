import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/cn";

export function Panel({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={cn("min-w-0 rounded-panel bg-panel px-6 py-[22px] shadow-panel", className)} {...props} />;
}

export function PanelHeader({ title, sub, action }: { title: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3.5 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-lg leading-[26px] font-semibold">{title}</h2>
        {sub && <div className="text-xs leading-4 text-ink-muted">{sub}</div>}
      </div>
      {action}
    </div>
  );
}
