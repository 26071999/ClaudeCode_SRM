import { Outlet } from "react-router";
import { Toaster } from "sonner";
import { TipProvider } from "../components/ui/Tip";
import { AddDealProvider } from "../features/deals/AddDealDrawer";
import { PageTitleProvider } from "../lib/pageTitle";
import { Rail } from "./Rail";
import { TopBar } from "./TopBar";

export function Layout() {
  return (
    <PageTitleProvider>
      <AddDealProvider>
        <TipProvider>
          <div className="grid min-h-screen grid-cols-[88px_1fr]">
            <div className="bg-midnight">
              <Rail />
            </div>
            <main className="flex min-w-0 flex-col gap-5 px-8 pt-7 pb-9">
              <TopBar />
              <Outlet />
            </main>
          </div>
        </TipProvider>
        <Toaster
          position="bottom-right"
          toastOptions={{
            unstyled: true,
            classNames: {
              toast:
                "flex w-[380px] items-center gap-2.5 rounded-xl bg-midnight px-4 py-3 text-sm text-white shadow-toast",
              title: "font-medium",
              actionButton: "ml-auto rounded-lg bg-sea-green px-2.5 py-1 text-xs font-semibold text-midnight",
              error: "bg-danger",
            },
          }}
        />
      </AddDealProvider>
    </PageTitleProvider>
  );
}
