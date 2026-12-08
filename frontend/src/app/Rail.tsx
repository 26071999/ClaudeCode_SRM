import { BriefcaseBusiness, Building2, ChartNoAxesColumn, LayoutDashboard, Users } from "lucide-react";
import { Link, NavLink, useMatch } from "react-router";
import { Tip } from "../components/ui/Tip";
import { cn } from "../lib/cn";

const ITEMS = [
  { to: "/", label: "Dashboard", short: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/pipeline", label: "Pipeline", short: "Pipeline", icon: ChartNoAxesColumn, end: false },
  { to: "/deals", label: "Deals", short: "Deals", icon: BriefcaseBusiness, end: false },
  { to: "/contacts", label: "Contacts", short: "Contacts", icon: Users, end: false },
  { to: "/organizations", label: "Organizations", short: "Orgs", icon: Building2, end: false },
];

/** The 88px Midnight icon rail. */
export function Rail() {
  return (
    <nav
      aria-label="Main"
      className="sticky top-0 flex h-screen w-[88px] flex-col items-center gap-1.5 bg-midnight py-5 text-sea-mist"
    >
      <NavLink
        to="/"
        aria-label="Accountable home"
        className="mb-[18px] grid size-10 place-items-center rounded-xl bg-sea-green text-lg font-bold text-midnight"
      >
        A
      </NavLink>
      {ITEMS.map((item) => (
        <RailItem key={item.to} {...item} />
      ))}
    </nav>
  );
}

/** The active state comes from useMatch, because Radix's asChild merges className as a plain string. */
function RailItem({ to, label, short, icon: Icon, end }: (typeof ITEMS)[number]) {
  const isActive = useMatch({ path: to, end }) !== null;
  return (
    <Tip label={label} side="right">
      <Link
        to={to}
        aria-label={label}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "flex w-[72px] flex-col items-center gap-[5px] rounded-xl pt-2.5 pb-2 text-[11px] font-medium transition",
          isActive ? "bg-sea-mist/12 text-white" : "hover:bg-sea-mist/8",
        )}
      >
        <Icon size={20} strokeWidth={1.8} className={isActive ? "text-sea-green" : undefined} aria-hidden />
        <span>{short}</span>
      </Link>
    </Tip>
  );
}
