import type { ActionDto, SubmitFormDto } from "@alliance/shared/client";
import { taskFlow, taskFlowFallbackTitle } from "@alliance/shared/lib/copy";
import { TaskFlowCompletionProvider } from "@alliance/shared/lib/TaskFlowCompletionContext";
import { TaskFlowReturnProvider } from "@alliance/shared/lib/TaskFlowReturnContext";
import {
  makeAction,
  makeFormResponse,
} from "@alliance/shared/lib/testFixtures";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { useReportReady } from "@alliance/shared/lib/useTaskFlowSource";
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
import { z } from "zod";
import { AuthContext, type AuthContextType } from "../../lib/AuthContext";
import {
  NavbarOptionsContext,
  NavbarOptionsProvider,
} from "../../lib/NavbarOptionsContext";
import { testAuthUser } from "../../stories/testData";
import { authValue } from "../../testing/authValue";
import ActionTaskPanelForm from "../ActionTaskPanelForm";
import TaskFlowContinueCover from "./TaskFlowContinueCover";
import * as tasksHomePreviewModule from "./TasksHomePreview";

const textInput = (id: string, label: string, required = false) => ({
  id,
  type: "input",
  kind: "text",
  label,
  required,
});

export const taskSchema = {
  pages: [
    {
      id: "p1",
      fields: [
        {
          id: "intro",
          type: "display",
          kind: "text",
          text: "Why this project matters",
        },
      ],
    },
    {
      id: "p2",
      fields: [
        {
          id: "h",
          type: "display",
          kind: "header",
          text: "Rate the chatbot",
        },
        textInput("a", "First impression", true),
        textInput("b", "Tone"),
      ],
    },
    {
      id: "p3",
      fields: [
        {
          id: "h2",
          type: "display",
          kind: "header",
          text: "Rate the chatbot",
        },
        textInput("c", "Anything else"),
      ],
    },
  ],
  outputViews: [],
};

/** `taskSchema` with "First impression" marked for output and drawn by its output view. */
export const outputTaskSchema = {
  ...taskSchema,
  pages: taskSchema.pages.map((page) => ({
    ...page,
    fields: page.fields.map((field) =>
      field.id === "a" ? { ...field, output: { output: true } } : field,
    ),
  })),
  outputViews: [
    {
      type: "default",
      id: "v1",
      blocks: [{ id: "b1", fieldId: "a", showLabel: true }],
    },
  ],
};

export const action: ActionDto = makeAction({
  id: 1,
  name: "Review chatbot transcripts",
  reviewers: [{ name: "Sam Reviewer" }],
});
let serverAction = action;
let servedTasks: ActionDto[] = [];
let taskListRequests = 0;
let taskListHeld = Promise.resolve();
let heldForm: { id: string; held: Promise<void> } | null = null;
let nextForm: { id: string; schema: unknown } | null = null;
let refusedForm: string | null = null;
let formRefusals = 0;
let heldDetails: { id: string; held: Promise<void> } | null = null;
let taskListStatus = 200;
/** Whether the flow has asked for the member's tasks since the test began. */
export const requestedTaskList = () => taskListRequests > 0;
let servedSchema: unknown = taskSchema;
let submissions = 0;
let submitStatus = 201;
let draftSaveStatus = 200;
let submitHeld = Promise.resolve();
let visibilityContextHeld = Promise.resolve();
let visibilityContextRequested = false;
let visibilityContextStatus = 200;
export enum DraftSource {
  OtherDevice = "another device",
  Guest = "a guest visit",
}
let heldDraft: {
  source: DraftSource;
  answers: Record<string, unknown>;
  status?: number;
  held: Promise<void>;
  requested: boolean;
} | null = null;

const serveHeldDraft = async (
  source: DraftSource,
  draft: (answers: Record<string, unknown>) => unknown,
) => {
  if (heldDraft?.source !== source) return Response.json({});
  heldDraft.requested = true;
  await heldDraft.held;
  if (heldDraft.status !== undefined) {
    return Response.json({ message: "nope" }, { status: heldDraft.status });
  }
  return Response.json({ draft: draft(heldDraft.answers) });
};

