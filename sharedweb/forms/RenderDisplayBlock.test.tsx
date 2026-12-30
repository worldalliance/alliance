import { APP_STORE_URL, GOOGLE_PLAY_URL } from "@alliance/common/app-stores";
import {
  CopyTextFormat,
  type AccordionBlock,
  type BigLinkBlock,
  type CopyTextBlock,
} from "@alliance/common/forms/display-blocks";
import { linkHints } from "@alliance/shared/lib/copy";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { SiteAppProvider, SiteOriginLinkProvider } from "../ui/SiteAppProvider";
import { StickyAccordionTitles } from "./accordionStyles";
import RenderDisplayBlock from "./RenderDisplayBlock";

const accordion = (singleOpen?: boolean): AccordionBlock => ({
  type: "display",
  kind: "accordion",
  id: "block-1",
  singleOpen,
  sections: [
    {
      id: "section-1",
      title: "First",
      blocks: [{ type: "display", kind: "label", id: "a", text: "Inside one" }],
    },
    {
      id: "section-2",
      title: "Second",
      blocks: [{ type: "display", kind: "label", id: "b", text: "Inside two" }],
    },
  ],
});

describe("the download app display block", () => {
  it("links to each store in a new tab, saying so", () => {
    render(
      <RenderDisplayBlock block={{ type: "display", kind: "downloadApp" }} />,
    );
    for (const [badge, href] of [
      ["Download on the App Store", APP_STORE_URL],
      ["Get it on Google Play", GOOGLE_PLAY_URL],
    ]) {
      const link = screen.getByRole("link", {
        name: `${badge} ${linkHints.opensInNewTab}`,
      });
      expect(link.getAttribute("href")).toBe(href);
      expect(link.getAttribute("target")).toBe("_blank");
    }
  });

  it("offers a QR code for each store, captioned with a link to it", () => {
    render(
      <RenderDisplayBlock block={{ type: "display", kind: "downloadApp" }} />,
    );
    for (const [store, href] of [
      ["App Store", APP_STORE_URL],
      ["Google Play", GOOGLE_PLAY_URL],
    ]) {
      expect(
        screen.getByRole("img", { name: `QR code for ${store}` }),
      ).toBeTruthy();
      expect(
        screen
          .getByRole("link", { name: `${store} ${linkHints.opensInNewTab}` })
          .getAttribute("href"),
      ).toBe(href);
    }
  });
});

describe("the header display block", () => {
  it("renders its level's heading, sized for it", () => {
    render(
      <RenderDisplayBlock
        block={{ type: "display", kind: "header", text: "Small", level: 3 }}
      />,
    );
    const heading = screen.getByRole("heading", { level: 3, name: "Small" });
    expect(heading.className).toContain("text-xl");
  });

  it("defaults to a second-level heading", () => {
    render(
      <RenderDisplayBlock
        block={{ type: "display", kind: "header", text: "Default" }}
      />,
    );
    const heading = screen.getByRole("heading", { level: 2, name: "Default" });
    expect(heading.className).toContain("text-2xl");
  });
});

describe("the text display block", () => {
  it("tells screen readers a link opens in a new tab, with no icon", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <SiteAppProvider>
            <RenderDisplayBlock
              block={{
                type: "display",
                kind: "text",
                text: "See [the guide](https://example.com/guide).",
              }}
            />
          </SiteAppProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const link = screen.getByRole("link", { name: /the guide/ });
    expect(link.getAttribute("target")).toBe("_blank");
    expect(
      within(link).getByRole("img", { name: linkHints.opensInNewTab }),
    ).toBeTruthy();
    expect(link.querySelector("svg")).toBeNull();
  });

  it("leaves an in-page anchor and a mailto: link in this tab, unmarked", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <SiteAppProvider>
            <RenderDisplayBlock
              block={{
                type: "display",
                kind: "text",
                text: "Jump [down](#later) or write [us](mailto:hi@example.com).",
              }}
            />
          </SiteAppProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    for (const name of [/down/, /us/]) {
      const link = screen.getByRole("link", { name });
      expect(link.getAttribute("target")).toBeNull();
      expect(
        within(link).queryByRole("img", { name: linkHints.opensInNewTab }),
      ).toBeNull();
    }
  });
});

describe("the video display block", () => {
  it("loads the player", async () => {
    render(
      <RenderDisplayBlock
        block={{
          type: "display",
          kind: "video",
          src: "https://cdn.test/v/abc",
          caption: "Welcome video",
        }}
      />,
    );
    expect(await screen.findByText("Welcome video")).toBeTruthy();
  });
});

