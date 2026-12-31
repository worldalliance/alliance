import { renderHook, waitFor } from "@testing-library/react";
import { makeOnetimeInvite } from "./testFixtures";
import { queryWrapper } from "./testing/queryWrapper";
import { routes, serveApi } from "./testing/serveApi";
import { useOnetimeInvitesOverview } from "./useOnetimeInvitesOverview";

serveApi(
  routes({
    "GET /user/onetimeInvites/overview": () =>
      Response.json([
        makeOnetimeInvite({ id: 1 }),
        makeOnetimeInvite({ id: 2 }),
      ]),
  }),
);

it("loads the user's one-time invites", async () => {
  const { wrapper } = queryWrapper();
  const hook = renderHook(() => useOnetimeInvitesOverview(), { wrapper });

  await waitFor(() =>
    expect(hook.result.current.invites.map((i) => i.id)).toEqual([1, 2]),
  );
});
