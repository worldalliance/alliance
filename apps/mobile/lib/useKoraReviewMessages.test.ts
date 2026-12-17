import {
  koraNextTask,
  koraOpenTask,
  KoraWebViewMessage,
} from "@alliance/common/kora";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { SWIPE_HINT_KEY } from "@alliance/shared/lib/useOnceHint";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, renderHook, waitFor } from "@testing-library/react";
import { memoryAsyncStorage } from "./memoryAsyncStorage";
import { useKoraReviewMessages } from "./useKoraReviewMessages";

beforeEach(memoryAsyncStorage);
afterEach(() => jest.restoreAllMocks());

const setup = () => {
  const handlers = {
    onPageReady: jest.fn(),
    onClosed: jest.fn(),
    onCloseHandled: jest.fn(),
    onIntroSeen: jest.fn(),
    onOpenTask: jest.fn(),
    onGoHome: jest.fn(),
    onBelowReady: jest.fn(),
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

it("answers once the page below has drawn, and again when a reloaded page asks again", async () => {
  const { handlers, result, post } = setup();
  const message = KoraWebViewMessage.NextHome;
  post(message);
  expect(handlers.onBelowReady).not.toHaveBeenCalled();

  act(() => result.current.onBelowDrawn(message));
  await waitFor(() => expect(handlers.onBelowReady).toHaveBeenCalledTimes(1));
  expect(handlers.onBelowReady).toHaveBeenCalledWith({
    message,
    swipeHintSeen: false,
  });

  post(message);
  await waitFor(() => expect(handlers.onBelowReady).toHaveBeenCalledTimes(2));

  post(koraNextTask.message(7));
  await act(async () => {});
  expect(handlers.onBelowReady).toHaveBeenCalledTimes(2);
});

it("keeps one record of the swipe hint with the page", async () => {
  const { handlers, result, post } = setup();
  post(KoraWebViewMessage.HintShown);
  expect(await AsyncStorage.getItem(SWIPE_HINT_KEY)).not.toBeNull();

  post(koraNextTask.message(7));
  act(() => result.current.onBelowDrawn(koraNextTask.message(7)));
  await waitFor(() =>
    expect(handlers.onBelowReady).toHaveBeenCalledWith({
      message: koraNextTask.message(7),
      swipeHintSeen: true,
    }),
  );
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
