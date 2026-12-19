import { DrawnCopy, DrawnPage } from "@alliance/shared/lib/drawnCopy";
import { list } from "@alliance/shared/lib/testing/notificationApi";
import { held } from "@alliance/shared/lib/testing/pending";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { act, render, waitFor } from "@testing-library/react";
import { beforeEach, expect, it } from "bun:test";
import HomeUpdatesCarousel from "./HomeUpdatesCarousel";

let answer = held();
let status = 200;
serveApi(
  routes({
    "GET /notifs": () => list([]),
    "GET /actions/updates": () => answer.until(Response.json([], { status })),
  }),
);
beforeEach(() => {
  answer = held();
  status = 200;
});

const renderDrawn = () => {
  const drawn: boolean[] = [];
  const { wrapper: Queries } = queryWrapper();
  render(
    <Queries>
      <DrawnPage copy={DrawnCopy.First} onDrawn={(now) => void drawn.push(now)}>
        <HomeUpdatesCarousel />
      </DrawnPage>
    </Queries>,
  );
  return drawn;
};

it.each([
  { outcome: "loads", answered: 200 },
  { outcome: "fails", answered: 500 },
])("holds a drawn page until its updates $outcome", async ({ answered }) => {
  status = answered;
  const drawn = renderDrawn();
  expect(drawn.at(-1)).toBe(false);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  expect(drawn.at(-1)).toBe(false);
  answer.release();
  await waitFor(() => expect(drawn.at(-1)).toBe(true));
});
