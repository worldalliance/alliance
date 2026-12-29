import { taskFlow } from "@alliance/shared/lib/copy";
import { makeAction } from "@alliance/shared/lib/testFixtures";
import { QueryClient } from "@tanstack/react-query";
import { act, screen } from "@testing-library/react";

export const nextAction = makeAction({
  id: 2,
  name: "Write to your MP",
  priority: 1,
  taskFormId: 12,
});
export const nextButton = (name: string) =>
  screen.findByRole("button", { name: `${taskFlow.nextTask}: ${name}` });

export const withoutRetries = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

export const settle = () => act(() => new Promise((r) => setTimeout(r, 300)));
