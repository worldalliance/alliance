import type { FormSchema } from "@alliance/common/forms/form-schema";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createEvent,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { dragOverAt } from "../../../../lib/testing/dragOverAt";
import { SiteOriginLinkProvider } from "../../../../ui/SiteAppProvider";
import { ToastProvider } from "../../../../ui/ToastProvider";
import { OutputBuilder } from "./OutputBuilder";

const renderBuilder = (
  schema: FormSchema,
  {
    onSchemaChange = () => {},
    selectedViewId = null,
  }: {
    onSchemaChange?: (schema: FormSchema) => void;
    selectedViewId?: string | null;
  } = {},
) =>
  render(
    <SiteOriginLinkProvider origin="https://worldalliance.org">
      <QueryClientProvider client={new QueryClient()}>
        <ToastProvider>
          <OutputBuilder
            schema={schema}
            onSchemaChange={onSchemaChange}
            onUpdateBlockById={() => null}
            editorsKey={0}
            selectedViewId={selectedViewId}
            onSelectView={() => {}}
          />
        </ToastProvider>
      </QueryClientProvider>
    </SiteOriginLinkProvider>,
  );

describe("OutputBuilder", () => {
  it("edits the completion subtitle, dropping it once cleared", () => {
    const onSchemaChange = jest.fn();
    const schema: FormSchema = {
      pages: [{ id: "page-1", fields: [] }],
      outputViews: [],
      completionSubtitle: "Welcome!",
    };
    renderBuilder(schema, { onSchemaChange });
    const input = screen.getByLabelText<HTMLInputElement>("Caption");
    expect(input.value).toBe("Welcome!");

    fireEvent.change(input, { target: { value: "Welcome to the Alliance!" } });
    fireEvent.change(input, { target: { value: "" } });

    expect(onSchemaChange.mock.calls.map(([next]) => next)).toEqual([
      { ...schema, completionSubtitle: "Welcome to the Alliance!" },
      { ...schema, completionSubtitle: undefined },
    ]);
  });

  it("refuses to render a display block kind output views don't allow", () => {
    const schema: FormSchema = {
      pages: [{ id: "page-1", title: "One", fields: [] }],
      outputViews: [
        {
          type: "default",
          id: "view-1",
          blocks: [{ type: "display", kind: "video", id: "block-1", src: "" }],
        },
      ],
    };

    expect(() => renderBuilder(schema)).toThrow(
      "output views can't show video blocks",
    );
  });

  it("previews a list field as a row of sample cells", () => {
    const schema: FormSchema = {
      pages: [
        {
          id: "page-1",
          fields: [
            {
              id: "people",
              type: "input",
              kind: "list",
              label: "People",
              output: { output: true },
              fields: [
                { id: "email", type: "input", kind: "email", label: "Email" },
              ],
            },
          ],
        },
      ],
      outputViews: [
        {
          type: "default",
          id: "view-1",
          blocks: [{ id: "block-1", fieldId: "people" }],
        },
      ],
    };

    renderBuilder(schema);

    expect(screen.getByDisplayValue("user@example.com")).toBeTruthy();
  });

  it("brings forward the pane a navigator tap changes, in a narrow frame", () => {
    renderBuilder({
      pages: [{ id: "page-1", title: "One", fields: [] }],
      outputViews: [
        {
          type: "default",
          id: "view-1",
          title: "Summary",
          blocks: [
            { type: "display", kind: "header", id: "heading", text: "Hi" },
          ],
        },
      ],
    });
    const shown = () =>
      within(screen.getByRole("group", { name: "Pane" }))
        .getAllByRole("button", { pressed: true })
        .map((button) => button.textContent);
    const navigator = within(
      screen.getByRole("navigation", { name: "Output views" }),
    );

    fireEvent.click(navigator.getByTitle(/Hi/));
    expect(shown()).toEqual(["Settings"]);
    fireEvent.click(navigator.getByRole("button", { name: "Summary" }));
    expect(shown()).toEqual(["Preview"]);
  });

  describe("drag to reorder", () => {
    const schema: FormSchema = {
      pages: [{ id: "page-1", title: "One", fields: [] }],
      outputViews: [
        {
          type: "default",
          id: "view-1",
          blocks: ["A", "B", "C"].map((text) => ({
            type: "display" as const,
            kind: "header" as const,
            id: text,
            text,
          })),
        },
      ],
    };

    const dragFirstOnto = (
      target: (handles: HTMLElement[]) => Element,
      clientY: number,
    ) => {
      const emitted: FormSchema[] = [];
      renderBuilder(schema, { onSchemaChange: (next) => emitted.push(next) });
      const handles = screen.getAllByTitle("Drag to reorder");
      fireEvent.dragStart(handles[0], { dataTransfer: {} });
      const zone = target(handles);
      dragOverAt(zone, clientY);
      const drop = createEvent.drop(zone, { dataTransfer: {} });
      Object.defineProperty(drop, "clientY", { value: clientY });
      fireEvent(zone, drop);
      return emitted.at(-1)?.outputViews?.[0].blocks.map((block) => block.id);
    };

    it("moves a block before the one it's dropped on the top half of", () => {
      expect(dragFirstOnto((handles) => handles[2], -1)).toEqual([
        "B",
        "A",
        "C",
      ]);
    });

    it("moves a block after the one it's dropped on the bottom half of", () => {
      expect(dragFirstOnto((handles) => handles[2], 1)).toEqual([
        "B",
        "C",
        "A",
      ]);
    });

    it("moves a block to the end wherever it's dropped below the last one", () => {
      expect(dragFirstOnto((handles) => handles[2].closest("ul")!, 1)).toEqual([
        "B",
        "C",
        "A",
      ]);
    });
  });

  describe("adding a block", () => {
    const schema: FormSchema = {
      pages: [
        {
          id: "page-1",
          fields: [
            {
              id: "name",
              type: "input",
              kind: "text",
              label: "Name",
              output: { output: true },
            },
          ],
        },
      ],
      outputViews: ["view-1", "view-2"].map((id) => ({
        type: "default" as const,
        id,
        blocks: [{ id: `${id}-block`, fieldId: "name" }],
      })),
    };

    const addFromMenu = async (item: string) => {
      fireEvent.click(
        screen.getAllByRole("button", { name: /^Add block to/ })[1],
      );
      fireEvent.click(await screen.findByRole("menuitem", { name: item }));
    };

    const addedBlock = async (add: () => Promise<void>) => {
      const emitted: FormSchema[] = [];
      renderBuilder(schema, {
        onSchemaChange: (next) => emitted.push(next),
        selectedViewId: "view-2",
      });
      await add();
      const [first, selected] = emitted.at(-1)?.outputViews ?? [];
      expect(first).toEqual(schema.outputViews?.[0]);
      expect(selected.blocks[0]).toEqual({
        id: "view-2-block",
        fieldId: "name",
      });
      expect(selected.blocks).toHaveLength(2);
      return selected.blocks[1];
    };

    it("appends a display block to the selected view", async () => {
      const block = await addedBlock(() => addFromMenu("Header"));
      expect(block).toMatchObject({ type: "display", kind: "header" });
    });

    it("appends an output field block for the first output field", async () => {
      const block = await addedBlock(() => addFromMenu("Output field block"));
      expect(block).toMatchObject({ fieldId: "name", format: "field" });
    });
  });
});
