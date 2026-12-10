import type { FormSchema } from "@alliance/common/forms/form-schema";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import LeaveGuard from "../../../../components/LeaveGuard";
import { findDisplayBlock } from "../../../../lib/displayBlockById";
import { selectElement } from "../../../../lib/testing/formCanvas";
import { videoRoutes } from "../../../../lib/testing/videoRoutes";
import { ShortcutsProvider } from "../../../../shell/shortcuts";
import { ToastProvider } from "../../../../ui/ToastProvider";
import { FormBuilder } from "../FormBuilder";
import { OutputBuilder } from "../outputs/OutputBuilder";

const renderIn = (element: ReactElement) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ToastProvider>
        <ShortcutsProvider>{element}</ShortcutsProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );

// `updateCurrent` is optional, so a builder that stops handing it out
// typechecks and puts the stale-form write back with nothing to say so.

describe("OutputBuilder hands a display block the addressed write", () => {
  const schema: FormSchema = {
    pages: [{ id: "page-1", title: "One", fields: [] }],
    outputViews: [
      {
        type: "default",
        id: "view-1",
        blocks: [
          { type: "display", kind: "header", id: "block-1", text: "Hi" },
        ],
      },
    ],
  };

  it("edits through it rather than through the form it rendered with", () => {
    const addressed: string[] = [];
    const spread: FormSchema[] = [];
    renderIn(
      <OutputBuilder
        schema={schema}
        onSchemaChange={(next) => spread.push(next)}
        onUpdateBlockById={(blockId) => (
          addressed.push(blockId),
          findDisplayBlock(schema, blockId)
        )}
        editorsKey={0}
        selectedViewId={null}
        onSelectView={() => {}}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /block-1/ }));
    fireEvent.change(screen.getByPlaceholderText("Enter header text"), {
      target: { value: "Results" },
    });

    expect(addressed).toEqual(["block-1"]);
    expect(spread).toEqual([]);
  });
});

describe("FormBuilder hands a display block the addressed write", () => {
  const schema: FormSchema = {
    pages: [
      {
        id: "page-1",
        title: "One",
        fields: [{ type: "display", kind: "video", id: "block-1", src: "" }],
      },
      { id: "page-2", title: "Two", fields: [] },
    ],
    outputViews: [],
  };

  let finish: (body: unknown) => void = () => {};
  let sent: string[] = [];
  serveApi(
    routes({
      "GET /tasks/listForms": () => Response.json([]),
      "GET /videos/:id/poster.jpg": () => new Response(),
      ...videoRoutes,
      "POST /videos/upload": async ({ request }) => {
        sent = (await request.formData())
          .getAll("files")
          .flatMap((part) => (part instanceof File ? [part.name] : []));
        return new Promise<Response>((resolve) => {
          finish = (body) => resolve(Response.json(body));
        });
      },
    }),
  );

  const openPage = (title: string) =>
    fireEvent.click(screen.getByRole("treeitem", { name: title }));

  it("lands a video upload the admin paged away from", async () => {
    const router = createMemoryRouter([
      {
        path: "/",
        element: (
          <LeaveGuard>
            <FormBuilder initialSchema={schema} setFormId={() => {}} />
          </LeaveGuard>
        ),
      },
    ]);
    renderIn(<RouterProvider router={router} />);
    selectElement("Video Block");

    await act(async () => {
      fireEvent.change(screen.getByLabelText("Video files"), {
        target: { files: [new File(["x"], "playlist.m3u8")] },
      });
    });
    expect(sent).toEqual(["playlist.m3u8"]);

    openPage("Two");
    fireEvent.change(screen.getByPlaceholderText("Page title"), {
      target: { value: "Renamed" },
    });

    await act(async () => {
      finish({ key: "videos/one", id: 7 });
    });
    expect(screen.getByText(/^Added the video for/)).toBeTruthy();

    expect(
      screen.getByPlaceholderText<HTMLInputElement>("Page title").value,
    ).toBe("Renamed");
    openPage("One");
    selectElement("Video Block: videos/one");
    expect(screen.getByText("Manage video file")).toBeTruthy();
  });
});