/** The response the server saves for a submit, as it sends it back. */
const savedResponse = async (request: Request) => {
  const body: SubmitFormDto = await request.json();
  return makeFormResponse({
    formId: 9,
    formSnapshotId: body.formSnapshotId,
    answers: body.answers,
    publicAnswers: body.publicAnswers ?? {},
    deviceType: body.deviceType ?? null,
    visibilityValidatorResults: body.visibilityValidatorResults ?? {},
    schemaSnapshot: z.record(z.string(), z.unknown()).parse(servedSchema),
  });
};

let tasksHomeReady = true;
/** Keeps the tasks page beneath the end card from finishing loading until the next test. */
export const holdTasksHome = () => {
  tasksHomeReady = false;
};

function StubTasksHome({ onReady }: { onReady?: () => void }) {
  useReportReady(tasksHomeReady, onReady);
  return <div data-testid="tasks-home-preview" />;
}

/** Stands a marker in for the tasks page beneath the end card, which has its own tests. Call at file scope. */
export const stubTasksHomePreview = () => {
  let stub: { mockRestore: () => void } | null = null;
  beforeEach(() => {
    stub = jest
      .spyOn(tasksHomePreviewModule, "default")
      .mockImplementation(StubTasksHome);
  });
  afterEach(() => stub?.mockRestore());
};

/** Serves the flow's task form and action for every test in the calling file,
 * resetting the served schema and action, the submission count and the
 * submit's status before each test. Call at file scope. */
export const serveTaskFlow = () => {
  serveApi(
    routes({
      "GET /tasks/slug/:id": async ({ params }) => {
        if (heldForm?.id === params.id) await heldForm.held;
        if (refusedForm === params.id) {
          formRefusals += 1;
          return Response.json({ message: "nope" }, { status: 404 });
        }
        return Response.json({
          id: Number(params.id),
          title: "Review",
          formSnapshotId: 3,
          schema: nextForm?.id === params.id ? nextForm.schema : servedSchema,
        });
      },
      "GET /tasks/draft/:id": () =>
        serveHeldDraft(DraftSource.Guest, (answers) =>
          makeFormResponse({ answers }),
        ),
      "GET /tasks/formDraft/:id": () =>
        serveHeldDraft(DraftSource.OtherDevice, (answers) => ({
          formId: 9,
          actionId: 1,
          formSnapshotId: 3,
          answers,
          publicAnswers: {},
          currentPageIndex: 0,
          updatedAt: "2026-10-25T00:00:00.000Z",
        })),
      "PUT /tasks/formDraft/:id": () =>
        draftSaveStatus === 200
          ? Response.json({ updatedAt: "2026-10-26T00:00:00.000Z" })
          : Response.json({ message: "nope" }, { status: draftSaveStatus }),
      "POST /tasks/submitForm/:id": async ({ request }) => {
        submissions += 1;
        await submitHeld;
        return submitStatus === 201
          ? Response.json(await savedResponse(request), { status: 201 })
          : Response.json({ message: "nope" }, { status: submitStatus });
      },
      "POST /tasks/submitPublicForm/:id": async ({ request }) => {
        submissions += 1;
        return Response.json(await savedResponse(request), { status: 201 });
      },
      "GET /user/mylocation": () => Response.json({ city: null }),
      "GET /auth/me": () => Response.json({ user: testAuthUser }),
      "GET /user/myvisibilitycontext": async () => {
        visibilityContextRequested = true;
        await visibilityContextHeld;
        if (visibilityContextStatus !== 200) {
          return Response.json(
            { message: "nope" },
            { status: visibilityContextStatus },
          );
        }
        return Response.json({
          userHasCity: true,
          userPropertyHasValue: {},
          firstContractSignedAt: null,
          completedActionCount: submissions,
          groupIds: [],
          reviewedKoraTranscript: false,
        });
      },
      "GET /actions/slug/:id": async ({ params }) => {
        if (heldDetails?.id === params.id) await heldDetails.held;
        const listed = servedTasks.find(({ id }) => String(id) === params.id);
        return Response.json(
          params.id === String(serverAction.id)
            ? serverAction
            : (listed ?? serverAction),
        );
      },
      "GET /actions/loggedIn": async () => {
        taskListRequests += 1;
        const listed = servedTasks;
        await taskListHeld;
        return Response.json(listed, { status: taskListStatus });
      },
    }),
  );
  stubTasksHomePreview();
  beforeEach(() => {
    serverAction = action;
    servedTasks = [];
    taskListRequests = 0;
    servedSchema = taskSchema;
    submissions = 0;
    submitStatus = 201;
    draftSaveStatus = 200;
    submitHeld = Promise.resolve();
    taskListHeld = Promise.resolve();
    heldForm = null;
    nextForm = null;
    refusedForm = null;
    formRefusals = 0;
    heldDetails = null;
    tasksHomeReady = true;
    taskListStatus = 200;
    visibilityContextHeld = Promise.resolve();
    visibilityContextRequested = false;
    visibilityContextStatus = 200;
    heldDraft = null;
  });
};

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

