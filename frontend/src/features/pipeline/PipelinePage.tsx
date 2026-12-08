import {
  type Announcements,
  type CollisionDetection,
  defaultDropAnimationSideEffects,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  type DropAnimation,
  type KeyboardCoordinateGetter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { LoadError, Loading } from "../../components/ui/Loading";
import { todayISO } from "../../lib/format";
import { useAddDeal } from "../deals/AddDealDrawer";
import { type Deal, moveDeal, useDeals } from "../deals/hooks";
import { STAGE_KEYS, STAGES, type Stage, stageLabel } from "../deals/stages";
import { type Columns, findStage, moveCard, putBack, toColumns } from "./board";
import { makeCollision } from "./collision";
import { BoardSummary } from "./BoardSummary";
import { Column } from "./Column";
import { DragCard } from "./DealCard";

const dealIdOf = (id: string | number) => Number(String(id).replace("deal-", ""));
const isColumn = (id: string | number) => String(id).startsWith("col-");

// After a drop, the floating card glides onto the card's new place. While it does, it lets the pointer through, so
// the card under it can be picked up again at once; otherwise a quick second grab lands on the floating card and
// nothing happens. Hiding the original card during the glide is dnd-kit's default, kept here.
const DROP_ANIMATION: DropAnimation = {
  duration: 160,
  easing: "ease-out",
  sideEffects: defaultDropAnimationSideEffects({
    styles: { active: { opacity: "0" } },
    className: { dragOverlay: "pointer-events-none" },
  }),
};

export function PipelinePage() {
  const deals = useDeals();
  const qc = useQueryClient();
  const boardRef = useRef<HTMLDivElement>(null);
  // The board is measured only when a drag asks, so the ref is read outside render.
  const collision = useCallback<CollisionDetection>(
    (args) => makeCollision(() => boardRef.current?.getBoundingClientRect())(args),
    [],
  );
  const navigate = useNavigate();
  const location = useLocation();
  const addDeal = useAddDeal();

  const [columns, setColumns] = useState<Columns | null>(null);
  const [active, setActive] = useState<Deal | null>(null);
  // The location key of the "#stage" visit whose highlight has already faded.
  const [fadedKey, setFadedKey] = useState<string | null>(null);
  const [flashId, setFlashId] = useState<number | undefined>();
  const columnsRef = useRef<Columns | null>(null);
  const start = useRef<{ snapshot: Columns; stage: Stage; index: number; deal: Deal } | null>(null);
  const pending = useRef(0);
  // Saves go to the server one at a time, in the order the moves were made. Each move's index assumes the moves
  // before it are already saved; sent side by side, the server could apply them in the other order.
  const saveQueue = useRef<Promise<unknown>>(Promise.resolve());
  const ready = columns !== null;

  // Drag handlers run outside render, so they read the latest columns through a ref kept current after each commit.
  useLayoutEffect(() => {
    columnsRef.current = columns;
  }, [columns]);

  // The server's answer replaces the local copy, except mid-drag or while a move is being saved.
  useEffect(() => {
    if (deals.data && !start.current && pending.current === 0) setColumns(toColumns(deals.data));
  }, [deals.data]);

  // "#proposal" scrolls to and marks that column; "#add" opens the deal form (R6.10).
  // Each visit has its own location key, so following the same link again marks the column again.
  const hash = location.hash.slice(1);
  const hashStage = (STAGE_KEYS as string[]).includes(hash) ? (hash as Stage) : null;
  const highlight = hashStage && fadedKey !== location.key ? hashStage : null;

  useEffect(() => {
    if (!hash || !ready) return;
    if (hash === "add") {
      addDeal.open();
      navigate({ hash: "" }, { replace: true });
      return;
    }
    if (hashStage) {
      document.getElementById(hashStage)?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      const visit = location.key;
      const t = setTimeout(() => setFadedKey(visit), 1600);
      return () => clearTimeout(t);
    }
  }, [hash, hashStage, location.key, ready, addDeal, navigate]);

  const stageOf = useCallback((id: string | number): Stage | undefined => {
    const cols = columnsRef.current;
    if (!cols) return undefined;
    if (isColumn(id)) return String(id).slice(4) as Stage;
    return findStage(cols, dealIdOf(id));
  }, []);

  // Left and right jump to the next column in stage order; up and down use dnd-kit's own sortable logic.
  // (The default picks the card's own column first, because the tilted floating card sits a pixel left of it.)
  const boardKeys = useCallback<KeyboardCoordinateGetter>(
    (event, args) => {
      const right = event.code === "ArrowRight";
      if (!right && event.code !== "ArrowLeft") return sortableKeyboardCoordinates(event, args);
      const activeId = args.context.active?.id;
      const stage = activeId != null ? stageOf(activeId) : undefined;
      if (!stage) return undefined;
      const next = STAGE_KEYS[STAGE_KEYS.indexOf(stage) + (right ? 1 : -1)];
      const rect = next ? args.context.droppableRects.get(`col-${next}`) : undefined;
      if (!rect) return undefined;
      event.preventDefault();
      return { x: rect.left + 8, y: rect.top + 8 };
    },
    [stageOf],
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), // a click still opens the card
    useSensor(KeyboardSensor, {
      coordinateGetter: boardKeys,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] }, // Enter opens the card
    }),
  );

  function onDragStart({ active: a }: DragStartEvent) {
    const cols = columnsRef.current!;
    const id = dealIdOf(a.id);
    const stage = findStage(cols, id)!;
    const deal = cols[stage].find((d) => d.id === id)!;
    start.current = { snapshot: cols, stage, index: cols[stage].findIndex((d) => d.id === id), deal };
    setActive(deal);
  }

  // Moving over another column puts the card there straight away, so the totals follow the card.
  function onDragOver({ active: a, over }: DragOverEvent) {
    if (!over) return;
    const from = stageOf(a.id);
    const to = stageOf(over.id);
    if (!from || !to || from === to) return;
    const original = start.current?.deal;
    setColumns((cols) => {
      if (!cols) return cols;
      const overIndex = isColumn(over.id) ? cols[to].length : cols[to].findIndex((d) => d.id === dealIdOf(over.id));
      return moveCard(cols, dealIdOf(a.id), to, overIndex < 0 ? cols[to].length : overIndex, todayISO(), original);
    });
  }

  async function onDragEnd({ active: a, over }: DragEndEvent) {
    const began = start.current;
    setActive(null);
    if (!began) return;
    // Let go outside the board: put the card back, the same as Escape.
    if (!over) {
      start.current = null;
      setColumns(began.snapshot);
      return;
    }
    const id = dealIdOf(a.id);
    let cols = columnsRef.current!;
    const stage = findStage(cols, id)!;

    // Reordering inside the column the card is now in.
    if (!isColumn(over.id) && stageOf(over.id) === stage) {
      const overIndex = cols[stage].findIndex((d) => d.id === dealIdOf(over.id));
      const fromIndex = cols[stage].findIndex((d) => d.id === id);
      if (overIndex >= 0 && overIndex !== fromIndex) cols = moveCard(cols, id, stage, overIndex, todayISO());
    }
    const index = cols[stage].findIndex((d) => d.id === id);
    start.current = null;
    if (stage === began.stage && index === began.index) {
      setColumns(began.snapshot);
      return;
    }

    setColumns(cols); // optimistic: the board and its totals change now (R5.4)
    setFlashId(id);
    pending.current += 1;
    try {
      const save = saveQueue.current.then(() => moveDeal(id, stage, index));
      saveQueue.current = save.catch(() => undefined); // a failed save doesn't hold back the next one
      const saved = await save;
      if (stage !== began.stage) {
        toast.success(`${saved.name} moved to ${stageLabel(saved.stage)}. Probability is now ${saved.probability}%.`);
      }
    } catch (err) {
      // Undo only this card. Putting back the whole snapshot would also undo, or bring back, another move made meanwhile.
      setColumns((now) => (now ? putBack(now, began.deal, began.index, todayISO()) : began.snapshot));
      toast.error(
        `Couldn't move the deal, so it's back where it was. ${err instanceof Error ? err.message : ""}`.trim(),
      );
    } finally {
      pending.current -= 1;
      if (pending.current === 0) await qc.invalidateQueries();
    }
  }

  function onDragCancel() {
    if (start.current) setColumns(start.current.snapshot);
    start.current = null;
    setActive(null);
  }

  const nameOf = (id: string | number) => {
    const cols = columnsRef.current;
    const stage = stageOf(id);
    if (!cols || !stage) return "";
    return isColumn(id)
      ? `the ${stageLabel(stage)} column`
      : (cols[stage].find((d) => d.id === dealIdOf(id))?.name ?? "");
  };
  const announcements: Announcements = {
    onDragStart: ({ active: a }) => `Picked up ${nameOf(a.id)}.`,
    onDragOver: ({ active: a, over }) =>
      over ? `${nameOf(a.id)} is over ${stageLabel(stageOf(over.id)!)}.` : undefined,
    onDragEnd: ({ active: a, over }) =>
      over
        ? `${nameOf(a.id)} dropped in ${stageLabel(stageOf(a.id)!)}.`
        : `${nameOf(a.id)} dropped outside the board, so it's back where it was.`,
    onDragCancel: ({ active: a }) => `Move cancelled. ${nameOf(a.id)} is back where it was.`,
  };

  // The floating card shows the deal as it is now, for example with the new column's probability.
  const liveActive =
    active && columns ? columns[findStage(columns, active.id) ?? active.stage].find((d) => d.id === active.id) : null;

  if (deals.isPending || (!columns && !deals.isError)) return <Loading label="Loading the board" />;
  if (deals.isError) return <LoadError error={deals.error} />;

  return (
    <>
      <BoardSummary columns={columns!} />
      <DndContext
        sensors={sensors}
        collisionDetection={collision}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={onDragCancel}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable:
              "To move a deal, press Space. Use the arrow keys to move it, Space to drop it, or Escape to cancel. Press Enter to open it.",
          },
        }}
      >
        <div
          ref={boardRef}
          className="grid grid-cols-[repeat(6,minmax(190px,1fr))] items-start gap-4 overflow-x-auto pb-2"
          data-testid="board"
        >
          {STAGES.map((s) => (
            <Column
              key={s.key}
              stage={s.key}
              deals={columns![s.key]}
              highlighted={highlight === s.key}
              flashId={flashId}
              onOpen={(d) => navigate(`/deals/${d.id}`)}
              onAdd={() => addDeal.open({ stage: s.key, onSaved: (d) => setFlashId(d.id) })}
            />
          ))}
        </div>
        <DragOverlay dropAnimation={DROP_ANIMATION}>
          {active ? <DragCard deal={liveActive ?? active} /> : null}
        </DragOverlay>
      </DndContext>
    </>
  );
}
