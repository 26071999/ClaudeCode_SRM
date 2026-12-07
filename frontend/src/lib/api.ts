import createClient from "openapi-fetch";
import type { components, paths } from "./api-types";

export type Schemas = components["schemas"];

export const client = createClient<paths>({ baseUrl: "/" });

/** An API failure: a 404, a 422 with one message per field, or anything else. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
  get notFound() {
    return this.status === 404;
  }
}

type ValidationItem = { loc?: (string | number)[]; msg?: string };

/** Turns FastAPI's error bodies into an ApiError. 422 bodies become per-field messages. */
export function toApiError(status: number, body: unknown): ApiError {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (status === 422 && Array.isArray(detail)) {
    const fieldErrors: Record<string, string> = {};
    for (const item of detail as ValidationItem[]) {
      const loc = item.loc ?? [];
      const field = String(loc.length > 1 ? loc[loc.length - 1] : (loc[0] ?? "form"));
      if (!fieldErrors[field]) fieldErrors[field] = cleanMessage(item.msg ?? "Not valid");
    }
    return new ApiError("Please check the highlighted fields", 422, fieldErrors);
  }
  if (status === 404) {
    return new ApiError(typeof detail === "string" ? detail : "Not found", 404);
  }
  return new ApiError(typeof detail === "string" ? detail : `The server answered ${status}`, status);
}

function cleanMessage(msg: string): string {
  return msg.replace(/^Value error, /, "");
}

/** Unwraps an openapi-fetch result: returns the data or throws an ApiError. */
export async function unwrap<T>(
  call: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  let result: { data?: T; error?: unknown; response: Response };
  try {
    result = await call;
  } catch {
    throw new ApiError("Can't reach the server. Is it running?", 0);
  }
  if (!result.response.ok) throw toApiError(result.response.status, result.error);
  return result.data as T;
}
