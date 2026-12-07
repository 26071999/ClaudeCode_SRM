import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type Ctx = { title: string | null; setTitle: (t: string | null) => void };
const PageTitleContext = createContext<Ctx>({ title: null, setTitle: () => {} });

export function PageTitleProvider({ children }: { children: ReactNode }) {
  const [title, setTitle] = useState<string | null>(null);
  return <PageTitleContext.Provider value={{ title, setTitle }}>{children}</PageTitleContext.Provider>;
}

/** A record page calls this with its name; the top bar shows it as the last breadcrumb. */
export function usePageTitle(title: string | undefined) {
  const { setTitle } = useContext(PageTitleContext);
  useEffect(() => {
    if (!title) return;
    setTitle(title);
    document.title = `${title} · Accountable`;
    return () => {
      setTitle(null);
      document.title = "Accountable";
    };
  }, [title, setTitle]);
}

export function usePageTitleValue() {
  return useContext(PageTitleContext).title;
}
