// A fake backend for component tests. Test setup routes every `fetch` through `fakeFetch`,
// so the real API client (openapi-fetch) is used unchanged.
// For a .NET reader: like a stub HttpMessageHandler behind HttpClient.

type Reply = { status?: number; body?: unknown } | unknown;
export type Handler = (request: { method: string; path: string; query: URLSearchParams; body: unknown }) => Reply;

/** A key such as "GET /api/deals" or "POST /api/deals/:id/move" mapped to a reply or a handler. */
export type Routes = Record<string, Reply | Handler>;

let routes: Routes = {};
export const calls: { method: string; path: string; body: unknown }[] = [];

/** Sets the fake backend's routes for the current test. Unknown routes answer 404. */
export function fakeApi(next: Routes) {
  routes = next;
  calls.length = 0;
}

/** Changes or adds routes without clearing the call log. */
export function updateApi(more: Routes) {
  routes = { ...routes, ...more };
}

function match(pattern: string, method: string, path: string): boolean {
  const [m, p] = pattern.split(" ");
  if (m !== method) return false;
  const want = p.split("/");
  const got = path.split("/");
  return want.length === got.length && want.every((part, i) => part.startsWith(":") || part === got[i]);
}

// A reply object holds only `status` (a number) and `body`. Records such as a contact also have a
// `status` field ("customer"), so anything else is sent back as JSON as it is.
const isReply = (r: unknown): r is { status?: number; body?: unknown } => {
  if (typeof r !== "object" || r === null || Array.isArray(r)) return false;
  const keys = Object.keys(r);
  const status = (r as { status?: unknown }).status;
  return (
    keys.length > 0 &&
    keys.every((k) => k === "status" || k === "body") &&
    ["number", "undefined"].includes(typeof status)
  );
};

export async function fakeFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const request = input instanceof Request ? input : new Request(new URL(String(input), "http://localhost"), init);
  const url = new URL(request.url);
  const text = await request.text();
  const body = text ? JSON.parse(text) : undefined;
  calls.push({ method: request.method, path: url.pathname, body });

  const key = Object.keys(routes).find((k) => match(k, request.method, url.pathname));
  if (!key) return json(404, { detail: `No fake route for ${request.method} ${url.pathname}` });
  const route = routes[key];
  const reply =
    typeof route === "function"
      ? await (route as Handler)({ method: request.method, path: url.pathname, query: url.searchParams, body })
      : route;
  if (isReply(reply)) return json(reply.status ?? 200, reply.body);
  return json(200, reply);
}

function json(status: number, body: unknown): Response {
  if (status === 204 || body === undefined) return new Response(null, { status: status === 200 ? 204 : status });
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}
