import { makeAction } from "@alliance/shared/lib/testFixtures";
import { NoNextTask, type OfferedTask } from "@alliance/shared/lib/useNextTask";
import { act, renderHook } from "@testing-library/react";
import { useDrawnBelow } from "./useDrawnBelow";

const offered = (id: number): OfferedTask => ({
  action: makeAction({ id }),
  optionalLeft: 0,
  onOpen: () => {},
});

it("is ready once the page the card leads to has drawn, and waits again for another", () => {
  const initialProps: { next: OfferedTask | NoNextTask } = { next: offered(2) };
  const { result, rerender } = renderHook(({ next }) => useDrawnBelow(next), {
    initialProps,
  });
  expect(result.current.belowReady).toBe(false);
  act(() => result.current.onReady());
  expect(result.current.belowReady).toBe(true);

  rerender({ next: offered(3) });
  expect(result.current.belowReady).toBe(false);
  rerender({ next: NoNextTask.NoneLeft });
  expect(result.current.belowReady).toBe(false);
  act(() => result.current.onReady());
  expect(result.current.belowReady).toBe(true);
});
