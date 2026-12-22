import { RadioDisplay } from "@alliance/common/forms/action-cards";
import type { RadioField } from "@alliance/common/forms/form-schema";
import {
  actionCardsFailed,
  CONTRIBUTION_LABEL,
} from "@alliance/shared/forms/useActionCards";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { SiteAppProvider } from "../ui/SiteAppProvider";
import { ActionCardsField } from "./ActionCardsField";

const field: RadioField = {
  id: "favorite",
  type: "input",
  kind: "radio",
  label: "Your favorite project",
  display: RadioDisplay.ActionCards,
  showContributions: true,
  favoriteButton: true,
  options: [
    { label: "Clean air", value: "12" },
    { label: "Fair pay", value: "40" },
  ],
};

const cleanAir = {
  actionId: 12,
  name: "Clean air",
  image: null,
  usersCompleted: 259,
  participantPictures: [],
  latestUpdate: {
    id: 1,
    actionId: 12,
    actionName: "Clean air",
    actionUsersCompleted: 259,
    title: "We won",
    date: "2026-11-01T00:00:00.000Z",
    cardImage: null,
    schema: {},
  },
  contribution: {
    id: 5,
    formId: 3,
    answers: { did: "Wrote to **my mayor**\nabout the bus lanes" },
    publicAnswers: { did: true },
    deviceType: null,
    visibilityValidatorResults: {},
    schemaSnapshot: {
      pages: [
        {
          id: "p1",
          fields: [
            { id: "did", type: "input", kind: "textarea", label: "Did" },
          ],
        },
      ],
      outputViews: [
        { type: "default", id: "out", blocks: [{ id: "b", fieldId: "did" }] },
      ],
    },
  },
};

let cards: () => Response;

serveApi(routes({ "GET /actionCards": () => cards() }));

const renderCards = (params: {
  value?: string;
  onChange?: (value: unknown) => void;
  options?: Partial<RadioField>;
  isOutputView?: boolean;
}) =>
  render(
    <MemoryRouter>
      <SiteAppProvider>
        <ActionCardsField
          field={{ ...field, ...params.options }}
          value={params.value}
          onChange={params.onChange}
          errorMessage={null}
          required={false}
          isOutputView={params.isOutputView}
        />
      </SiteAppProvider>
    </MemoryRouter>,
    queryWrapper(),
  );

const favorites = () => screen.getAllByRole("button", { name: "Favorite" });

describe("ActionCardsField", () => {
  it("shows each project's latest update and what the member did, and picks a card, even one peeking in, with its favorite button", async () => {
    cards = () => Response.json({ cards: [cleanAir] });
    const picked: unknown[] = [];
    renderCards({ value: "12", onChange: (value) => picked.push(value) });

    expect(await screen.findByText("We won")).toBeTruthy();
    expect(
      screen.getByText("Wrote to my mayor about the bus lanes", {
        exact: false,
      }),
    ).toBeTruthy();
    expect(screen.getByText(CONTRIBUTION_LABEL)).toBeTruthy();
    expect(screen.getByText("259 members participated")).toBeTruthy();
    expect(
      favorites().map((button) => button.getAttribute("aria-pressed")),
    ).toEqual(["true", "false"]);

    // A slide that moved on the press would slip out from under the click.
    fireEvent.focus(favorites()[1]);
    fireEvent.click(favorites()[1]);
    expect(picked).toEqual(["40"]);
    expect(
      screen
        .getByRole("button", { name: "Show project 1 of 2" })
        .getAttribute("aria-current"),
    ).toBe("true");
  });

  it("takes the favorite back on a second press", async () => {
    cards = () => Response.json({ cards: [cleanAir] });
    const picked: unknown[] = [];
    renderCards({ value: "12", onChange: (value) => picked.push(value) });

    await screen.findByText("We won");
    fireEvent.click(favorites()[0]);
    expect(picked).toEqual([""]);
  });

  it("leaves out the favorite button and what the member did unless turned on", async () => {
    cards = () => Response.json({ cards: [cleanAir] });
    renderCards({
      onChange: () => {},
      options: { showContributions: false, favoriteButton: false },
    });

    expect(await screen.findByText("We won")).toBeTruthy();
    expect(screen.queryByText(CONTRIBUTION_LABEL)).toBeNull();
    expect(screen.queryByRole("button", { name: "Favorite" })).toBeNull();
  });

  it("shows another member's favorite in an output view without the viewer's contribution or a favorite to pick", async () => {
    cards = () => new Response(null, { status: 500 });
    renderCards({ value: "12", isOutputView: true });

    expect(
      await screen.findByText(actionCardsFailed({ canPick: false })),
    ).toBeTruthy();
    cards = () => Response.json({ cards: [cleanAir] });
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("We won")).toBeTruthy();
    expect(screen.queryByText(CONTRIBUTION_LABEL)).toBeNull();
    expect(screen.queryByRole("button", { name: "Favorite" })).toBeNull();
  });

  it("still offers every project by name when the details fail to load", async () => {
    cards = () => new Response(null, { status: 500 });
    const picked: unknown[] = [];
    renderCards({ onChange: (value) => picked.push(value) });

    expect(
      await screen.findByText(actionCardsFailed({ canPick: true })),
    ).toBeTruthy();
    expect(screen.getAllByText("Clean air").length).toBeGreaterThan(0);
    fireEvent.click(favorites()[0]);
    expect(picked).toEqual(["12"]);
  });
});
