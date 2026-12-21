import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { render } from "@testing-library/react";
import { afterEach, expect, it } from "bun:test";
import { MemoryRouter } from "react-router";
import { AuthContext } from "../lib/AuthContext";
import { testAuthUser } from "../stories/testData";
import { authValue } from "../testing/authValue";
import NavbarTopBar from "./NavbarTopBar";

serveApi(
  routes({
    "GET /notifs": () => Response.json([]),
    "GET /notifs/unread-count": () => Response.json({ unreadCount: 0 }),
  }),
);

const RealResizeObserver = globalThis.ResizeObserver;
afterEach(() => {
  globalThis.ResizeObserver = RealResizeObserver;
});

it("measures its height without observing the header, whose width follows the nav's animation", () => {
  const observed: Element[] = [];
  globalThis.ResizeObserver = class extends RealResizeObserver {
    override observe(target: Element, options?: ResizeObserverOptions) {
      observed.push(target);
      super.observe(target, options);
    }
  };
  const { wrapper: Queries } = queryWrapper();
  const { container } = render(
    <Queries>
      <MemoryRouter>
        <AuthContext.Provider value={authValue({ user: testAuthUser })}>
          <NavbarTopBar />
        </AuthContext.Provider>
      </MemoryRouter>
    </Queries>,
  );

  const header = container.querySelector("header");
  expect(observed).toHaveLength(1);
  expect(observed[0]).not.toBe(header);
  expect(header?.contains(observed[0])).toBe(true);
  expect(observed[0].classList).toContain("w-0");
  expect(observed[0].classList).toContain("absolute");
  expect(observed[0].classList).toContain("inset-y-0");
});
