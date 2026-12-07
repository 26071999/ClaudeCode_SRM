import "@testing-library/jest-dom/vitest";
import { fakeApi, fakeFetch } from "./test/fakeApi";

// The API client asks for relative URLs such as "/api/deals". A browser resolves them against the
// page; Node's Request refuses them, so tests resolve them against a fixed origin.
const NodeRequest = globalThis.Request;
globalThis.Request = class extends NodeRequest {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    super(typeof input === "string" ? new URL(input, "http://localhost") : input, init);
  }
} as typeof Request;

// Every request goes to the fake backend; tests set its routes with fakeApi().
globalThis.fetch = fakeFetch as typeof fetch;
beforeEach(() => fakeApi({}));
