import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { cn } from "../../lib/cn";
import { money, moneyShort } from "../../lib/format";
import type { Deal } from "../deals/hooks";
import { type Stage, stageInfo } from "../deals/stages";
import { columnTotals } from "./board";
import { DealCard, cardId } from "./DealCard";

export function columnId(stage: Stage) {
  return `col-${stage}`;
}

export function Column({
  stage,
  deals,
  onAdd,
  onOpen,
  highlighted,
  flashId,
}: {
  stage: Stage;
  deals: Deal[];
  onAdd: () => void;
  onOpen: (deal: Deal) => void;
  highlighted?: boolean;
  flashId?: number;
}) {
  const info = stageInfo(stage);
  const t = columnTotals(deals);
  const { setNodeRef, isOver } = useDroppable({ id: columnId(stage) });
  const share = t.value ? (t.expected / t.value) * 100 : 0;

  return (
    <section
      id={stage}
      aria-label={`${info.label} column`}
      data-testid={`column-${stage}`}
      className="flex min-w-0 scroll-mt-6 flex-col gap-2.5"
    >
      <header
        data-highlighted={highlighted || undefined}
        className={cn(
          "rounded-panel bg-panel px-3.5 py-3 shadow-panel transition",
          highlighted && "shadow-[0_0_0_3px_var(--color-sea-green),var(--shadow-panel)]",
        )}
      >
        <div className="flex items-center gap-2 font-bold">
          <i className={cn("size-3 rounded-[4px]", info.dot)} />
          {info.label}
          <span
            className={cn(
              "num ml-auto grid h-[22px] min-w-[22px] place-items-center rounded-full px-[7px] text-xs font-medium",
              info.tint,
            )}
            data-testid="column-count"
          >
            {t.count}
          </span>
        </div>
        <div className="mt-2 flex items-baseline justify-between text-xs">
          <b className="num text-[15px]" data-testid="column-value">
            {money(t.value)}
          </b>
          <span className="text-ink-muted">
            exp. <span data-testid="column-expected">{moneyShort(t.expected)}</span>
          </span>
        </div>
        <div className={cn("mt-2 h-1.5 overflow-hidden rounded-[3px]", info.tintBar)}>
          <i className={cn("block h-full rounded-[3px] transition-[width]", info.bar)} style={{ width: `${share}%` }} />
        </div>
      </header>
      <button
        type="button"
        onClick={onAdd}
        aria-label={`Add deal to ${info.label}`}
        className="flex h-[34px] w-full items-center justify-center gap-1.5 rounded-xl bg-panel/55 text-xs font-semibold text-ink-muted transition hover:bg-panel hover:text-ink"
      >
        <Plus size={14} aria-hidden /> Add deal
      </button>
      <SortableContext id={stage} items={deals.map((d) => cardId(d.id))} strategy={verticalListSortingStrategy}>
        <div
          ref={setNodeRef}
          className={cn(
            "flex min-h-20 flex-col gap-2.5 rounded-panel pb-2 transition-colors",
            isOver && "bg-sea-green/10",
          )}
        >
          {deals.map((d) => (
            <DealCard key={d.id} deal={d} onOpen={onOpen} flash={d.id === flashId} />
          ))}
          {deals.length === 0 && <p className="py-4 text-center text-xs text-ink-muted">Drop a deal here</p>}
        </div>
      </SortableContext>
    </section>
  );
}
