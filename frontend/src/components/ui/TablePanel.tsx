import type { ReactNode } from "react";
import { Panel } from "./Panel";

/** The panel around a list page: title and count, then filters, search and the Add button. */
export function TablePanel({
  title,
  count,
  tools,
  children,
}: {
  title: string;
  count?: number;
  tools: ReactNode;
  children: ReactNode;
}) {
  return (
    <Panel>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-baseline gap-2.5 text-[28px] leading-9 font-semibold">
          {title}
          {count != null && <span className="num text-base font-medium text-ink-muted">{count}</span>}
        </h1>
        <div className="flex flex-wrap items-center gap-3">{tools}</div>
      </div>
      {children}
    </Panel>
  );
}
