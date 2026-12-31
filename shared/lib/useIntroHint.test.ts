import { act, renderHook, waitFor } from "@testing-library/react";
import { type HintStorage, useIntroHint } from "./useIntroHint";

const memoryStorage = (initial: Record<string, string> = {}) => {
  const items = new Map(Object.entries(initial));
  return {
    items,
    storage: {
      getItem: async (key) => items.get(key) ?? null,
      setItem: async (key, value) => void items.set(key, value),
    } satisfies HintStorage,
  };
};

it("shows until used, and counts the showing", async () => {
  const { items, storage } = memoryStorage();
  const first = renderHook(() => useIntroHint({ key: "hint", storage }));
  expect(first.result.current.showing).toBe(false);
  await waitFor(() => expect(first.result.current.showing).toBe(true));
  expect(items.get("hint")).toBe("1");

  act(() => first.result.current.used());
  expect(first.result.current.showing).toBe(false);
});

it("stays hidden when used before storage answers, and counts a showing", async () => {
  const { items, storage } = memoryStorage();
  const answer = Promise.withResolvers<string | null>();
  const slow: HintStorage = { ...storage, getItem: () => answer.promise };
  const hook = renderHook(() => useIntroHint({ key: "hint", storage: slow }));
  act(() => hook.result.current.used());
  await act(async () => answer.resolve(null));
  expect(hook.result.current.showing).toBe(false);
  expect(items.get("hint")).toBe("1");
});

it("neither shows nor counts until enabled", async () => {
  const { items, storage } = memoryStorage();
  const hook = renderHook(() =>
    useIntroHint({ key: "hint", storage, enabled: false }),
  );
  await act(async () => {});
  expect(hook.result.current.showing).toBe(false);
  expect(items.has("hint")).toBe(false);
});

it("shows on the first three mounts, used or not, and no later one", async () => {
  const { storage } = memoryStorage();
  for (const showing of [true, true, true, false]) {
    const mount = renderHook(() => useIntroHint({ key: "hint", storage }));
    await act(async () => {});
    expect(mount.result.current.showing).toBe(showing);
    mount.unmount();
  }
});

it("stays up, as one showing, when disabled and enabled again", async () => {
  const { items, storage } = memoryStorage();
  const hook = renderHook(
    ({ enabled }) => useIntroHint({ key: "hint", storage, enabled }),
    { initialProps: { enabled: true } },
  );
  await waitFor(() => expect(hook.result.current.showing).toBe(true));
  hook.rerender({ enabled: false });
  hook.rerender({ enabled: true });
  await act(async () => {});
  expect(hook.result.current.showing).toBe(true);
  expect(items.get("hint")).toBe("1");
});

it("stays hidden for a member who has had every showing", async () => {
  const { storage } = memoryStorage({ hint: "3" });
  let reads = 0;
  const counted: HintStorage = {
    ...storage,
    getItem: async (key) => {
      reads += 1;
      return storage.getItem(key);
    },
  };
  const hook = renderHook(() =>
    useIntroHint({ key: "hint", storage: counted }),
  );
  await waitFor(() => expect(reads).toBe(1));
  expect(hook.result.current.showing).toBe(false);
});

it.each([
  { fails: "read", shown: false },
  { fails: "recorded", shown: true },
])(
  "logs, and breaks nothing, when the hint can't be $fails",
  async ({ fails, shown }) => {
    const error = jest.spyOn(console, "error").mockImplementation(() => {});
    const refuse = async () => {
      throw new Error("storage is full");
    };
    const { storage } = memoryStorage();
    const refusing: HintStorage = {
      ...storage,
      [fails === "read" ? "getItem" : "setItem"]: refuse,
    };
    const hook = renderHook(() =>
      useIntroHint({ key: "hint", storage: refusing }),
    );
    await waitFor(() => expect(error).toHaveBeenCalled());
    expect(hook.result.current.showing).toBe(shown);
  },
);
