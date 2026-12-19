import { act, renderHook, waitFor } from "@testing-library/react";
import { type HintStorage, useOnceHint } from "./useOnceHint";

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

it("shows on the first mount only, until used", async () => {
  const { items, storage } = memoryStorage();
  const first = renderHook(() => useOnceHint({ key: "hint", storage }));
  expect(first.result.current.showing).toBe(false);
  await waitFor(() => expect(first.result.current.showing).toBe(true));
  expect(items.get("hint")).toBe("1");

  act(() => first.result.current.used());
  expect(first.result.current.showing).toBe(false);
});

it("stays hidden when used before storage answers, and counts as seen", async () => {
  const { items, storage } = memoryStorage();
  const answer = Promise.withResolvers<string | null>();
  const slow: HintStorage = { ...storage, getItem: () => answer.promise };
  const hook = renderHook(() => useOnceHint({ key: "hint", storage: slow }));
  act(() => hook.result.current.used());
  await act(async () => answer.resolve(null));
  expect(hook.result.current.showing).toBe(false);
  expect(items.get("hint")).toBe("1");
});

it("neither shows nor counts as seen until enabled", async () => {
  const { items, storage } = memoryStorage();
  const hook = renderHook(() =>
    useOnceHint({ key: "hint", storage, enabled: false }),
  );
  await act(async () => {});
  expect(hook.result.current.showing).toBe(false);
  expect(items.has("hint")).toBe(false);
});

it("stays hidden on a later mount, used or not", async () => {
  const { storage } = memoryStorage();
  const first = renderHook(() => useOnceHint({ key: "hint", storage }));
  await waitFor(() => expect(first.result.current.showing).toBe(true));
  first.unmount();

  const later = renderHook(() => useOnceHint({ key: "hint", storage }));
  await act(async () => {});
  expect(later.result.current.showing).toBe(false);
});

it("stays hidden for a member who has used it", async () => {
  const { storage } = memoryStorage({ hint: "1" });
  let reads = 0;
  const counted: HintStorage = {
    ...storage,
    getItem: async (key) => {
      reads += 1;
      return storage.getItem(key);
    },
  };
  const hook = renderHook(() => useOnceHint({ key: "hint", storage: counted }));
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
      useOnceHint({ key: "hint", storage: refusing }),
    );
    await waitFor(() => expect(error).toHaveBeenCalled());
    expect(hook.result.current.showing).toBe(shown);
  },
);
