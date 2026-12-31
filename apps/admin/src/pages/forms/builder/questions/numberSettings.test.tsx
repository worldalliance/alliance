import type { AnyField, NumberField } from "@alliance/common/forms/form-schema";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { MemoryRouter } from "react-router";
import { EditorSidebar } from "../../../../lib/testing/EditorSidebar";
import { SiteAppProvider } from "../../../../ui/SiteAppProvider";
import { SelectChildProvider } from "../inspector/ChildRows";
import { createField } from "./createField";
import { CustomValidatorDraftsContext } from "./customValidatorDrafts";
import { renderFieldEditor } from "./fieldEditors";

serveApi(routes({}));

function Editor({ start }: { start: AnyField }) {
  const [field, setField] = useState(start);
  return renderFieldEditor({
    field,
    onUpdate: (updates) =>
      setField((current) => Object.assign({}, current, updates)),
  });
}

const decimals: NumberField = {
  id: "f",
  type: "input",
  kind: "number",
  label: "Hours",
  allowDecimals: true,
};

const SETTINGS: { name: string; field: AnyField }[] = [
  { name: "Rows", field: createField("textarea", "f") },
  { name: "Decimal places", field: decimals },
  { name: "Default number of cards", field: createField("list", "f") },
  { name: "Min cards", field: createField("list", "f") },
];

describe("number settings", () => {
  it.each(SETTINGS)("$name can be emptied and retyped", ({ name, field }) => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <SiteAppProvider>
            <CustomValidatorDraftsContext.Provider
              value={{
                drafts: {},
                setDraft() {},
                removeDraft() {},
                createDraftId: () => -1,
              }}
            >
              <EditorSidebar>
                <SelectChildProvider value={() => {}}>
                  <Editor start={field} />
                </SelectChildProvider>
              </EditorSidebar>
            </CustomValidatorDraftsContext.Provider>
          </SiteAppProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const box = screen.getByRole<HTMLInputElement>("spinbutton", { name });
    fireEvent.change(box, { target: { value: "" } });
    expect(box.value).toBe("");
    fireEvent.change(box, { target: { value: "5" } });
    fireEvent.blur(box);
    expect(box.value).toBe("5");
  });
});
