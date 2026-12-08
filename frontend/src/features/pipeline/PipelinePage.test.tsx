import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast, Toaster } from "sonner";
import { AddDealProvider } from "../deals/AddDealDrawer";
import type { Deal } from "../deals/hooks";
import type { Stage } from "../deals/stages";
import { calls, fakeApi, type Handler } from "../../test/fakeApi";
import { renderPage } from "../../test/render";
import { aDeal } from "../../test/samples";
import { PipelinePage } from "./PipelinePage";

const harbor = aDeal({ id: 1, name: "Harbor rollout", stage: "new", probability: 20, value: 10000, position: 0 });
const birch = aDeal({ id: 2, name: "Birch fleet", stage: "new", probability: 20, value: 5000, position: 1 });
const cedar = aDeal({ id: 3, name: "Cedar renewal", stage: "qualified", probability: 40, value: 8000, position: 0 });

// jsdom has no layout. dnd-kit measures cards and columns to find where a dragged card lands,
// so lay the board out as six 200px-wide columns, each with its cards stacked 90px apart below a 100px header.
// The floating card sits in a wrapper placed with fixed-position inline styles, so its box is read from them.
const COLUMN_ORDER: Stage[] = ["new", "qualified", "proposal", "negotiation", "won", "lost"];
const realRect = HTMLElement.prototype.getBoundingClientRect;

function box(left: number, top: number, width: number, height: number): DOMRect {
  return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON() {} };
}

function fakeLayout(this: HTMLElement): DOMRect {
  const overlay = this.closest<HTMLElement>("[style*='position: fixed']");
  if (overlay) {
    const px = (v: string) => parseFloat(v) || 0;
    const { left, top, width, height } = overlay.style;
    return box(px(left), px(top), px(width), px(height));
  }
  if (this.dataset.testid === "board") return box(0, 0, 1200, 1000);
  const column = this.closest<HTMLElement>("section[data-testid^='column-']");
  if (!column) return box(0, 0, 0, 0);
  const left = COLUMN_ORDER.indexOf(column.id as Stage) * 200;
  const list = column.lastElementChild!;
  const cards = [...list.children].filter((c) => c.tagName === "DIV");
  if (this === list) return box(left, 100, 180, Math.max(80, cards.length * 90 + 8));
  if (this.parentElement === list) return box(left, 100 + cards.indexOf(this) * 90, 180, 80);
  return box(left, 0, 180, 90);
}

beforeEach(() => {
  HTMLElement.prototype.getBoundingClientRect = fakeLayout;
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  HTMLElement.prototype.getBoundingClientRect = realRect;
  // Toasts live in one store for the whole run; clear them so each test sees only its own.
  toast.dismiss();
});

/** A fake server whose deal list follows the moves it accepts. */
function fakeBoard(deals: Deal[], move?: Handler) {
  let saved = deals;
  const accept: Handler = ({ path, body }) => {
    const id = Number(path.split("/")[3]);
    const { stage } = body as { stage: Stage };
    const moved = { ...saved.find((d) => d.id === id)!, stage, probability: stage === "qualified" ? 40 : 20 };
    saved = saved.map((d) => (d.id === id ? moved : d));
    return moved;
  };
  fakeApi({
    "GET /api/deals": () => saved,
    "GET /api/contacts": [],
    "GET /api/organizations": [],
    "POST /api/deals/:id/move": move ?? accept,
  });
}

const column = (stage: Stage) => screen.getByTestId(`column-${stage}`);
const cardsIn = (stage: Stage) =>
  within(column(stage))
    .queryAllByTestId("deal-card")
    .map((c) => c.getAttribute("aria-label")?.split(",")[0]);
