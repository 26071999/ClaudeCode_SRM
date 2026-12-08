import { BriefcaseBusiness, Building2, User } from "lucide-react";
import { type KeyboardEvent, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { matchesSearch } from "../components/ui/DataTable";
import { SearchBox } from "../components/ui/SearchBox";
import { cn } from "../lib/cn";
import { useContacts } from "../features/contacts/hooks";
import { useDeals } from "../features/deals/hooks";
import { useOrganizations } from "../features/organizations/hooks";

type Hit = { key: string; to: string; label: string; sub: string; kind: "deal" | "contact" | "organization" };
const ICON = { deal: BriefcaseBusiness, contact: User, organization: Building2 };
const MAX = 8;

/** Finds deals, contacts and organizations by name from any page, and opens the one picked. */
export function GlobalSearch() {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [focused, setFocused] = useState(false);
  const navigate = useNavigate();
  const wrap = useRef<HTMLDivElement>(null);
  const deals = useDeals();
  const contacts = useContacts();
  const orgs = useOrganizations();

  const hits = useMemo<Hit[]>(() => {
    if (!q.trim()) return [];
    const out: Hit[] = [
      ...(deals.data ?? [])
        .filter((d) => matchesSearch([d.name, d.organization_name], q))
        .map((d) => ({
          key: `d${d.id}`,
          to: `/deals/${d.id}`,
          label: d.name,
          sub: d.organization_name ?? "Deal",
          kind: "deal" as const,
        })),
      ...(contacts.data ?? [])
        .filter((c) => matchesSearch([c.name, c.email, c.organization_name], q))
        .map((c) => ({
          key: `c${c.id}`,
          to: `/contacts/${c.id}`,
          label: c.name,
          sub: c.organization_name ?? "Contact",
          kind: "contact" as const,
        })),
      ...(orgs.data ?? [])
        .filter((o) => matchesSearch([o.name, o.industry], q))
        .map((o) => ({
          key: `o${o.id}`,
          to: `/organizations/${o.id}`,
          label: o.name,
          sub: o.industry ?? "Organization",
          kind: "organization" as const,
        })),
    ];
    return out.slice(0, MAX);
  }, [q, deals.data, contacts.data, orgs.data]);

  const open = (hit: Hit) => {
    navigate(hit.to);
    setQ("");
    setFocused(false);
  };

  const show = focused && q.trim() !== "";

  const search = (text: string) => {
    setQ(text);
    setActive(0);
  };

  // Arrow keys move through the results, Enter opens the highlighted one, Escape clears the box.
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!show) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, hits.length - 1));
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    }
    if (e.key === "Enter" && hits[active]) open(hits[active]);
    if (e.key === "Escape") setQ("");
  };
  return (
    <div
      ref={wrap}
      className="relative"
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!wrap.current?.contains(e.relatedTarget as Node)) setFocused(false);
      }}
    >
      <SearchBox value={q} onChange={search} onKeyDown={onKey} placeholder="Search everything" />
      {show && (
        <ul
          role="listbox"
          aria-label="Search results"
          className="absolute top-11 right-0 z-30 w-[340px] rounded-panel bg-panel p-1.5 shadow-lift"
        >
          {hits.length === 0 && <li className="px-3 py-2.5 text-ink-muted">Nothing matches "{q.trim()}".</li>}
          {hits.map((h, i) => {
            const Icon = ICON[h.kind];
            return (
              <li key={h.key} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => open(h)}
                  onMouseEnter={() => setActive(i)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left",
                    i === active && "bg-page",
                  )}
                >
                  <Icon size={16} className="flex-none text-ink-muted" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{h.label}</span>
                    <span className="block truncate text-xs text-ink-muted">{h.sub}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
