import {
  KORA_NEXT_TASK_PARAM,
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
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { KORA_INTRO_LOAD_FAILED } from "../../components/KoraActionIntro";
import {
  action,
  INTRO_KEY,
  kora,
  nextTask as next,
  serveKoraTask,
} from "../../components/KoraActionTask.testing";
import { AuthContext } from "../../lib/AuthContext";
import { testAuthUser } from "../../stories/testData";
import { authValue } from "../../testing/authValue";
import KoraActionReviewPage from "./KoraActionReviewPage";

serveKoraTask();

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

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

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
                  <Route path="*" element={<Where />} />
                </Routes>
              </TaskFlowCompletionProvider>
            </TaskFlowReturnProvider>
          </AuthContext.Provider>
        </Queries>
      </SiteAppProvider>
    </MemoryRouter>,
  );
};

const pause = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, 100)));

it.each([
  { left: "another task left", todo: [action, next] },
  { left: "no task left", todo: [action] },
  { left: "a task list only the app could load", todo: [], refused: true },
])(
  "leaves the card to the app, and its buttons small, with $left",
  async ({ todo, refused = false }) => {
    kora.todo = todo;
    kora.todoRefused = refused;
    open();
    await waitFor(() => expect(sent).toContain(KoraWebViewMessage.Over));
    await pause();
    expect(screen.queryByRole("button", { name: NEXT_CARD })).toBeNull();
    expect(screen.queryByRole("button", { name: END_CARD_NAME })).toBeNull();
    const done = screen.getByRole("button", { name: taskFlow.done });
    expect(done.className).not.toContain("bg-black");
  },
);

it("makes Done its main button in an app that shows no card", async () => {
  kora.todo = [action, next];
  open("");
  const done = await screen.findByRole("button", { name: taskFlow.done });
  await pause();
  expect(done.className).toContain("bg-black");
});

it("hands the header's invite and details buttons to the app", async () => {
  open();
  fireEvent.click(
    await screen.findByRole("button", { name: taskFlow.inviteFriend }),
  );
  expect(sent).toContain(KoraWebViewMessage.Invite);
  fireEvent.click(screen.getByRole("button", { name: taskFlow.taskDetails }));
  expect(sent).toContain(KoraWebViewMessage.TaskPage);
});

it("leaves out the buttons an older app wouldn't follow", async () => {
  open("");
  await screen.findByRole("heading", { name: taskFlow.complete });
  screen.getByRole("button", { name: taskFlow.closeTask });
  expect(
    screen.queryByRole("button", { name: taskFlow.inviteFriend }),
  ).toBeNull();
  expect(
    screen.queryByRole("button", { name: taskFlow.taskDetails }),
  ).toBeNull();
});

it("says the review is over only once the intro is out of the way", async () => {
  localStorage.removeItem(INTRO_KEY);
  open();
  await screen.findByRole("heading", { name: KORA_INTRO_PAGES[0].title });
  await pause();
  expect(sent).not.toContain(KoraWebViewMessage.Over);
  fireEvent.click(screen.getByRole("button", { name: KORA_INTRO_BACK }));
  await waitFor(() => expect(sent).toContain(KoraWebViewMessage.Over));
});

it("tells the app the intro is seen only once the member has left it", async () => {
  localStorage.removeItem(INTRO_KEY);
  open();
  await screen.findByRole("heading", { name: KORA_INTRO_PAGES[0].title });
  expect(sent).not.toContain(KoraWebViewMessage.IntroSeen);
  fireEvent.click(screen.getByRole("button", { name: KORA_INTRO_BACK }));
  await waitFor(() => expect(sent).toContain(KoraWebViewMessage.IntroSeen));
});

it.each([
  { name: taskFlow.inviteFriend, path: "/invites" },
  { name: taskFlow.taskDetails, path: `/actions/${action.id}` },
])("links '$name' to $path in a browser", async ({ name, path }) => {
  delete window.ReactNativeWebView;
  open("");
  fireEvent.click(await screen.findByRole("link", { name }));
  expect((await screen.findByTestId("where")).textContent).toBe(path);
});

it("doesn't tell the app the intro is seen when the member leaves one that couldn't load", async () => {
  localStorage.removeItem(INTRO_KEY);
  kora.introForm = [];
  kora.introFormRefused = true;
  open();
  await screen.findByText(KORA_INTRO_LOAD_FAILED);
  fireEvent.click(screen.getByRole("button", { name: KORA_INTRO_BACK }));
  await screen.findByRole("button", { name: taskFlow.closeTask });
  await pause();
  expect(sent).not.toContain(KoraWebViewMessage.IntroSeen);
});
