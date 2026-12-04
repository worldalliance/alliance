import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { fireEvent, screen } from "@testing-library/react";
import { searchElements } from "../../../../lib/testing/formCanvas";
import { renderFormBuilder } from "../../../../lib/testing/renderFormBuilder";

serveApi(routes({}, () => Response.json([])));

describe("the add picker", () => {
  it("finds an element by its kind as well as its name", async () => {
    renderFormBuilder({
      pages: [{ id: "p1", fields: [] }],
      outputViews: [],
      aggregateViews: [],
    });
    fireEvent.click(screen.getByRole("button", { name: "Add element" }));
    fireEvent.change(searchElements(), { target: { value: "timepicker" } });
    expect(
      await screen.findByRole("option", { name: "Time picker" }),
    ).toBeTruthy();
  });

  it("finds the profile photo field by searching \"image\", its kind", async () => {
    renderFormBuilder({
      pages: [{ id: "p1", fields: [] }],
      outputViews: [],
      aggregateViews: [],
    });
    fireEvent.click(screen.getByRole("button", { name: "Add element" }));
    fireEvent.change(searchElements(), { target: { value: "image" } });
    expect(
      await screen.findByRole("option", { name: "Profile photo upload" }),
    ).toBeTruthy();
  });
});
