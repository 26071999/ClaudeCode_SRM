// Renders a page the way the app does (query client, router, layout providers), at a given URL.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { createMemoryRouter, RouterProvider, type RouteObject } from "react-router";
// Loaded with the test file, not inside the first test: the whole app takes seconds to load the first time.
import { router as appRouter } from "../app/routes";

/** A fresh query client per test, with no retries, so failures show at once. */
export function testQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
}

/** Renders `element` at `url`. `path` is the route pattern, such as "/deals/:id". */
export function renderPage(element: ReactElement, { url = "/", path = "/" }: { url?: string; path?: string } = {}) {
  const queryClient = testQueryClient();
  const routes: RouteObject[] = [
    { path, element },
    { path: "*", element: <p>Somewhere else</p> },
  ];
  const router = createMemoryRouter(routes, { initialEntries: [url] });
  const view = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { ...view, router, queryClient };
}

/** Renders the whole app (the real routes and layout) at `url`. */
export async function renderApp(url = "/") {
  const router = createMemoryRouter(appRouter.routes, { initialEntries: [url] });
  const queryClient = testQueryClient();
  const view = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { ...view, router, queryClient };
}
