import { Plus } from "lucide-react";
import { Link, useMatches } from "react-router";
import { Button } from "../components/ui/Button";
import { useAddDeal } from "../features/deals/AddDealDrawer";
import { usePageTitleValue } from "../lib/pageTitle";
import { GlobalSearch } from "./GlobalSearch";
import { ThemeToggle } from "./ThemeToggle";

type Crumb = { label: string; to?: string };

/** Where you are, a search box, the light/dark toggle and the primary "Add deal" button, on every page. */
export function TopBar() {
  const matches = useMatches();
  const pageTitle = usePageTitleValue();
  const routeCrumbs = matches.flatMap((m) => (m.handle as { crumbs?: Crumb[] } | undefined)?.crumbs ?? []);
  // A record page names itself (for example "Deals / Enterprise renewal").
  const crumbs =
    pageTitle && routeCrumbs.length > 1 ? [...routeCrumbs.slice(0, -1), { label: pageTitle }] : routeCrumbs;
  const addDeal = useAddDeal();
  return (
    <header className="flex items-center justify-between gap-4">
      <nav aria-label="Breadcrumb" className="font-semibold text-ink-muted">
        <Link to="/" className="hover:text-ink">
          Accountable
        </Link>
        {crumbs.map((c, i) => (
          <span key={`${i}-${c.label}`}>
            {" / "}
            {c.to && i < crumbs.length - 1 ? (
              <Link to={c.to} className="hover:text-ink">
                {c.label}
              </Link>
            ) : (
              <b className="text-ink">{c.label}</b>
            )}
          </span>
        ))}
      </nav>
      <div className="flex items-center gap-3">
        <GlobalSearch />
        <ThemeToggle />
        <Button onClick={() => addDeal.open()}>
          <Plus size={16} strokeWidth={2.5} aria-hidden />
          Add deal
        </Button>
      </div>
    </header>
  );
}
