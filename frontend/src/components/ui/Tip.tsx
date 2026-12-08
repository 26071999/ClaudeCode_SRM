import { Tooltip } from "radix-ui";
import type { ReactElement, ReactNode } from "react";

/** One provider for every Tip in the app, so moving between neighbouring tips shows the next one at once. */
export function TipProvider({ children }: { children: ReactNode }) {
  return <Tooltip.Provider delayDuration={300}>{children}</Tooltip.Provider>;
}

/** A small Midnight tooltip on hover and keyboard focus. The child must be a focusable element. */
export function Tip({
  label,
  side = "bottom",
  children,
}: {
  label: string;
  side?: "top" | "right" | "bottom" | "left";
  children: ReactElement;
}) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side={side}
          sideOffset={8}
          className="z-40 rounded-lg bg-midnight px-2.5 py-1.5 text-xs font-semibold text-white shadow-toast"
        >
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