export const submitFlow = async () => {
  await openFirstQuestionScreen();
  fireEvent.change(screen.getByRole("textbox", { name: /First impression/ }), {
    target: { value: "Helpful" },
  });
  fireEvent.click(screen.getByRole("button", { name: taskFlow.next }));
  fireEvent.click(await screen.findByRole("button", { name: taskFlow.submit }));
  await screen.findByRole("heading", { name: taskFlow.complete });
};

/** Sets the member's tasks the server lists until the next test. */
export const setServedTasks = (tasks: ActionDto[]) => {
  servedTasks = tasks;
};

/** Sets what the server returns for the action until the next test. */
export const setServerAction = (next: ActionDto) => {
  serverAction = next;
};

/** Sets the status the submit answers with until the next test. */
export const setSubmitStatus = (status: number) => {
  submitStatus = status;
};

/** Sets the status a draft save answers with until the next test. */
export const setDraftSaveStatus = (status: number) => {
  draftSaveStatus = status;
};

/** Holds the task list's responses until the returned release is called. */
export const holdTaskList = () => {
  let release = () => {};
  taskListHeld = new Promise((resolve) => {
    release = resolve;
  });
  return release;
};

const hold = (id: number) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { held: { id: String(id), held }, release };
};

/** Holds form `formId`'s responses until the returned release is called. */
export const holdForm = (formId: number) => {
  const { held, release } = hold(formId);
  heldForm = held;
  return release;
};

/** Serves form `formId` with a schema of its own until the next test. */
export const setNextForm = (formId: number, schema: unknown) => {
  nextForm = { id: String(formId), schema };
};

/** Refuses form `formId` until the next test. Returns how often it has been asked for. */
export const refuseForm = (formId: number) => {
  refusedForm = String(formId);
  return () => formRefusals;
};

/** Serves again what `refuseForm` refused. */
export const allowForm = () => {
  refusedForm = null;
};

/** Holds action `actionId`'s details until the returned release is called. */
export const holdActionDetails = (actionId: number) => {
  const { held, release } = hold(actionId);
  heldDetails = held;
  return release;
};

/** Sets the task list's response status until the next test. */
export const setTaskListStatus = (status: number) => {
  taskListStatus = status;
};

/** Holds the submit's response until the returned release is called. */
export const holdSubmit = () => {
  let release = () => {};
  submitHeld = new Promise((resolve) => {
    release = resolve;
  });
  return release;
};

/**
 * Holds the visibility context's response until the returned release is
 * called. It answers that the member has a city.
 */
export const holdVisibilityContext = () => {
  let release = () => {};
  visibilityContextHeld = new Promise((resolve) => {
    release = resolve;
  });
  return release;
};

/** Refuses the visibility context until the next test. */
export const refuseVisibilityContext = () => {
  visibilityContextStatus = 403;
};

export const visibilityContextWasRequested = () => visibilityContextRequested;

/**
 * Serves a draft with these answers from the source's endpoint once the
 * returned release is called, or fails with `status` when one is given.
 */
export const holdDraft = (params: {
  source: DraftSource;
  answers: Record<string, unknown>;
  status?: number;
}) => {
  let release = () => {};
  heldDraft = {
    ...params,
    held: new Promise((resolve) => {
      release = resolve;
    }),
    requested: false,
  };
  return release;
};

export const draftWasRequested = () => heldDraft?.requested ?? false;

/** Sets the task form's schema until the next test. */
export const setServedSchema = (schema: unknown) => {
  servedSchema = schema;
};

export const readingOnlySchema = {
  pages: [taskSchema.pages[0]],
  outputViews: [],
};

export const submissionCount = () => submissions;

/** localStorage keys other than the flow's own resume position. */
export const storedDraftKeys = () =>
  Array.from({ length: window.localStorage.length }, (_, i) =>
    window.localStorage.key(i),
  ).filter((key) => !key?.startsWith("taskflow-step:"));
