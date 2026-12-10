import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "./HoverCard";

const viewport = document.documentElement;

beforeEach(() => {
  Object.defineProperties(viewport, {
    clientWidth: { value: 1000, configurable: true },
    clientHeight: { value: 800, configurable: true },
  });
});

afterEach(() => {
  Reflect.deleteProperty(viewport, "clientWidth");
  Reflect.deleteProperty(viewport, "clientHeight");
});

const line = (x: number, y: number, width: number) =>
  DOMRect.fromRect({ x, y, width, height: 20 });

// The happy-dom popup measures 0×0, so its position is the middle of the top
// edge of whatever it is anchored to.
const FIRST_LINE = {
  lines: line(600, 300, 100),
  card: "translate(650px, 300px)",
};
const SECOND_LINE = {
  lines: line(100, 330, 80),
  card: "translate(140px, 330px)",
};

const layOut = (link: HTMLElement, lines: DOMRect[]) => {
  link.getClientRects = () =>
    Object.assign([...lines], {
      item: (index: number) => lines[index] ?? null,
    });
  const left = Math.min(...lines.map((rect) => rect.left));
  const top = Math.min(...lines.map((rect) => rect.top));
  link.getBoundingClientRect = () =>
    DOMRect.fromRect({
      x: left,
      y: top,
      width: Math.max(...lines.map((rect) => rect.right)) - left,
      height: Math.max(...lines.map((rect) => rect.bottom)) - top,
    });
};

const renderWrappedLink = ({ delay = 0 } = {}) => {
  render(
    <HoverCard>
      <HoverCardTrigger href="https://example.com" delay={delay}>
        a survey
      </HoverCardTrigger>
      <HoverCardContent sideOffset={0}>preview</HoverCardContent>
    </HoverCard>,
  );
  const link = screen.getByRole("link", { name: "a survey" });
  layOut(link, [FIRST_LINE.lines, SECOND_LINE.lines]);
  return link;
};

const expectCardAt = async (transform: string) => {
  const card = await screen.findByText("preview");
  await waitFor(() =>
    expect(card.parentElement?.style.transform).toBe(transform),
  );
};

it("opens above the hovered line of a wrapped link", async () => {
  fireEvent.mouseEnter(renderWrappedLink(), { clientX: 620, clientY: 310 });

  await expectCardAt(FIRST_LINE.card);
});

it("opens above the second line when that is the one hovered", async () => {
  fireEvent.mouseEnter(renderWrappedLink(), { clientX: 120, clientY: 340 });

  await expectCardAt(SECOND_LINE.card);
});

it("picks the nearest line when the pointer is just outside them all", async () => {
  fireEvent.mouseEnter(renderWrappedLink(), { clientX: 120, clientY: 351 });

  await expectCardAt(SECOND_LINE.card);
});

it("counts the edge two touching lines share as the later line", async () => {
  const link = renderWrappedLink();
  layOut(link, [line(100, 300, 300), line(100, 320, 80)]);
  fireEvent.mouseEnter(link, { clientX: 120, clientY: 320 });

  await expectCardAt("translate(140px, 320px)");
});

it("moves to the other line when the pointer does", async () => {
  const link = renderWrappedLink();
  fireEvent.mouseEnter(link, { clientX: 620, clientY: 310 });
  await expectCardAt(FIRST_LINE.card);

  fireEvent.mouseMove(link, { clientX: 120, clientY: 340 });

  await expectCardAt(SECOND_LINE.card);
});

it("opens above the line the pointer reached during the open delay", async () => {
  const link = renderWrappedLink({ delay: 50 });
  fireEvent.mouseEnter(link, { clientX: 620, clientY: 310 });
  fireEvent.mouseMove(link, { clientX: 120, clientY: 340 });
  expect(screen.queryByText("preview")).toBeNull();

  await expectCardAt(SECOND_LINE.card);
});

it("opens above the first line on keyboard focus after a hover on another", async () => {
  const link = renderWrappedLink();
  fireEvent.mouseEnter(link, { clientX: 120, clientY: 340 });
  await expectCardAt(SECOND_LINE.card);
  fireEvent.keyDown(link, { key: "Escape" });
  // Base UI ignores focus on the link after Escape until the pointer leaves it.
  fireEvent.mouseLeave(link);
  await waitFor(() => expect(screen.queryByText("preview")).toBeNull());

  act(() => link.focus());

  await expectCardAt(FIRST_LINE.card);
});

it("opens above the first line on keyboard focus", async () => {
  const link = renderWrappedLink();
  act(() => link.focus());

  await expectCardAt(FIRST_LINE.card);
});

it("moves to the last line left when a resize removes the hovered one", async () => {
  const link = renderWrappedLink();
  layOut(link, [FIRST_LINE.lines, line(100, 330, 600), line(100, 360, 80)]);
  fireEvent.mouseEnter(link, { clientX: 120, clientY: 370 });
  await expectCardAt("translate(140px, 360px)");
  fireEvent.mouseLeave(link, {
    relatedTarget: screen.getByText("preview"),
  });

  layOut(link, [FIRST_LINE.lines, SECOND_LINE.lines]);
  fireEvent(window, new Event("resize"));

  await expectCardAt(SECOND_LINE.card);
});

it.each(["scroll", "resize"])(
  "moves to the line a %s brings under a still pointer",
  async (type) => {
    const link = renderWrappedLink();
    layOut(link, [line(100, 300, 300), line(100, 320, 80)]);
    fireEvent.mouseEnter(link, { clientX: 120, clientY: 310 });
    await expectCardAt("translate(250px, 300px)");

    layOut(link, [line(100, 280, 300), line(100, 300, 80)]);
    fireEvent(window, new Event(type));

    await expectCardAt("translate(140px, 300px)");
  },
);

it("keeps its line through a scroll once the pointer has left the link", async () => {
  const link = renderWrappedLink();
  layOut(link, [line(100, 300, 300), line(100, 320, 80)]);
  fireEvent.mouseEnter(link, { clientX: 120, clientY: 310 });
  await expectCardAt("translate(250px, 300px)");
  fireEvent.mouseLeave(link, {
    relatedTarget: screen.getByText("preview"),
  });

  layOut(link, [line(100, 280, 300), line(100, 300, 80)]);
  fireEvent.scroll(window);

  await expectCardAt("translate(250px, 280px)");
});
