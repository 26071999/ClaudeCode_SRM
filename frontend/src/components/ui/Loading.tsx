import { ApiError } from "../../lib/api";
import { Panel } from "./Panel";

export function Loading({ label = "Loading" }: { label?: string }) {
  return (
    <Panel aria-busy="true">
      <p className="animate-pulse text-ink-muted">{label}...</p>
    </Panel>
  );
}

export function LoadError({ error }: { error: unknown }) {
  return (
    <Panel role="alert">
      <p className="font-semibold text-raspberry-ink">Couldn't load this.</p>
      <p className="text-ink-muted">{error instanceof ApiError ? error.message : "Please refresh the page."}</p>
    </Panel>
  );
}
