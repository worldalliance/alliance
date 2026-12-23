import { DrawnCopy, DrawnPage } from "@alliance/shared/lib/drawnCopy";
import { makeAction } from "@alliance/shared/lib/testFixtures";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { renderHook, waitFor } from "@testing-library/react";
import { expect, it, jest } from "bun:test";
import * as notifications from "expo-notifications";
import { type ReactNode } from "react";
import { AppState } from "react-native";
import { useTaskBadgeSync } from "./taskBadge";

serveApi(
  routes({
    "GET /actions/loggedIn": () => Response.json([makeAction({ id: 1 })]),
  }),
);

it.each([
  { where: "the app", drawn: false, writes: true },
  { where: "a drawn copy", drawn: true, writes: false },
])(
  "writes the icon and refetches on return only in $where",
  async ({ drawn, writes }) => {
    const set = jest.spyOn(notifications, "setBadgeCountAsync");
    const listen = jest.spyOn(AppState, "addEventListener");
    const { wrapper: Queries } = queryWrapper();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <Queries>
        {drawn ? (
          <DrawnPage copy={DrawnCopy.First}>{children}</DrawnPage>
        ) : (
          children
        )}
      </Queries>
    );
    const { result } = renderHook(useTaskBadgeSync, { wrapper });
    await waitFor(() => expect(result.current).not.toBeNull());
    expect(set.mock.calls.length > 0).toBe(writes);
    expect(listen.mock.calls.length > 0).toBe(writes);
  },
);
