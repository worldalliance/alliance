import {
  KORA_BELOW_READY_EVENT,
  KORA_NEXT_TASK_PARAM,
  koraNextTask,
  koraOpenTask,
  KoraReviewPhase,
  KoraWebViewMessage,
} from "@alliance/common/kora";
import { taskFlow } from "@alliance/shared/lib/copy";
import {
  KORA_INTRO_BACK,
  KORA_INTRO_PAGES,
} from "@alliance/shared/lib/koraIntro";
import { TaskFlowCompletionProvider } from "@alliance/shared/lib/TaskFlowCompletionContext";
import { TaskFlowReturnProvider } from "@alliance/shared/lib/TaskFlowReturnContext";
import { makeAction } from "@alliance/shared/lib/testFixtures";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { END_CARD_NAME } from "@alliance/shared/lib/useNextTask";
import { SiteAppProvider } from "@alliance/sharedweb/ui/SiteAppProvider";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import {
  action,
  INTRO_KEY,
  kora,
  serveKoraTask,
} from "../../components/KoraActionTask.testing";
import { AuthContext } from "../../lib/AuthContext";
import { testAuthUser } from "../../stories/testData";
import { authValue } from "../../testing/authValue";
import KoraActionReviewPage from "./KoraActionReviewPage";

serveKoraTask();

const next = makeAction({ id: action.id + 1, name: "Write to your MP" });
const NEXT_CARD = `${taskFlow.nextTask}: ${next.name}`;

let sent: string[] = [];
beforeEach(() => {
  sent = [];
  window.ReactNativeWebView = {
    postMessage: (message) => void sent.push(message),
  };
  kora.phase = KoraReviewPhase.Finished;
});
afterEach(() => {
  // While the page can still tell the app it is gone.
  cleanup();
  delete window.ReactNativeWebView;
});

const open = (search = `?${KORA_NEXT_TASK_PARAM}`) => {
  const { wrapper: Queries } = queryWrapper();
  render(
    <MemoryRouter initialEntries={[`/actions/${action.id}/review${search}`]}>
      <SiteAppProvider>
        <Queries>
          <AuthContext.Provider value={authValue({ user: testAuthUser })}>
            <TaskFlowReturnProvider>
              <TaskFlowCompletionProvider>
                <Routes>
                  <Route
                    path="/actions/:id/review"
                    element={<KoraActionReviewPage />}
                  />
                </Routes>
              </TaskFlowCompletionProvider>
            </TaskFlowReturnProvider>
          </AuthContext.Provider>
        </Queries>
      </SiteAppProvider>
    </MemoryRouter>,
  );
};

const appHasDrawn = (message: string) =>
  act(() => {
    window.dispatchEvent(
      new CustomEvent(KORA_BELOW_READY_EVENT, { detail: message }),
    );
  });

it("offers the next task only once the app has drawn it, then asks the app to open it", async () => {
  kora.todo = [action, next];
  open();
  await waitFor(() => expect(sent).toContain(koraNextTask.message(next.id)));
  await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
  expect(screen.queryByRole("button", { name: NEXT_CARD })).toBeNull();

  appHasDrawn(koraNextTask.message(next.id));
  fireEvent.click(await screen.findByRole("button", { name: NEXT_CARD }));
  await waitFor(() => expect(sent).toContain(koraOpenTask.message(next.id)));
});

it("sweeps away over the tasks page the app has drawn when no task is left", async () => {
  kora.todo = [action];
  open();
  await waitFor(() => expect(sent).toContain(KoraWebViewMessage.NextHome));
  expect(screen.queryByRole("button", { name: END_CARD_NAME })).toBeNull();
  expect(screen.queryByTestId("tasks-home-preview")).toBeNull();

  appHasDrawn(KoraWebViewMessage.NextHome);
  fireEvent.click(await screen.findByRole("button", { name: END_CARD_NAME }));
  await waitFor(() => expect(sent).toContain(KoraWebViewMessage.GoHome));
});

it("keeps its own buttons in an app that can't open the next task", async () => {
  kora.todo = [action, next];
  open("");
  await screen.findByRole("button", { name: taskFlow.done });
  await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
  expect(screen.queryByRole("button", { name: NEXT_CARD })).toBeNull();
  expect(sent).not.toContain(koraNextTask.message(next.id));
});

it("tells the app the intro is seen only once the member has left it", async () => {
  localStorage.removeItem(INTRO_KEY);
  open();
  await screen.findByRole("heading", { name: KORA_INTRO_PAGES[0].title });
  expect(sent).not.toContain(KoraWebViewMessage.IntroSeen);
  fireEvent.click(screen.getByRole("button", { name: KORA_INTRO_BACK }));
  await waitFor(() => expect(sent).toContain(KoraWebViewMessage.IntroSeen));
});
