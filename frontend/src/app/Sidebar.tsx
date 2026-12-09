import {
  BriefcaseBusiness,
  Building2,
  ChartNoAxesColumn,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
} from "lucide-react";
import { Link, NavLink, useMatch } from "react-router";
import { Tip } from "../components/ui/Tip";
import { cn } from "../lib/cn";
import { useSidebar } from "../lib/sidebar";

const ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/pipeline", label: "Pipeline", icon: ChartNoAxesColumn, end: false },
  { to: "/deals", label: "Deals", icon: BriefcaseBusiness, end: false },
  { to: "/contacts", label: "Contacts", icon: Users, end: false },
  { to: "/organizations", label: "Organizations", icon: Building2, end: false },
];

// Rows keep the same 14px left padding in both states, so the icons never move sideways; only the width and the
// names change. 72px collapsed leaves a 48px square per icon inside the 12px side padding.
const ROW = "flex h-11 w-full flex-none items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors";

/** A name beside an icon: fades out fast when collapsing, fades in after the sidebar has opened, never wraps. */
function Name({ expanded, className, children }: { expanded: boolean; className?: string; children: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "whitespace-nowrap transition-opacity motion-reduce:transition-none",
        expanded ? "opacity-100 delay-100 duration-150" : "opacity-0 duration-75",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** The Midnight sidebar (R8.6): 220px with names, or 72px with icons and tooltips. */
export function Sidebar() {
  const { expanded, toggle } = useSidebar();
  const toggleLabel = expanded ? "Collapse sidebar" : "Expand sidebar";
  const ToggleIcon = expanded ? PanelLeftClose : PanelLeftOpen;
  return (
    <nav
      aria-label="Main"
      data-state={expanded ? "expanded" : "collapsed"}
      className={cn(
        "sticky top-0 flex h-screen flex-none flex-col gap-1.5 self-start overflow-hidden bg-midnight px-3 py-5 text-sea-mist",
        "transition-[width] duration-200 ease-out motion-reduce:transition-none",
        expanded ? "w-[220px]" : "w-[72px]",
      )}
    >
      <div className="mb-[18px] flex items-center gap-3 pl-1">
        <NavLink
          to="/"
          aria-label="Accountable home"
          className="grid size-10 flex-none place-items-center rounded-xl bg-sea-green text-lg font-bold text-midnight"
        >
          A
        </NavLink>
        <Name expanded={expanded} className="text-base font-semibold text-white">
          Accountable
        </Name>
      </div>
      {ITEMS.map((item) => (
        <SidebarLink key={item.to} {...item} expanded={expanded} />
      ))}
      <div className="mt-auto">
        <Tip label={toggleLabel} side="right">
          <button
            type="button"
            onClick={toggle}
            aria-label={toggleLabel}
            aria-expanded={expanded}
            className={cn(ROW, "hover:bg-sea-mist/8 hover:text-white")}
          >
            <ToggleIcon size={20} strokeWidth={1.8} className="flex-none" aria-hidden />
            <Name expanded={expanded}>Collapse</Name>
          </button>
        </Tip>
      </div>
    </nav>
  );
}

/** The active state comes from useMatch, because Radix's asChild merges className as a plain string. */
function SidebarLink({ to, label, icon: Icon, end, expanded }: (typeof ITEMS)[number] & { expanded: boolean }) {
  const isActive = useMatch({ path: to, end }) !== null;
  const link = (
    <Link
      to={to}
      aria-label={label}
      aria-current={isActive ? "page" : undefined}
      className={cn(ROW, isActive ? "bg-sea-mist/12 text-white" : "hover:bg-sea-mist/8")}
    >
      <Icon size={20} strokeWidth={1.8} className={cn("flex-none", isActive && "text-sea-green")} aria-hidden />
      <Name expanded={expanded}>{label}</Name>
    </Link>
  );
  // With the names on screen a tooltip would only repeat them.
  return expanded ? (
    link
  ) : (
    <Tip label={label} side="right">
      {link}
    </Tip>
  );
}
