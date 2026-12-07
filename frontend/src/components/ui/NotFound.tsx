import { Link } from "react-router";
import { EmptyState } from "./EmptyState";
import { Panel } from "./Panel";

export function NotFound({ what = "page" }: { what?: string }) {
  return (
    <Panel>
      <EmptyState
        title={`This ${what} doesn't exist.`}
        action={
          <Link to="/" className="font-semibold text-sea-green-ink hover:underline">
            Go to the dashboard
          </Link>
        }
      >
        It may have been deleted.
      </EmptyState>
    </Panel>
  );
}
