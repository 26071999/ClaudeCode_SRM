import { Plus } from "lucide-react";
import { Button } from "../components/ui/Button";
import { useAddDeal } from "../features/deals/AddDealDrawer";
import { GlobalSearch } from "./GlobalSearch";
import { ThemeToggle } from "./ThemeToggle";

/** The search box, the light/dark toggle and the primary "Add deal" button, on every page. */
export function TopBar() {
  const addDeal = useAddDeal();
  return (
    <header className="flex items-center justify-between gap-4">
      <GlobalSearch />
      <div className="flex items-center gap-3">
        <ThemeToggle />
        <Button onClick={() => addDeal.open()}>
          <Plus size={16} strokeWidth={2.5} aria-hidden />
          Add deal
        </Button>
      </div>
    </header>
  );
}
