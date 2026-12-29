import { render } from "@testing-library/react";
import { DrawnCopy, DrawnPage, useHoldsDrawnCopy } from "./drawnCopy";

function Part({ loading }: { loading: boolean }) {
  useHoldsDrawnCopy(loading);
  return null;
}

const renderPage = () => {
  const drawn = { now: false };
  const page = (id: string, ...parts: boolean[]) => (
    <DrawnPage
      key={id}
      copy={DrawnCopy.First}
      onDrawn={(now) => {
        drawn.now = now;
      }}
    >
      {parts.map((loading, index) => (
        <Part key={index} loading={loading} />
      ))}
    </DrawnPage>
  );
  const view = render(page("a", true, true));
  return {
    drawn,
    show: (id: string, ...parts: boolean[]) =>
      view.rerender(page(id, ...parts)),
  };
};

it("has drawn once no part is loading, until one loads again", () => {
  const { drawn, show } = renderPage();
  expect(drawn.now).toBe(false);
  show("a", false, true);
  expect(drawn.now).toBe(false);
  show("a", false);
  expect(drawn.now).toBe(true);
  show("a", false, true);
  expect(drawn.now).toBe(false);
});

it("counts a page that comes back as not drawn until it draws again", () => {
  const { drawn, show } = renderPage();
  show("a", false);
  expect(drawn.now).toBe(true);
  show("b", true);
  expect(drawn.now).toBe(false);
  show("a", true);
  expect(drawn.now).toBe(false);
  show("a", false);
  expect(drawn.now).toBe(true);
});
