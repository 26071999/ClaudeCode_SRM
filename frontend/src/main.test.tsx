import { screen } from "@testing-library/react";
import { act } from "react";
import { fakeApi } from "./test/fakeApi";
// Load the app while collecting tests; main.tsx itself is imported in the test, once #root exists.
import "./app/routes";

test("the entry point mounts the app into #root", async () => {
  fakeApi({ "GET /api/dashboard": { status: 404, body: { detail: "Not here" } } });
  const root = document.createElement("div");
  root.id = "root";
  document.body.append(root);

  await act(async () => {
    await import("./main");
  });

  expect(await screen.findByRole("navigation", { name: "Main" })).toBeInTheDocument();
  expect(root).toContainElement(screen.getByRole("navigation", { name: "Breadcrumb" }));
});
