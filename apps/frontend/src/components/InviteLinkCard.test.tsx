import type {
  InviteLinkCommunityDto,
  InviteLinkDto,
} from "@alliance/shared/client";
import { inviteLinkCopy } from "@alliance/shared/lib/copy";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { useInviteLink } from "@alliance/shared/lib/useInviteLink";
import { ToastProvider } from "@alliance/sharedweb/ui/ToastProvider";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import InviteLinkCard from "./InviteLinkCard";

const group = (id: number, name: string): InviteLinkCommunityDto => ({
  id,
  name,
  photo: null,
  memberCount: 3,
});
const ada = group(7, "Ada's group");
const bo = group(9, "Bo's group");

let served: InviteLinkDto | null = { destination: ada, options: [ada] };
let loads = 0;
let puts: unknown[] = [];
afterEach(() => {
  served = { destination: ada, options: [ada] };
  loads = 0;
  puts = [];
});

serveApi(
  routes({
    "GET /user/invite-link": () => {
      loads++;
      return served
        ? Response.json(served)
        : Response.json({ message: "boom" }, { status: 500 });
    },
    "PUT /user/invite-link": async ({ request }) => {
      const body: { communityId: number } = await request.json();
      puts.push(body);
      const picked = [ada, bo].find(({ id }) => id === body.communityId);
      served = { destination: picked ?? null, options: [ada, bo] };
      return Response.json(served);
    },
  }),
);

const Harness = () => (
  <InviteLinkCard
    link="https://example.test/?ref=abc"
    inviteLink={useInviteLink()}
    acceptedCount="2"
    acceptedLabel="Accepted invites"
  />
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

describe("InviteLinkCard", () => {
  it("names the one group without a picker", async () => {
    renderCard();
    expect(await screen.findByText("Ada's group")).toBeTruthy();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("lets the member pick among several groups", async () => {
    served = { destination: ada, options: [ada, bo] };
    renderCard();
    const picker = await screen.findByRole("combobox", {
      name: inviteLinkCopy.pickerLabel,
    });
    fireEvent.change(picker, { target: { value: String(bo.id) } });
    await waitFor(() => expect(puts).toEqual([{ communityId: bo.id }]));
    await waitFor(() => expect(picker).toHaveProperty("value", String(bo.id)));
  });

  it("says staff choose the group when the link fills none", async () => {
    served = { destination: null, options: [] };
    renderCard();
    expect(
      await screen.findByText(inviteLinkCopy.staffAssignedShort),
    ).toBeTruthy();
  });

  it("offers a retry when the group can't load", async () => {
    served = null;
    renderCard();
    expect(
      await screen.findByText(inviteLinkCopy.destinationFailed),
    ).toBeTruthy();
    served = { destination: ada, options: [ada] };
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Ada's group")).toBeTruthy();
    expect(loads).toBe(2);
  });
});
