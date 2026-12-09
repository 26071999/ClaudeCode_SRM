import { act, renderHook } from "@testing-library/react";
import { readSidebar, saveSidebar, SIDEBAR_STORAGE_KEY, useSidebar } from "./sidebar";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

const storageThrows = (method: "getItem" | "setItem") =>
  vi.spyOn(Storage.prototype, method).mockImplementation(() => {
    throw new DOMException("blocked", "SecurityError");
  });

test("the key is the one the spec names", () => {
  expect(SIDEBAR_STORAGE_KEY).toBe("accountable-sidebar");
});

test("readSidebar is expanded when nothing is saved", () => {
  expect(readSidebar()).toBe("expanded");
});

test("readSidebar returns the saved state", () => {
  localStorage.setItem(SIDEBAR_STORAGE_KEY, "collapsed");
  expect(readSidebar()).toBe("collapsed");
  localStorage.setItem(SIDEBAR_STORAGE_KEY, "expanded");
  expect(readSidebar()).toBe("expanded");
});

test.each(["wide", "", "COLLAPSED", " collapsed"])("readSidebar is expanded for the unknown value %j", (value) => {
  localStorage.setItem(SIDEBAR_STORAGE_KEY, value);
  expect(readSidebar()).toBe("expanded");
});

test("readSidebar is expanded when the browser won't read storage", () => {
  storageThrows("getItem");
  expect(readSidebar()).toBe("expanded");
});

test("saveSidebar writes the state", () => {
  saveSidebar("collapsed");
  expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe("collapsed");
});

test("saveSidebar doesn't throw when the browser won't save", () => {
  storageThrows("setItem");
  expect(() => saveSidebar("collapsed")).not.toThrow();
});

test("useSidebar starts from the saved state and the toggle flips and saves it", () => {
  localStorage.setItem(SIDEBAR_STORAGE_KEY, "collapsed");
  const { result } = renderHook(() => useSidebar());
  expect(result.current.expanded).toBe(false);

  act(() => result.current.toggle());
  expect(result.current.expanded).toBe(true);
  expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe("expanded");
});

test("the toggle still works when the browser won't save", () => {
  storageThrows("setItem");
  const { result } = renderHook(() => useSidebar());
  act(() => result.current.toggle());
  expect(result.current.expanded).toBe(false);
});
