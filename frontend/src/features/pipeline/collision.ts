import { type CollisionDetection, closestCorners, pointerWithin } from "@dnd-kit/core";

/**
 * Prefer what's under the pointer. Fall back to the nearest corners for the keyboard (no pointer) or a pointer
 * still inside the board (gaps between columns). A pointer outside the board hits nothing, so the drop is undone.
 */
export function makeCollision(boardRect: () => DOMRect | null | undefined): CollisionDetection {
  return (args) => {
    const hits = pointerWithin(args);
    if (hits.length) return hits;
    const p = args.pointerCoordinates;
    const r = boardRect();
    const insideBoard = !p || (r != null && p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom);
    return insideBoard ? closestCorners(args) : [];
  };
}
