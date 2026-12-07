import type { ReactNode } from "react";

/** The Midnight tooltip used by every chart. Text stays in text inks; a coloured square carries the series. */
export function ChartTooltip({
  title,
  rows,
}: {
  title: string;
  rows: { color: string; label: string; value: ReactNode }[];
}) {
  return (
    <div className="rounded-[10px] bg-midnight px-3 py-2 text-xs leading-4 text-white shadow-toast" role="tooltip">
      <div className="mb-1 font-semibold">{title}</div>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2">
          <i className="size-2 rounded-[2px]" style={{ background: r.color }} />
          <span className="text-sea-mist">{r.label}</span>
          <b className="num ml-auto pl-3 text-[13px]">{r.value}</b>
        </div>
      ))}
    </div>
  );
}
