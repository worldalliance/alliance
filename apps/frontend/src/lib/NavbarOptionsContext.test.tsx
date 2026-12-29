import { renderHook } from "@testing-library/react";
import { useContext } from "react";
import {
  NavbarOptionsContext,
  NavbarOptionsProvider,
  useImmersiveChrome,
  useImmersiveNavbar,
} from "./NavbarOptionsContext";

const renderImmersive = (immersive: boolean) =>
  renderHook(
    ({ immersive }) => {
      useImmersiveNavbar({
        immersive,
        panelUp: immersive,
      });
      return useContext(NavbarOptionsContext)?.options;
    },
    { wrapper: NavbarOptionsProvider, initialProps: { immersive } },
  );

const rootPanel = () => "flowPanel" in document.documentElement.dataset;

describe("useImmersiveNavbar", () => {
  it("collapses the nav and locks the root's scroll while asked", () => {
    const hook = renderImmersive(true);
    expect(hook.result.current?.immersive).toBe(true);
    expect(rootPanel()).toBe(true);

    hook.rerender({ immersive: false });
    expect(hook.result.current?.immersive).toBe(false);
    expect(rootPanel()).toBe(false);
  });

  it("restores the nav and the root's scroll on unmount", () => {
    const hook = renderImmersive(true);
    hook.unmount();
    expect(rootPanel()).toBe(false);
  });

  it("leaves the nav alone when not asked", () => {
    const hook = renderImmersive(false);
    expect(hook.result.current?.immersive).toBeUndefined();
    expect(rootPanel()).toBe(false);
  });
});

describe("useImmersiveChrome", () => {
  it.each([true, false])(
    "reports whether the nav is immersive (%s)",
    (immersive) => {
      const hook = renderHook(() => useImmersiveChrome(), {
        wrapper: ({ children }) => (
          <NavbarOptionsContext.Provider
            value={{ options: { immersive }, setOptions: () => {} }}
          >
            {children}
          </NavbarOptionsContext.Provider>
        ),
      });
      expect(hook.result.current).toEqual({ immersive });
    },
  );
});
