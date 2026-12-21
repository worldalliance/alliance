import { DEFAULT_SHARE_CARD_BACKGROUNDS } from "@alliance/common/forms/share-card";
import {
  SHARE_HINT,
  SHARE_HINT_COPIED,
} from "@alliance/shared/forms/useShareCard";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { fireEvent, render, screen } from "@testing-library/react";
import ShareCardPanel from "./ShareCardPanel";

const card = {
  headline: "I did it",
  callToAction: "Join me",
  backgrounds: DEFAULT_SHARE_CARD_BACKGROUNDS,
};
const urlFor = (backgroundId: string) =>
  `https://example.test/share/${backgroundId}`;

serveApi(
  routes({
    "GET /shareCards/preview": () =>
      Response.json({ image: "data:image/png;base64,AA" }),
    "POST /shareCards": async ({ request }) => {
      const { backgroundId } = await request.json();
      return Response.json({
        url: urlFor(backgroundId),
        imageUrl: `${urlFor(backgroundId)}/image.png`,
        backgroundId,
      });
    },
  }),
);

it("copies the card's link and says what to do with it", async () => {
  render(<ShareCardPanel formId={7} card={card} />, queryWrapper());

  expect(screen.getByRole("status").textContent).toBe(SHARE_HINT);
  fireEvent.click(await screen.findByRole("button", { name: "Copy link" }));
  expect(await screen.findByRole("button", { name: "Copied!" })).toBeTruthy();
  expect(await navigator.clipboard.readText()).toBe(urlFor("grass"));
  expect(screen.getByRole("status").textContent).toBe(SHARE_HINT_COPIED);
  expect(screen.queryByRole("group", { name: "Card backgrounds" })).toBeNull();
});
