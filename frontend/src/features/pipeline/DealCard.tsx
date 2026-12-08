import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Building2 } from "lucide-react";
import type { HTMLAttributes } from "react";
import { Chip, LateTag } from "../../components/ui/Pill";
import { cn } from "../../lib/cn";
import { dateShort, money, wasDue } from "../../lib/format";
import type { Deal } from "../deals/hooks";

export function cardId(id: number) {
  return `deal-${id}`;
}

/** The card's face. Used in the column and as the floating copy while dragging. */
export function CardBody({ deal }: { deal: Deal }) {
  return (
    <>
      <div className="leading-[19px] font-semibold">{deal.name}</div>
      <div className="flex items-center gap-[5px] text-xs leading-4 text-ink-muted">
        {deal.organization_name && (
          <>
            <Building2 size={12} aria-hidden />
            <span className="truncate">{deal.organization_name}</span>
          </>
        )}
      </div>
      <div className="mt-1.5 flex items-center gap-1.5 text-xs">
        <span className="num mr-auto text-sm font-semibold">{money(deal.value)}</span>
        <Chip>{deal.probability}%</Chip>
        {deal.is_late ? <LateTag /> : deal.close_date ? <Chip>{dateShort(deal.close_date)}</Chip> : null}
      </div>
      {deal.is_late && deal.close_date && (
        <div className="text-xs font-semibold text-raspberry-ink">{wasDue(deal.close_date)}</div>
      )}
    </>
  );
}

const cardBase = "flex flex-col gap-1 rounded-xl bg-panel px-3.5 py-3 text-left shadow-card";

export function DealCard({ deal, onOpen, flash }: { deal: Deal; onOpen: (deal: Deal) => void; flash?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: cardId(deal.id) });
  const style = { transform: CSS.Translate.toString(transform), transition };

  if (isDragging) {
    // Where the card will land: a Sea Green slot.
    return (
      <div
        ref={setNodeRef}
        style={style}
        data-testid="drop-slot"
        className="h-[72px] rounded-xl bg-sea-green/16 shadow-[inset_0_0_0_2px_color-mix(in_srgb,var(--color-sea-green)_50%,var(--color-white))]"
      />
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...(listeners as HTMLAttributes<HTMLDivElement>)}
      // dnd-kit's attributes carry the role and tab stop; naming them here lets the a11y lint rules see them.
      role={attributes.role}
      tabIndex={attributes.tabIndex}
      aria-roledescription="Deal card"
      aria-label={`${deal.name}, ${money(deal.value)}, ${deal.probability}%${deal.is_late ? ", late" : ""}`}
      data-testid="deal-card"
      data-deal-id={deal.id}
      data-late={deal.is_late || undefined}
      onClick={() => onOpen(deal)}
      onKeyDown={(e) => {
        listeners?.onKeyDown?.(e);
        if (e.key === "Enter") onOpen(deal);
      }}
      className={cn(
        cardBase,
        "cursor-grab outline-none transition-[box-shadow,transform] hover:shadow-lift focus-visible:shadow-[0_0_0_3px_var(--color-cerulean-ink)]",
        flash && "animate-flash",
      )}
    >
      <CardBody deal={deal} />
    </div>
  );
}

/** The copy under the pointer (or the keyboard) while dragging: a Cerulean ring and a slight tilt. */
export function DragCard({ deal }: { deal: Deal }) {
  return (
    <div
      className={cn(
        cardBase,
        "-rotate-[1.5deg] cursor-grabbing shadow-[0_0_0_3px_var(--color-cerulean-ink),var(--shadow-drag)]",
      )}
      data-testid="drag-card"
    >
      <CardBody deal={deal} />
    </div>
  );
}
