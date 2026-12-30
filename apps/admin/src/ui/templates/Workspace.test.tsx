import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { createRef } from "react";
import { PaneHeader, useShowPane, Workspace, WorkspacePane } from "./Workspace";

afterEach(cleanup);

describe("Workspace", () => {
  it("hands each pane's scrolling element to its ref", () => {
    const navigatorRef = createRef<HTMLDivElement>();
    const canvasRef = createRef<HTMLDivElement>();
    const inspectorRef = createRef<HTMLDivElement>();
    render(
      <Workspace
        labels={{ navigator: "Outline", main: "Form", inspector: "Settings" }}
        navigator="Outline"
        inspector="Properties"
        navigatorRef={navigatorRef}
        canvasRef={canvasRef}
        inspectorRef={inspectorRef}
      >
        Canvas
      </Workspace>,
    );
    for (const [ref, text] of [
      [navigatorRef, "Outline"],
      [canvasRef, "Canvas"],
      [inspectorRef, "Properties"],
    ] as const) {
      expect(ref.current?.textContent).toBe(text);
      expect(ref.current?.className).toContain("overflow-y-auto");
      expect(ref.current?.className).toContain("overflow-x-hidden");
      expect(ref.current?.className).toContain("scrollbar-stable");
    }
  });

  it("fails to render a pane the switch has no label for", () => {
    expect(() =>
      render(
        <Workspace labels={{ main: "Graph" }} inspector="Filters">
          Canvas
        </Workspace>,
      ),
    ).toThrow("Workspace: no label for the inspector pane");
  });
});

const shownPane = () =>
  screen
    .getAllByRole("button", { pressed: true })
    .map((button) => button.textContent);

describe("Workspace in a narrow frame", () => {
  const Threads = ({ open }: { open?: string }) => (
    <Workspace
      labels={{ navigator: "Threads", main: "Texts", inspector: "People" }}
      startPane={open ? WorkspacePane.Main : WorkspacePane.Navigator}
      startKey={open}
      navigator="list"
      inspector="facts"
    >
      thread
    </Workspace>
  );

  it("switches panes, and returns to the start pane when the open record changes", () => {
    const { rerender } = render(<Threads />);
    expect(shownPane()).toEqual(["Threads"]);
    rerender(<Threads open="a" />);
    expect(shownPane()).toEqual(["Texts"]);
    fireEvent.click(screen.getByRole("button", { name: "Threads" }));
    expect(shownPane()).toEqual(["Threads"]);
    rerender(<Threads open="b" />);
    expect(shownPane()).toEqual(["Texts"]);
  });

  it("falls back to the main pane when the shown one goes away", () => {
    const labels = {
      main: "Form",
      navigator: "Outline",
      inspector: "Settings",
    };
    const { rerender } = render(
      <Workspace labels={labels} navigator="outline" inspector="settings">
        form
      </Workspace>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Outline" }));
    rerender(
      <Workspace labels={labels} inspector="settings">
        form
      </Workspace>,
    );
    expect(shownPane()).toEqual(["Form"]);
  });

  it("offers no switch for a single pane", () => {
    render(<Workspace labels={{ main: "Form" }}>form</Workspace>);
    expect(screen.queryByRole("group", { name: "Pane" })).toBeNull();
  });

  it("lets an action inside bring another pane to the front", () => {
    const Action = () => {
      const showPane = useShowPane();
      return (
        <button type="button" onClick={() => showPane(WorkspacePane.Inspector)}>
          Edit it
        </button>
      );
    };
    render(
      <Workspace
        labels={{ main: "Form", inspector: "Settings" }}
        inspector="settings"
      >
        <Action />
      </Workspace>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Edit it" }));
    expect(shownPane()).toEqual(["Settings"]);
  });
});

describe("PaneHeader", () => {
  it("keeps a long title to one line with the full text in its title", () => {
    const long = "A very long element label that would otherwise wrap";
    render(
      <PaneHeader
        title={long}
        leading={<button type="button">Back to Page 1</button>}
        action={<button type="button">Delete</button>}
      />,
    );
    const heading = screen.getByRole("heading", { level: 2, name: long });
    expect(heading.className).toContain("truncate");
    expect(heading.getAttribute("title")).toBe(long);
    expect(
      screen
        .getByRole("button", { name: "Back to Page 1" })
        .compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
