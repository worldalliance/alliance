import { KoraWebViewMessage } from "@alliance/common/kora";
import { koraReviewMessages } from "./koraReviewMessages";

const setup = () => {
  const handlers = {
    onPageReady: jest.fn(),
    onClosed: jest.fn(),
    onCloseHandled: jest.fn(),
    onIntroSeen: jest.fn(),
    onOver: jest.fn(),
    onInvite: jest.fn(),
    onOpenTaskPage: jest.fn(),
  };
  return { handlers, post: koraReviewMessages(handlers) };
};

it("follows whether the page shows its completion screen", () => {
  const { handlers, post } = setup();
  post(KoraWebViewMessage.Over);
  expect(handlers.onOver).toHaveBeenLastCalledWith(true);
  post(KoraWebViewMessage.NotOver);
  expect(handlers.onOver).toHaveBeenLastCalledWith(false);
});

it("takes a page that is gone as showing no completion screen", () => {
  const { handlers, post } = setup();
  post(KoraWebViewMessage.Over);
  post(KoraWebViewMessage.Gone);
  expect(handlers.onOver).toHaveBeenLastCalledWith(false);
  expect(handlers.onPageReady).toHaveBeenLastCalledWith(false);
});

it("counts the intro as seen when the page says so, not when it loads", () => {
  const { handlers, post } = setup();
  post(KoraWebViewMessage.Ready);
  expect(handlers.onPageReady).toHaveBeenCalledWith(true);
  expect(handlers.onIntroSeen).not.toHaveBeenCalled();
  post(KoraWebViewMessage.IntroSeen);
  expect(handlers.onIntroSeen).toHaveBeenCalledTimes(1);
});

it("follows the completion screen's buttons to the invites and the task's page", () => {
  const { handlers, post } = setup();
  post(KoraWebViewMessage.Invite);
  expect(handlers.onInvite).toHaveBeenCalledTimes(1);
  expect(handlers.onOpenTaskPage).not.toHaveBeenCalled();
  post(KoraWebViewMessage.TaskPage);
  expect(handlers.onOpenTaskPage).toHaveBeenCalledTimes(1);
});

it("ignores a message it doesn't know, such as from a newer page", () => {
  const { handlers, post } = setup();
  post("kora_something_new");
  for (const handler of Object.values(handlers)) {
    expect(handler).not.toHaveBeenCalled();
  }
});
