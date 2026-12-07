import type { ClientRect, CollisionDetection } from "@dnd-kit/core";
import { makeCollision } from "./collision";

const rect = (left: number, top: number, width: number, height: number): ClientRect => ({
  left,
  top,
  width,
  height,
  right: left + width,
  bottom: top + height,
});
const board = { left: 0, top: 100, right: 600, bottom: 700 } as DOMRect;
const column = rect(0, 100, 200, 600);

function args(pointer: { x: number; y: number } | null) {
  return {
    active: { id: "deal-1" },
    collisionRect: rect(pointer?.x ?? 10, pointer?.y ?? 110, 180, 80),
    droppableRects: new Map([["col-new", column]]),
    droppableContainers: [{ id: "col-new" }],
    pointerCoordinates: pointer,
  } as unknown as Parameters<CollisionDetection>[0];
}

const collide = makeCollision(() => board);
const ids = (pointer: { x: number; y: number } | null) => collide(args(pointer)).map((c) => c.id);

test("the column under the pointer wins", () => {
  expect(ids({ x: 50, y: 300 })).toEqual(["col-new"]);
});

test("a pointer in a gap inside the board falls back to the nearest column", () => {
  expect(ids({ x: 400, y: 300 })).toEqual(["col-new"]);
});

test("a pointer outside the board hits nothing, so the drop is undone", () => {
  expect(ids({ x: 400, y: 20 })).toEqual([]);
});

test("the keyboard (no pointer) uses the nearest column", () => {
  expect(ids(null)).toEqual(["col-new"]);
});