const card = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name},`) });
const slotIn = (stage: Stage) => within(column(stage)).queryByTestId("drop-slot") !== null;
const isMarked = (stage: Stage) => column(stage).querySelector("[data-highlighted]") !== null;
const moves = () => calls.filter((c) => c.method === "POST" && c.path.endsWith("/move"));

/** The board as the app's layout hosts it: with the shared add deal form and toasts. */
function renderBoard(url = "/pipeline") {
  return renderPage(
    <AddDealProvider>
      <PipelinePage />
      <Toaster />
    </AddDealProvider>,
    { url, path: "/pipeline" },
  );
}

async function openBoard(url = "/pipeline") {
  const user = userEvent.setup();
  const view = renderBoard(url);
  await screen.findByTestId("board");
  return { user, ...view };
}

async function pickUp(user: ReturnType<typeof userEvent.setup>, name: string) {
  card(name).focus();
  await user.keyboard("[Space]");
  await screen.findByTestId("drag-card");
}

test("shows each deal in its stage's column, with the open totals", async () => {
  fakeBoard([harbor, birch, cedar]);
  await openBoard();
  expect(cardsIn("new")).toEqual(["Harbor rollout", "Birch fleet"]);
  expect(cardsIn("qualified")).toEqual(["Cedar renewal"]);
  expect(within(column("proposal")).getByText("Drop a deal here")).toBeInTheDocument();
  expect(screen.getByTestId("open-value")).toHaveTextContent("$23,000");
});

test("a server failure shows an error instead of the board", async () => {
  fakeApi({ "GET /api/deals": { status: 500, body: { detail: "Database is down" } } });
  renderBoard();
  expect(await screen.findByText(/Database is down/)).toBeInTheDocument();
  expect(screen.queryByTestId("board")).not.toBeInTheDocument();
});

test("Space, right arrow, Space moves a deal to the next stage and saves it", async () => {
  fakeBoard([harbor, birch, cedar]);
  const { user } = await openBoard();
  await pickUp(user, "Harbor rollout");
  await user.keyboard("{ArrowRight}");
  await waitFor(() => expect(slotIn("qualified")).toBe(true));
  await user.keyboard("[Space]");

  expect(await screen.findByText("Harbor rollout moved to Qualified. Probability is now 40%.")).toBeInTheDocument();
  expect(moves()).toEqual([
    expect.objectContaining({ path: "/api/deals/1/move", body: { stage: "qualified", index: 0 } }),
  ]);
  expect(cardsIn("new")).toEqual(["Birch fleet"]);
  expect(card("Harbor rollout")).toHaveAccessibleName(/40%/);
});

test("left arrow moves a deal back a stage", async () => {
  fakeBoard([harbor, birch, cedar]);
  const { user } = await openBoard();
  await pickUp(user, "Cedar renewal");
  await user.keyboard("{ArrowLeft}");
  await waitFor(() => expect(slotIn("new")).toBe(true));
  await user.keyboard("[Space]");
  expect(await screen.findByText(/Cedar renewal moved to New/)).toBeInTheDocument();
});

test("a deal moved into an empty column lands there", async () => {
  fakeBoard([harbor, cedar]);
  const { user } = await openBoard();
  await pickUp(user, "Cedar renewal");
  await user.keyboard("{ArrowRight}");
  await waitFor(() => expect(slotIn("proposal")).toBe(true));
  await user.keyboard("[Space]");

  expect(await screen.findByText(/Cedar renewal moved to Proposal/)).toBeInTheDocument();
  expect(moves()).toEqual([expect.objectContaining({ body: { stage: "proposal", index: 0 } })]);
  expect(within(column("qualified")).getByText("Drop a deal here")).toBeInTheDocument();
});

test("a move the server refuses puts the card back and says so", async () => {
  fakeBoard([harbor, birch, cedar], () => ({ status: 500, body: { detail: "Database is down" } }));
  const { user } = await openBoard();
  await pickUp(user, "Harbor rollout");
  await user.keyboard("{ArrowRight}");
  await waitFor(() => expect(slotIn("qualified")).toBe(true));
  await user.keyboard("[Space]");

  expect(await screen.findByText(/Couldn't move the deal, so it's back where it was/)).toBeInTheDocument();
  expect(cardsIn("new")).toEqual(["Harbor rollout", "Birch fleet"]);
  expect(cardsIn("qualified")).toEqual(["Cedar renewal"]);
  expect(card("Harbor rollout")).toHaveAccessibleName(/20%/);
});

test("Escape cancels a move without saving", async () => {
  fakeBoard([harbor, birch, cedar]);
  const { user } = await openBoard();
  await pickUp(user, "Harbor rollout");
  await user.keyboard("{ArrowRight}");
  await waitFor(() => expect(slotIn("qualified")).toBe(true));
  await user.keyboard("{Escape}");

  await waitFor(() => expect(cardsIn("new")).toEqual(["Harbor rollout", "Birch fleet"]));
  expect(cardsIn("qualified")).toEqual(["Cedar renewal"]);
  expect(moves()).toHaveLength(0);
});

test("down arrow reorders a deal inside its column", async () => {
  fakeBoard([harbor, birch, cedar]);
  const { user } = await openBoard();
  await pickUp(user, "Harbor rollout");
  await user.keyboard("{ArrowDown}");
  await user.keyboard("[Space]");

  await waitFor(() => expect(cardsIn("new")).toEqual(["Birch fleet", "Harbor rollout"]));
  expect(moves()).toEqual([expect.objectContaining({ body: { stage: "new", index: 1 } })]);
  expect(screen.queryByText(/moved to/)).not.toBeInTheDocument();
});

test("two quick moves are saved one after the other, in the order they were made", async () => {
  // The first save hangs until released, like a slow server. Sent side by side, the second move could be
  // applied first, and the board would end in the wrong order after the refresh.
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  fakeBoard([harbor, birch, cedar], async ({ body }) => {
    if (moves().length === 1) await held;
    return { ...harbor, ...(body as object) };
  });
  const { user } = await openBoard();

  await pickUp(user, "Harbor rollout");
  await user.keyboard("{ArrowDown}");
  await user.keyboard("[Space]");
  await waitFor(() => expect(cardsIn("new")).toEqual(["Birch fleet", "Harbor rollout"]));
  await pickUp(user, "Harbor rollout");
  await user.keyboard("{ArrowUp}");
  await user.keyboard("[Space]");
  await waitFor(() => expect(cardsIn("new")).toEqual(["Harbor rollout", "Birch fleet"]));

  expect(moves()).toHaveLength(1); // the second save waits for the first
  release();
  await waitFor(() => expect(moves()).toHaveLength(2));
  expect(moves().map((m) => m.body)).toEqual([
    { stage: "new", index: 1 },
    { stage: "new", index: 0 },
  ]);
});

test("dropping a deal where it started saves nothing", async () => {
  fakeBoard([harbor, birch, cedar]);
  const { user } = await openBoard();
  await pickUp(user, "Harbor rollout");
  await user.keyboard("[Space]");

  await waitFor(() => expect(cardsIn("new")).toEqual(["Harbor rollout", "Birch fleet"]));
  expect(moves()).toHaveLength(0);
});

test.each([
  { edge: "first", key: "{ArrowLeft}", deal: harbor },
  { edge: "last", key: "{ArrowRight}", deal: aDeal({ id: 4, name: "Dune lost", stage: "lost", probability: 0 }) },
])("an arrow past the $edge column leaves the deal where it is", async ({ key, deal }) => {
  fakeBoard([deal]);
  const { user } = await openBoard();
  await pickUp(user, deal.name);
  await user.keyboard(key);
  await user.keyboard("[Space]");

  await waitFor(() => expect(cardsIn(deal.stage)).toEqual([deal.name]));
  expect(moves()).toHaveLength(0);
});

test("clicking a card or pressing Enter on it opens the deal", async () => {
  fakeBoard([harbor, birch]);
  const { user, router } = await openBoard();
  await user.click(card("Harbor rollout"));
  expect(router.state.location.pathname).toBe("/deals/1");

  await router.navigate("/pipeline");
  (await screen.findByRole("button", { name: /^Birch fleet,/ })).focus();
  await user.keyboard("{Enter}");
  expect(router.state.location.pathname).toBe("/deals/2");
});

test("#qualified scrolls to that column and marks it for a moment", async () => {
  fakeBoard([harbor, cedar]);
  await openBoard("/pipeline#qualified");

  expect(isMarked("qualified")).toBe(true);
  expect(isMarked("new")).toBe(false);
  // The mark is part of the render; the scroll runs in an effect just after it, so wait for it.
  await waitFor(() => expect(column("qualified").scrollIntoView).toHaveBeenCalled());
  await waitFor(() => expect(isMarked("qualified")).toBe(false), { timeout: 3000 });
});

test("a stage in the summary marks its column again", async () => {
  fakeBoard([harbor, cedar]);
  const { user } = await openBoard("/pipeline#qualified");
  await waitFor(() => expect(isMarked("qualified")).toBe(false), { timeout: 3000 });

  await user.click(screen.getAllByRole("link", { name: /^Qualified/ })[0]);
  expect(isMarked("qualified")).toBe(true);
});

test("#add opens the add deal form and clears the hash", async () => {
  fakeBoard([harbor]);
  const { router } = await openBoard("/pipeline#add");
  expect(await screen.findByRole("dialog", { name: "Add deal" })).toBeInTheDocument();
  expect(router.state.location.hash).toBe("");
});

test("a column's Add deal button starts the deal in that stage", async () => {
  fakeBoardThatAddsElm();
  const { user } = await openBoard();
  await user.click(screen.getByRole("button", { name: "Add deal to Proposal" }));
  const dialog = await screen.findByRole("dialog", { name: "Add deal" });
  expect(within(dialog).getByLabelText("Stage")).toHaveValue("proposal");

  await user.type(within(dialog).getByLabelText("Deal name"), "Elm pilot");
  await user.type(within(dialog).getByLabelText("Value (USD)"), "3000");
  await user.click(within(dialog).getByRole("button", { name: "Add deal" }));
  expect(await screen.findByText("Elm pilot added to Proposal")).toBeInTheDocument();
  expect(calls).toContainEqual(expect.objectContaining({ method: "POST", path: "/api/deals" }));
});

function fakeBoardThatAddsElm() {
  const elm = aDeal({ id: 9, name: "Elm pilot", stage: "proposal", value: 3000 });
  fakeApi({
    "GET /api/deals": [harbor],
    "GET /api/contacts": [],
    "GET /api/organizations": [],
    "POST /api/deals": elm,
  });
}

test("a card shows its organization, value, probability and close date, or that it is late", async () => {
  const late = aDeal({ id: 5, name: "Fern upgrade", organization_name: null, is_late: true, close_date: "2026-01-10" });
  const undated = aDeal({ id: 6, name: "Gale trial", stage: "won", probability: 100, close_date: null });
  fakeBoard([harbor, late, undated]);
  await openBoard();

  expect(card("Harbor rollout")).toHaveTextContent(/Harbor Health.*\$10,000.*20%.*Jul 15/);
  expect(card("Fern upgrade")).toHaveAccessibleName(/, late$/);
  expect(card("Fern upgrade")).toHaveTextContent(/Late/);
  expect(card("Fern upgrade")).not.toHaveTextContent("Harbor Health");
  expect(card("Gale trial")).toHaveTextContent(/\$12,000\s*100%$/);
});

// dnd-kit follows a mouse drag through events that reach the document, which is where a browser's
// pointer events bubble once the pressed card has moved to another column.
async function dragWithMouse(name: string, to: { x: number; y: number }) {
  const at = (x: number, y: number) => ({ isPrimary: true, button: 0, clientX: x, clientY: y });
  fireEvent.pointerDown(card(name), at(20, 120));
  fireEvent.pointerMove(document.body, at(40, 140));
  await screen.findByTestId("drag-card");
  fireEvent.pointerMove(document.body, at(to.x, to.y));
  return () => fireEvent.pointerUp(document.body, at(to.x, to.y));
}

test("dragging a card with the mouse into another column moves it there", async () => {
  fakeBoard([harbor, cedar]);
  await openBoard();
  const letGo = await dragWithMouse("Harbor rollout", { x: 230, y: 150 });
  await waitFor(() => expect(slotIn("qualified")).toBe(true));
  letGo();

  expect(await screen.findByText("Harbor rollout moved to Qualified. Probability is now 40%.")).toBeInTheDocument();
});

test("letting go of a card outside the board puts it back without saving", async () => {
  fakeBoard([harbor, cedar]);
  await openBoard();
  const letGo = await dragWithMouse("Harbor rollout", { x: 5000, y: 5000 });
  letGo();

  await waitFor(() => expect(cardsIn("new")).toEqual(["Harbor rollout"]));
  expect(cardsIn("qualified")).toEqual(["Cedar renewal"]);
  expect(moves()).toHaveLength(0);
});
