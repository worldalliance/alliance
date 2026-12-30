import type {
  InviteLinkCommunityDto,
  InviteLinkDto,
} from "@alliance/shared/client";
import { inviteLinkCopy } from "@alliance/shared/lib/copy";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { useInviteLink } from "@alliance/shared/lib/useInviteLink";
import { ToastProvider } from "@alliance/sharedweb/ui/ToastProvider";
import { fireEvent, render, screen } from "@testing-library/react";
import { narrowViewport } from "../testing/narrowViewport";
import InviteLinkCard from "./InviteLinkCard";

const group = (id: number, name: string): InviteLinkCommunityDto => ({
  id,
  name,
  photo: null,
  memberCount: 3,
});
const ada = group(7, "Ada's group");
const bo = group(9, "Bo's group");

const serving = (
  options: InviteLinkCommunityDto[],
  destination: InviteLinkCommunityDto | null = options[0] ?? null,
): InviteLinkDto => ({ destination, options, linkSignupCount: 0 });

let served: InviteLinkDto | null;
let codesFail: boolean;
beforeEach(() => {
  served = serving([ada, bo]);
  codesFail = false;
});
afterEach(() => jest.restoreAllMocks());

serveApi(
  routes({
    "GET /user/invite-link": () =>
      served
        ? Response.json(served)
        : Response.json({ message: "boom" }, { status: 500 }),
    "POST /user/invite-link/group": async ({ request }) => {
      if (codesFail) return Response.json({ message: "boom" }, { status: 500 });
      const body: { communityId: number | null } = await request.json();
      return Response.json({ code: `code-${body.communityId ?? "nogroup"}` });
    },
  }),
);

const Harness = () => (
  <InviteLinkCard inviteLink={useInviteLink("personal")} acceptedCount="2" />
);

const renderCard = () => {
  const { wrapper: QueryProvider } = queryWrapper();
  return render(
    <QueryProvider>
      <ToastProvider>
        <Harness />
      </ToastProvider>
    </QueryProvider>,
  );
};

const picker = () =>
  screen.findByRole("combobox", { name: inviteLinkCopy.pickerLabel });
const pick = async (value: string) =>
  fireEvent.change(await picker(), { target: { value } });
const linkWithCode = (code: string) =>
  screen.findByText(new RegExp(`/\\?ref=${code}$`));

it("copies the picked group's link on desktop", async () => {
  const writeText = jest
    .spyOn(navigator.clipboard, "writeText")
    .mockResolvedValue();
  renderCard();
  await pick("9");
  await screen.findByText(inviteLinkCopy.groupCaption(bo.name));
  fireEvent.click(await screen.findByRole("button", { name: "Copy link" }));
  await screen.findByRole("button", { name: "Link copied" });
  expect(writeText.mock.calls[0][0]).toMatch(/\?ref=code-9$/);
});

describe("InviteLinkCard on a phone, which spells the link out", () => {
  beforeEach(() => {
    narrowViewport();
  });

  it("shows a different link for each group, and the same one on returning", async () => {
    renderCard();
    await linkWithCode("code-7");
    await pick("9");
    await linkWithCode("code-9");
    expect(screen.getByText(inviteLinkCopy.groupCaption(bo.name))).toBeTruthy();
    expect(screen.queryByText(/ref=code-7$/)).toBeNull();
    await pick("7");
    await linkWithCode("code-7");
  });

  it("offers no group, even to a member with a single group", async () => {
    served = serving([ada]);
    renderCard();
    await pick("none");
    await linkWithCode("code-nogroup");
    expect(screen.getByText(inviteLinkCopy.noGroupCaption)).toBeTruthy();
    expect(await picker()).toHaveProperty("value", "none");
  });

  it("starts on the group the member's personal link fills", async () => {
    served = serving([ada, bo], bo);
    renderCard();
    await linkWithCode("code-9");
  });

  it("falls back to the personal link, placed by staff, when the member can fill no group", async () => {
    served = serving([]);
    renderCard();
    await linkWithCode("personal");
    expect(screen.getByText(inviteLinkCopy.noGroup)).toBeTruthy();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("offers a retry when the groups can't load", async () => {
    served = null;
    renderCard();
    await screen.findByText(inviteLinkCopy.destinationFailed);
    served = serving([ada]);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await linkWithCode("code-7");
  });

  it("offers a retry instead of another group's link when a link can't load", async () => {
    renderCard();
    await linkWithCode("code-7");
    codesFail = true;
    await pick("9");
    await screen.findByText(inviteLinkCopy.linkFailed);
    expect(screen.queryByText(/ref=/)).toBeNull();
    codesFail = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await linkWithCode("code-9");
  });
});
