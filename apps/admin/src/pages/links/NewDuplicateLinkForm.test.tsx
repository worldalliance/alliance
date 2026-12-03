import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { useActionsAdmin } from "@alliance/shared/lib/useActionsAdmin";
import { fireEvent, render, screen } from "@testing-library/react";
import { adminActionListItem } from "../../lib/testing/adminActionListItem";
import { useExternalShareTargetsAdmin } from "../../lib/useExternalShareTargetsAdmin";
import { NewDuplicateLinkForm } from "./NewDuplicateLinkForm";

serveApi(
  routes({
    "GET /actions/all": () =>
      Response.json([
        adminActionListItem(1, "Public task", { visibilityMode: "public" }),
        adminActionListItem(2, "Members task"),
        adminActionListItem(3, "Group task", {
          visibilityMode: "participating_groups",
        }),
        adminActionListItem(4, "Open by link", { publicOnly: true }),
      ]),
    "GET /external-share-targets": () => Response.json([]),
  }),
);

function Form() {
  return (
    <NewDuplicateLinkForm
      ownerName="Test Member"
      tasks={useActionsAdmin()}
      shareTargets={useExternalShareTargetsAdmin()}
      busy={false}
      refusal={null}
      onCreate={async () => true}
    />
  );
}

it("offers only tasks that can have share links", async () => {
  render(<Form />, { wrapper: queryWrapper().wrapper });
  fireEvent.keyDown(screen.getByRole("combobox", { name: "Task" }), {
    key: "ArrowDown",
  });
  await screen.findByRole("option", { name: "Public task" });
  expect(
    screen
      .getAllByRole("option", { name: /task|link/i })
      .flatMap((option) =>
        option.tagName === "OPTION" ? [] : [option.textContent],
      ),
  ).toEqual(["Public task", "Open by link"]);
});
