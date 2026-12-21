import { RadioDisplay } from "@alliance/common/forms/action-cards";
import type { FormSchema } from "@alliance/common/forms/form-schema";
import { DEFAULT_SHARE_CARD_BACKGROUNDS } from "@alliance/common/forms/share-card";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { ShareCardSettings } from "./ShareCardSettings";

const base: FormSchema = {
  pages: [
    {
      id: "p1",
      fields: [
        {
          id: "favorite",
          type: "input",
          kind: "radio",
          label: "Your favorite",
          display: RadioDisplay.ActionCards,
          favoriteButton: true,
          options: [{ label: "Clean air", value: "12" }],
        },
        {
          id: "mood",
          type: "input",
          kind: "radio",
          label: "Mood",
          options: [{ label: "Good", value: "good" }],
        },
      ],
    },
  ],
  outputViews: [],
};

let latest: FormSchema = base;

function Harness() {
  const [schema, setSchema] = useState(base);
  latest = schema;
  return (
    <ShareCardSettings
      schema={schema}
      onChange={(shareCard) => setSchema({ ...schema, shareCard })}
    />
  );
}

it("turns the card on, offers only update-cards questions, and turns it off", () => {
  render(<Harness />);

  fireEvent.click(screen.getByRole("checkbox", { name: "Offer a share card" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Headline" }), {
    target: { value: "I completed #{done} tasks" },
  });
  const project = screen.getByRole("combobox", { name: "Project" });
  expect(
    [...project.querySelectorAll("option")].map((option) => option.textContent),
  ).toEqual(["No project", "Your favorite"]);
  fireEvent.change(project, { target: { value: "favorite" } });

  expect(latest.shareCard).toEqual({
    headline: "I completed #{done} tasks",
    projectFieldId: "favorite",
    callToAction: "Join me",
    backgrounds: DEFAULT_SHARE_CARD_BACKGROUNDS,
  });

  fireEvent.click(screen.getByRole("checkbox", { name: "Offer a share card" }));
  expect(latest.shareCard).toBeUndefined();
});