describe("the accordion display block", () => {
  it("reveals a section's blocks when its trigger is pressed", () => {
    render(<RenderDisplayBlock block={accordion()} />);

    expect(screen.queryByText("Inside one")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "First" }));
    expect(screen.getByText("Inside one")).toBeTruthy();
  });

  it("keeps sections open independently by default", () => {
    render(<RenderDisplayBlock block={accordion()} />);

    fireEvent.click(screen.getByRole("button", { name: "First" }));
    fireEvent.click(screen.getByRole("button", { name: "Second" }));

    expect(screen.getByText("Inside one")).toBeTruthy();
    expect(screen.getByText("Inside two")).toBeTruthy();
  });

  it("closes the open section when singleOpen is set", () => {
    render(<RenderDisplayBlock block={accordion(true)} />);

    fireEvent.click(screen.getByRole("button", { name: "First" }));
    fireEvent.click(screen.getByRole("button", { name: "Second" }));

    expect(screen.queryByText("Inside one")).toBeNull();
    expect(screen.getByText("Inside two")).toBeTruthy();
  });

  it("pins section titles only inside a container that asks for it", () => {
    const titleClass = () =>
      screen.getByRole("button", { name: "First" }).closest("h3")?.className;

    const { unmount } = render(<RenderDisplayBlock block={accordion()} />);
    expect(titleClass()).not.toContain("sticky");
    unmount();

    render(
      <StickyAccordionTitles.Provider value>
        <RenderDisplayBlock block={accordion()} />
      </StickyAccordionTitles.Provider>,
    );
    expect(titleClass()).toContain("sticky");
  });
});

const biglink: BigLinkBlock = {
  type: "display",
  kind: "biglink",
  id: "block-1",
  text: "Read the post",
  url: "https://worldalliance.org/forum/post/22",
};

const hrefOf = (node: React.ReactNode): string | null => {
  render(<MemoryRouter>{node}</MemoryRouter>);
  return screen.getByRole("link").getAttribute("href");
};

describe("the biglink display block", () => {
  it("drops our own domain in the app that serves it", () => {
    expect(
      hrefOf(
        <SiteAppProvider>
          <RenderDisplayBlock block={biglink} />
        </SiteAppProvider>,
      ),
    ).toBe("/forum/post/22");
  });

  it("labels the link with its text and hides the URL", () => {
    render(
      <MemoryRouter>
        <SiteAppProvider>
          <RenderDisplayBlock block={biglink} />
        </SiteAppProvider>
      </MemoryRouter>,
    );
    expect(screen.getByRole("link").textContent).toBe(biglink.text);
  });

  it("says the link opens in a new tab", () => {
    render(
      <MemoryRouter>
        <SiteAppProvider>
          <RenderDisplayBlock block={biglink} />
        </SiteAppProvider>
      </MemoryRouter>,
    );
    expect(
      within(screen.getByRole("link")).getByRole("img", {
        name: linkHints.opensInNewTab,
      }),
    ).toBeTruthy();
  });

  it("aims the link at the given origin in an app that serves another domain", () => {
    expect(
      hrefOf(
        <SiteOriginLinkProvider origin="https://staging.thealliance.org">
          <RenderDisplayBlock block={biglink} />
        </SiteOriginLinkProvider>,
      ),
    ).toBe("https://staging.thealliance.org/forum/post/22");
  });

  it("refuses to render in an app that has claimed neither", () => {
    expect(() => hrefOf(<RenderDisplayBlock block={biglink} />)).toThrow();
  });
});

describe("the copytext display block", () => {
  const copytext: CopyTextBlock = {
    type: "display",
    kind: "copytext",
    id: "block-1",
    text: "Dear council",
  };

  afterEach(() => jest.restoreAllMocks());

  it.each([
    ["Copied!", () => Promise.resolve()],
    ["Copy failed", () => Promise.reject(new DOMException("denied"))],
  ])("says %s", async (label, writeText) => {
    jest.spyOn(navigator.clipboard, "writeText").mockImplementation(writeText);
    render(<RenderDisplayBlock block={copytext} />);

    fireEvent.click(screen.getByText("Dear council"));

    expect(await screen.findByText(label)).toBeTruthy();
  });

  it("follows a link in a rich block without copying", () => {
    const write = jest.fn(() => Promise.resolve());
    jest.spyOn(navigator.clipboard, "write").mockImplementation(write);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <SiteAppProvider>
          <RenderDisplayBlock
            block={{
              ...copytext,
              text: "See [the plan](https://example.org)",
              format: CopyTextFormat.Markdown,
            }}
          />
        </SiteAppProvider>
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByText("the plan"));

    expect(write).not.toHaveBeenCalled();
  });

  it("doesn't copy on a click in a link's hover card", async () => {
    const write = jest.fn(() => Promise.resolve());
    jest.spyOn(navigator.clipboard, "write").mockImplementation(write);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <SiteAppProvider>
          <RenderDisplayBlock
            block={{
              ...copytext,
              text: "See [the plan](https://example.org/plan)",
              format: CopyTextFormat.Markdown,
            }}
          />
        </SiteAppProvider>
      </QueryClientProvider>,
    );

    fireEvent.pointerEnter(screen.getByText("the plan"));
    fireEvent.mouseEnter(screen.getByText("the plan"));
    const card = await screen.findByText("example.org");
    fireEvent.click(card);

    expect(write).not.toHaveBeenCalled();
  });

  it("renders and copies markdown when rich", async () => {
    const write = jest.fn(() => Promise.resolve());
    jest.spyOn(navigator.clipboard, "write").mockImplementation(write);
    render(
      <SiteAppProvider>
        <RenderDisplayBlock
          block={{
            ...copytext,
            text: "Dear **council**",
            format: CopyTextFormat.Markdown,
          }}
        />
      </SiteAppProvider>,
    );

    fireEvent.click(screen.getByText("council"));

    expect(screen.getByText("council").tagName).toBe("STRONG");
    expect(await screen.findByText("Copied!")).toBeTruthy();
    expect(write).toHaveBeenCalledTimes(1);
  });
});
