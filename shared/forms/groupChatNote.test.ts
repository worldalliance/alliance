import type { FormSchema } from "@alliance/common/forms/form-schema";
import { useQuery } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, spyOn } from "bun:test";
import { queryWrapper } from "../lib/testing/queryWrapper";
import { routes, serveApi } from "../lib/testing/serveApi";
import { meQuery } from "../lib/useMe";
import {
  groupChatNote,
  NO_GROUP_CHAT_NOTE,
  PICK_A_GROUP_NOTE,
} from "./groupChatNote";
import {
  useGroupChatDestinations,
  useGroupChatPicker,
  type GroupChatPicker,
  type PickStorage,
} from "./groupChatPicks";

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

serveApi(
  routes({
    "GET /community/list/my": () => Response.json(groups),
    "GET /auth/me": () => Response.json({ user: { id: MEMBER } }),
  }),
);

beforeEach(() => {
  groups = [];
  stored.clear();
  storageBlocked = false;
});

const settle = async () => {
  for (let tick = 0; tick < 5; tick += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
};

const stored = new Map<string, string>();
let storageBlocked: boolean;
const storage: PickStorage = {
  getItem: async (key) => {
    if (storageBlocked) throw new Error("blocked");
    return stored.get(key) ?? null;
  },
  setItem: async (key, value) => {
    if (storageBlocked) throw new Error("blocked");
    stored.set(key, value);
  },
};

const MEMBER = 5;
const render = () =>
  renderHook(() => {
    // Only `useMe`'s cache is read, so the picker needs the member loaded.
    useQuery(meQuery);
    return {
      picker: useGroupChatPicker("thanks", storage),
      destinations: useGroupChatDestinations(schema, storage),
    };
  }, queryWrapper());
const noteOf = (picker: GroupChatPicker | null) =>
  picker && groupChatNote(picker);

const schema: FormSchema = {
  pages: [
    {
      id: "p1",
      fields: [
        {
          id: "thanks",
          type: "input",
          kind: "textarea",
          label: "Thanks",
          postToGroupChat: true,
        },
        { id: "why", type: "input", kind: "textarea", label: "Why" },
      ],
    },
  ],
  outputViews: [],
};

const lisbon = group(2, "Lisbon", "2026-05-01T00:00:00Z");
const porto = group(7, "Porto", "2026-02-01T00:00:00Z");

describe("useGroupChatPicker", () => {
  it("starts with the earliest created group and sends to every one picked, reloads included", async () => {
    groups = [lisbon, porto];
    const { result } = render();
    expect(result.current.picker).toBeNull();
    await settle();
    expect(noteOf(result.current.picker)).toContain("Porto");
    expect(await result.current.destinations()).toEqual([]);

    act(() => result.current.picker?.toggle(2));
    await settle();
    expect(noteOf(result.current.picker)).toContain("2 group chats");

    const reloaded = render();
    await settle();
    expect(noteOf(reloaded.result.current.picker)).toContain("2 group chats");
    expect(await reloaded.result.current.destinations()).toEqual([
      { fieldId: "thanks", communityIds: [2, 7] },
    ]);
  });

  it("sends nowhere once every group is unticked", async () => {
    groups = [lisbon, porto];
    const { result } = render();
    await settle();
    act(() => result.current.picker?.toggle(7));
    await settle();
    expect(noteOf(result.current.picker)).toBe(PICK_A_GROUP_NOTE);
    expect(await result.current.destinations()).toEqual([
      { fieldId: "thanks", communityIds: [] },
    ]);
  });

  it("still sends the pick when the device blocks storage", async () => {
    const logged = spyOn(console, "error").mockImplementation(() => {});
    storageBlocked = true;
    groups = [lisbon, porto];
    const { result } = render();
    await settle();
    act(() => result.current.picker?.toggle(2));
    await settle();
    expect(await result.current.destinations()).toEqual([
      { fieldId: "thanks", communityIds: [2, 7] },
    ]);
    logged.mockRestore();
  });

  it("ignores another member's choice on the same device", async () => {
    groups = [lisbon, porto];
    stored.set(`group-chat-picks:${MEMBER + 1}:thanks`, "[]");
    const { result } = render();
    await settle();
    expect(noteOf(result.current.picker)).toContain("Porto");
  });

  it("says nothing is sent for a member in no group", async () => {
    const { result } = render();
    await settle();
    expect(noteOf(result.current.picker)).toBe(NO_GROUP_CHAT_NOTE);
  });
});
