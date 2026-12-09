import { useEffect } from "react";

/** A record page calls this with its name, which then names the browser tab. */
export function usePageTitle(title: string | undefined) {
  useEffect(() => {
    if (!title) return;
    document.title = `${title} · Accountable`;
    return () => {
      document.title = "Accountable";
    };
  }, [title]);
}
