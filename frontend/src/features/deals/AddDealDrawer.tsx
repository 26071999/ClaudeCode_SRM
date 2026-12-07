import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { DealDrawer } from "./DealDrawer";
import type { Deal } from "./hooks";
import type { Stage } from "./stages";

type AddDealApi = { open: (opts?: { stage?: Stage; onSaved?: (deal: Deal) => void }) => void };
const AddDealContext = createContext<AddDealApi | null>(null);

/** Holds the one "Add deal" drawer, so the top bar and the board can open it from any page. */
export function AddDealProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ open: boolean; stage: Stage; onSaved?: (deal: Deal) => void }>({
    open: false,
    stage: "new",
  });
  const open = useCallback<AddDealApi["open"]>(
    (opts) => setState({ open: true, stage: opts?.stage ?? "new", onSaved: opts?.onSaved }),
    [],
  );
  const api = useMemo(() => ({ open }), [open]);
  return (
    <AddDealContext.Provider value={api}>
      {children}
      <DealDrawer
        open={state.open}
        defaultStage={state.stage}
        onOpenChange={(o) => setState((s) => ({ ...s, open: o }))}
        onSaved={state.onSaved}
      />
    </AddDealContext.Provider>
  );
}

export function useAddDeal(): AddDealApi {
  const ctx = useContext(AddDealContext);
  if (!ctx) throw new Error("useAddDeal needs AddDealProvider");
  return ctx;
}
