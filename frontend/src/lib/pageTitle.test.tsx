import { render, screen } from "@testing-library/react";
import { PageTitleProvider, usePageTitle, usePageTitleValue } from "./pageTitle";

function RecordPage({ name }: { name?: string }) {
  usePageTitle(name);
  return null;
}

function ShownTitle() {
  return <p>Title: {usePageTitleValue() ?? "none"}</p>;
}

function App({ name, showPage = true }: { name?: string; showPage?: boolean }) {
  return (
    <PageTitleProvider>
      <ShownTitle />
      {showPage && <RecordPage name={name} />}
    </PageTitleProvider>
  );
}

beforeEach(() => {
  document.title = "Accountable";
});

test("a record page names itself in the top bar and the browser tab", () => {
  render(<App name="Harbor Health" />);
  expect(screen.getByText("Title: Harbor Health")).toBeInTheDocument();
  expect(document.title).toBe("Harbor Health · Accountable");
});

test("while the record is still loading, nothing changes", () => {
  render(<App />);
  expect(screen.getByText("Title: none")).toBeInTheDocument();
  expect(document.title).toBe("Accountable");
});

test("leaving the page puts the plain title back", () => {
  const { rerender } = render(<App name="Harbor Health" />);
  rerender(<App name="Harbor Health" showPage={false} />);
  expect(screen.getByText("Title: none")).toBeInTheDocument();
  expect(document.title).toBe("Accountable");
});

test("outside a provider the title is simply absent", () => {
  render(
    <>
      <ShownTitle />
      <RecordPage name="Ignored" />
    </>,
  );
  expect(screen.getByText("Title: none")).toBeInTheDocument();
});
