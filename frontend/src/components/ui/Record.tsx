import type { ReactNode } from "react";
import { Panel, PanelHeader } from "./Panel";

export type Fact = { label: string; value: ReactNode };

/** The top panel of a record page: name, pills, key facts and the actions. */
export function RecordHeader({
  kicker,
  title,
  badges,
  actions,
  facts,
}: {
  kicker: string;
  title: string;
  badges?: ReactNode;
  actions: ReactNode;
  facts: Fact[];
}) {
  return (
    <Panel className="px-7 py-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-semibold tracking-wide text-ink-muted uppercase">{kicker}</div>
          <h1 className="mt-1 flex flex-wrap items-center gap-3 text-[28px] leading-9 font-semibold">
            {title}
            {badges}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">{actions}</div>
      </div>
      <dl className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-x-6 gap-y-4">
        {facts.map((f) => (
          <div key={f.label} className="min-w-0 rounded-xl bg-page px-4 py-3">
            <dt className="text-xs text-ink-muted">{f.label}</dt>
            <dd className="mt-0.5 truncate font-semibold">{f.value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

/** A panel listing linked records, each one a link to its page. */
export function LinkedList({
  title,
  action,
  empty,
  children,
}: {
  title: string;
  action?: ReactNode;
  empty: string;
  children: ReactNode[];
}) {
  return (
    <Panel>
      <PanelHeader title={title} action={action} />
      {children.length === 0 ? (
        <p className="py-4 text-ink-muted">{empty}</p>
      ) : (
        <ul className="flex flex-col">{children}</ul>
      )}
    </Panel>
  );
}

export function LinkedRow({ children }: { children: ReactNode }) {
  return <li className="flex items-center gap-3 py-2.5 [&+&]:shadow-[0_-1px_0_var(--color-page)]">{children}</li>;
}

export function Dash() {
  return <span className="font-normal text-ink-muted">-</span>;
}
