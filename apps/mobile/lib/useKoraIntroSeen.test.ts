import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, renderHook, waitFor } from "@testing-library/react";
import { memoryAsyncStorage } from "./memoryAsyncStorage";
import { useKoraIntroSeen } from "./useKoraIntroSeen";

beforeEach(memoryAsyncStorage);
afterEach(() => jest.restoreAllMocks());

const render = () =>
  renderHook(() => useKoraIntroSeen({ actionId: 4, userId: 1 }));

it("reads an intro as unseen until it is marked, and remembers that", async () => {
  const { result } = render();
  expect(result.current.seen).toBeNull();
  await waitFor(() => expect(result.current.seen).toBe(false));

  act(() => result.current.markSeen());
  expect(result.current.seen).toBe(true);

  const again = render();
  await waitFor(() => expect(again.result.current.seen).toBe(true));
});

it("settles when storage can't be read, rather than waiting for good", async () => {
  const logged = jest.spyOn(console, "error").mockImplementation(() => {});
  jest.spyOn(AsyncStorage, "getItem").mockRejectedValue(new Error("disk"));
  const { result } = render();
  await waitFor(() => expect(result.current.seen).toBe(true));
  expect(logged).toHaveBeenCalled();
});

it("keeps the intro seen on this screen when that can't be recorded", async () => {
  const logged = jest.spyOn(console, "error").mockImplementation(() => {});
  jest.spyOn(AsyncStorage, "setItem").mockRejectedValue(new Error("disk"));
  const { result } = render();
  await waitFor(() => expect(result.current.seen).toBe(false));

  act(() => result.current.markSeen());
  await waitFor(() => expect(logged).toHaveBeenCalled());
  expect(result.current.seen).toBe(true);
});
