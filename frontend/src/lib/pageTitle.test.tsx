import { render } from "@testing-library/react";
import { usePageTitle } from "./pageTitle";

function RecordPage({ name }: { name?: string }) {
  usePageTitle(name);
  return null;
}

beforeEach(() => {
  document.title = "Accountable";
});

test("a record page names the browser tab", () => {
  render(<RecordPage name="Harbor Health" />);
  expect(document.title).toBe("Harbor Health · Accountable");
});

test("while the record is still loading, nothing changes", () => {
  render(<RecordPage />);
  expect(document.title).toBe("Accountable");
});

test("leaving the page puts the plain title back", () => {
  const { unmount } = render(<RecordPage name="Harbor Health" />);
  unmount();
  expect(document.title).toBe("Accountable");
});
