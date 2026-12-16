import {
  koraNextTask,
  koraOpenTask,
  KoraWebViewMessage,
} from "@alliance/common/kora";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { act, renderHook } from "@testing-library/react";
import { useKoraReviewMessages } from "./useKoraReviewMessages";

const setup = () => {
  const handlers = {
    onPageReady: jest.fn(),
    onClosed: jest.fn(),
    onCloseHandled: jest.fn(),
    onIntroSeen: jest.fn(),
    onOpenTask: jest.fn(),
    onGoHome: jest.fn(),
  };
  const { client, wrapper } = queryWrapper();
  const invalidate = jest.spyOn(client, "invalidateQueries");
  const { result } = renderHook(() => useKoraReviewMessages(handlers), {
    wrapper,
  });
  return {
    handlers,
    invalidate,
    result,
    post: (message: string) => act(() => result.current.onMessage(message)),
  };
};

it("draws the task the page's card leads to, from a fresh task list, before opening it", () => {
  const { handlers, invalidate, result, post } = setup();
  post(koraNextTask.message(7));
  expect(result.current.below).toEqual({
    message: koraNextTask.message(7),
    taskId: 7,
  });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.actions() });
  expect(handlers.onOpenTask).not.toHaveBeenCalled();

  post(koraOpenTask.message(7));
  expect(handlers.onOpenTask).toHaveBeenCalledWith(7);
});

it("draws the tasks page when no task is left, before going there", () => {
  const { handlers, result, post } = setup();
  post(KoraWebViewMessage.NextHome);
  expect(result.current.below).toEqual({
    message: KoraWebViewMessage.NextHome,
    taskId: null,
  });
  expect(handlers.onGoHome).not.toHaveBeenCalled();

  post(KoraWebViewMessage.GoHome);
  expect(handlers.onGoHome).toHaveBeenCalledTimes(1);
});

it("counts the intro as seen when the page says so, not when it loads", () => {
  const { handlers, post } = setup();
  post(KoraWebViewMessage.Ready);
  expect(handlers.onPageReady).toHaveBeenCalledWith(true);
  expect(handlers.onIntroSeen).not.toHaveBeenCalled();
  post(KoraWebViewMessage.IntroSeen);
  expect(handlers.onIntroSeen).toHaveBeenCalledTimes(1);
});

it("ignores a message it doesn't know, such as from a newer page", () => {
  const { handlers, result, post } = setup();
  post("kora_something_new");
  expect(result.current.below).toBeNull();
  for (const handler of Object.values(handlers)) {
    expect(handler).not.toHaveBeenCalled();
  }
});
