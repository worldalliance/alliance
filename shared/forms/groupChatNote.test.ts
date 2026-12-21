import { act, renderHook } from "@testing-library/react";
import { queryWrapper } from "../lib/testing/queryWrapper";
import { routes, serveApi } from "../lib/testing/serveApi";
import {
  groupChatNote,
  NO_GROUP_CHAT_NOTE,
  useGroupChatNote,
} from "./groupChatNote";

const group = (id: number, name: string, createdAt: string) => ({
  id,
  name,
  createdAt,
  description: "",
  photo: null,
  public: false,
  allowMemberInvites: false,
  allowStaffAssignments: false,
  maxCapacity: null,
  users: [],
  leaders: [],
});

let groups: unknown[];

serveApi(routes({ "GET /community/list/my": () => Response.json(groups) }));

beforeEach(() => {
  groups = [];
});

const settle = async () => {
  for (let tick = 0; tick < 5; tick += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
};

const render = () => renderHook(() => useGroupChatNote(), queryWrapper());

describe("useGroupChatNote", () => {
  it("names the earliest created group", async () => {
    groups = [
      group(2, "Lisbon", "2026-05-01T00:00:00Z"),
      group(7, "Porto", "2026-02-01T00:00:00Z"),
    ];
    const { result } = render();
    expect(result.current).toBeNull();
    await settle();
    expect(result.current).toBe(groupChatNote("Porto"));
  });

  it("says nothing is sent for a member in no group", async () => {
    const { result } = render();
    await settle();
    expect(result.current).toBe(NO_GROUP_CHAT_NOTE);
  });
});
