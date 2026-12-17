import {
  taskFlow,
  taskFlowFallbackTitle,
  withdrawalOptions,
  withdrawFromAction,
} from "@alliance/shared/lib/copy";
import { TaskFlowCompletionProvider } from "@alliance/shared/lib/TaskFlowCompletionContext";
import { TaskFlowReturnProvider } from "@alliance/shared/lib/TaskFlowReturnContext";
import { SiteAppProvider } from "@alliance/sharedweb/ui/SiteAppProvider";
import { ToastProvider } from "@alliance/sharedweb/ui/ToastProvider";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { useContext, type ReactNode } from "react";
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
  type NavigateFunction,
} from "react-router";
import { AuthContext, type AuthContextType } from "../../lib/AuthContext";
import {
  NavbarOptionsContext,
  NavbarOptionsProvider,
} from "../../lib/NavbarOptionsContext";
import { testAuthUser } from "../../stories/testData";
import { authValue } from "../../testing/authValue";
import ActionTaskPanelForm from "../ActionTaskPanelForm";
import { action } from "./TaskFlow.server.testing";
import TaskFlowContinueCover from "./TaskFlowContinueCover";

export let navigate: NavigateFunction;
function CaptureNavigate() {
  navigate = useNavigate();
  return null;
}

// react-router keys the initial entry "default" and every navigation afresh,
// so a navigation to the path already shown is visible here.
function CaptureLocation() {
  const { pathname, key } = useLocation();
  return <p>{`at ${pathname} ${key}`}</p>;
}

/** Every nav mode rendered since the test began, in order. */
export const navModes: string[] = [];

function NavMode() {
  const options = useContext(NavbarOptionsContext)?.options;
  const mode = options?.immersive ? "nav collapsed" : "nav expanded";
  if (navModes.at(-1) !== mode) navModes.push(mode);
  return (
    <>
      <p>{options?.immersive ? "nav collapsed" : "nav expanded"}</p>
    </>
  );
}

export function renderFlow({
  onCompleteAction = () => {},
  queryClient = new QueryClient(),
  page,
  path = "/actions/1",
  auth = authValue({ user: testAuthUser }),
}: {
  onCompleteAction?: () => void;
  queryClient?: QueryClient;
  page?: ReactNode;
  path?: string;
  auth?: AuthContextType;
} = {}) {
  window.localStorage.clear();
  navModes.length = 0;
  const pageElement = page ?? (
    <ActionTaskPanelForm
      taskFormId={9}
      onCompleteAction={onCompleteAction}
      onFormStarted={() => {}}
      onDeadlinePassed={() => {}}
      action={action}
    />
  );
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <SiteAppProvider>
          <AuthContext.Provider value={auth}>
            <ToastProvider>
              <TaskFlowReturnProvider>
                <TaskFlowCompletionProvider>
                  <NavbarOptionsProvider>
                    <TaskFlowContinueCover />
                    <CaptureNavigate />
                    <CaptureLocation />
                    <NavMode />
                    <Routes>
                      <Route path="/actions/1" element={pageElement} />
                      <Route path="/actions/2" element={pageElement} />
                      <Route path="/" element={pageElement} />
                      <Route
                        path="/tasks"
                        element={
                          path === "/tasks" ? pageElement : <p>Tasks home</p>
                        }
                      />
                      <Route path="/forum" element={<p>Forum</p>} />
                      <Route path="/invites" element={<p>Invites</p>} />
                      <Route path="/signup" element={<p>Signup</p>} />
                    </Routes>
                  </NavbarOptionsProvider>
                </TaskFlowCompletionProvider>
              </TaskFlowReturnProvider>
            </ToastProvider>
          </AuthContext.Provider>
        </SiteAppProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

export const openFirstQuestionScreen = async () => {
  fireEvent.click(await screen.findByRole("button", { name: taskFlow.begin }));
  await screen.findByRole("heading", { name: taskFlowFallbackTitle.reading });
  fireEvent.click(screen.getByRole("button", { name: taskFlow.next }));
  await screen.findByRole("heading", { name: "Rate the chatbot" });
};

/** Long enough for the completion card's whole closing animation. */
export const CLOSE_TIMEOUT = 3000;

/** Long enough for a lazy form part, such as the phone input, to load and render. */
export const LAZY_PART_TIMEOUT = 4000;

export const answerAndSubmit = async () => {
  fireEvent.change(screen.getByRole("textbox", { name: /First impression/ }), {
    target: { value: "Helpful" },
  });
  fireEvent.click(screen.getByRole("button", { name: taskFlow.next }));
  fireEvent.click(await screen.findByRole("button", { name: taskFlow.submit }));
  await screen.findByRole("heading", { name: taskFlow.complete });
};

export const submitFlow = async () => {
  await openFirstQuestionScreen();
  await answerAndSubmit();
};

/** localStorage keys other than the flow's own resume position. */
export const storedDraftKeys = () =>
  Array.from({ length: window.localStorage.length }, (_, i) =>
    window.localStorage.key(i),
  ).filter((key) => !key?.startsWith("taskflow-step:"));

export const press = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

/** Withdraws from the open task as out of time. */
export const withdraw = async () => {
  press(withdrawFromAction);
  await screen.findByRole("heading", { name: withdrawalOptions });
  fireEvent.click(screen.getByRole("button", { name: /more than/ }));
  press("Withdraw");
};
