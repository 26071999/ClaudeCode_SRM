import { useState } from "react";

// Whether the sidebar is expanded or collapsed (R8.6, concern 20). Saved in localStorage like the light/dark mode,
// so it survives a reload and `npm run seed` leaves it alone.

export type SidebarState = "expanded" | "collapsed";

export const SIDEBAR_STORAGE_KEY = "accountable-sidebar";

/** The saved state; expanded when nothing is saved, the value is unknown, or the browser won't let us read it. */
export function readSidebar(): SidebarState {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "collapsed" ? "collapsed" : "expanded";
  } catch {
    return "expanded";
  }
}

/** Remembers the state. A browser that won't save just means the choice lasts until the page closes. */
export function saveSidebar(state: SidebarState) {
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, state);
  } catch {
    // Nothing to do: the sidebar still changes on this page.
  }
}

/** The current state, read once on first render so the sidebar never draws one way and then jumps, and a toggle. */
export function useSidebar() {
  const [state, setState] = useState<SidebarState>(readSidebar);
  const toggle = () => {
    const next: SidebarState = state === "expanded" ? "collapsed" : "expanded";
    saveSidebar(next);
    setState(next);
  };
  return { expanded: state === "expanded", toggle };
}
