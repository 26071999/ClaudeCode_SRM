import type { ReactNode } from "react";
import { Link } from "react-router";

/** A link inside a clickable table row: it opens its own page, not the row's. */
export function StopLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} onClick={(e) => e.stopPropagation()} className="font-medium text-sea-green-ink hover:underline">
      {children}
    </Link>
  );
}
