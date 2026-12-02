import { makeAction } from "@alliance/shared/lib/testFixtures";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { fireEvent, render, screen } from "@testing-library/react";
import AppMarkdownWrapper from "./AppMarkdownWrapper";
import FormMarkdownWrapper from "./FormMarkdownWrapper";
import { SiteAppProvider } from "./SiteAppProvider";

serveApi(
  routes({
    "GET /actions/slug/:id": () =>
      Response.json(makeAction({ id: 7, name: "Call your representative" })),
  }),
);

const markdown = "See [the call](/actions/7).";

it.each([
  [
    "AppMarkdownWrapper",
    () => <AppMarkdownWrapper markdownContent={markdown} />,
  ],
  [
    "FormMarkdownWrapper",
    () => <FormMarkdownWrapper markdownContent={markdown} />,
  ],
])(
  "%s keeps an open action preview open when it re-renders",
  async (_name, element) => {
    const { wrapper } = queryWrapper();
    const { rerender } = render(element(), {
      wrapper: ({ children }) =>
        wrapper({ children: <SiteAppProvider>{children}</SiteAppProvider> }),
    });

    fireEvent.mouseEnter(screen.getByRole("link", { name: /the call/ }));
    await screen.findByText("Call your representative");

    rerender(element());

    expect(screen.getByText("Call your representative")).toBeTruthy();
  },
);
