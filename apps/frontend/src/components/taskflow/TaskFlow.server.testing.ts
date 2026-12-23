import type { ActionDto, SubmitFormDto } from "@alliance/shared/client";
import {
  makeAction,
  makeFormResponse,
  makeViewer,
} from "@alliance/shared/lib/testFixtures";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { z } from "zod";
import { testAuthUser } from "../../stories/testData";
import { stubTasksHomePreview } from "./TasksHomePreview.testing";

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
export const readingOnlySchema = {
  pages: [taskSchema.pages[0]],
  outputViews: [],
};

export const SHARE_LINK = "https://alliance.example/s/abc";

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
let savedDrafts: unknown[] = [];
let shareLinkHeld = Promise.resolve();
let submitHeld = Promise.resolve();
let withdrawal = { held: Promise.resolve(), status: 500 };
let visibilityContextHeld = Promise.resolve();
let visibilityContextRequested = false;
let visibilityContextStatus = 200;
export enum DraftSource {
  OtherDevice = "another device",
  Guest = "a guest visit",
}
let heldDraft: {
  source: DraftSource;
  formId?: number;
  answers: Record<string, unknown>;
  pageIndex?: number;
  status?: number;
  held: Promise<void>;
  requested: boolean;
} | null = null;

const serveHeldDraft = async ({
  source,
  formId,
  draft,
}: {
  source: DraftSource;
  formId: string;
  draft: (answers: Record<string, unknown>) => unknown;
}) => {
  if (
    heldDraft?.source !== source ||
    String(heldDraft.formId ?? formId) !== formId
  ) {
    return Response.json({});
  }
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

let historyHeld = Promise.resolve();
let historyStatus = 200;
let validatorHeld = Promise.resolve();
let locationHeld = Promise.resolve();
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
      "GET /tasks/draft/:id": ({ params }) =>
        serveHeldDraft({
          source: DraftSource.Guest,
          formId: params.id,
          draft: (answers) => makeFormResponse({ answers }),
        }),
      "GET /tasks/formDraft/:id": ({ params }) =>
        serveHeldDraft({
          source: DraftSource.OtherDevice,
          formId: params.id,
          draft: (answers) => ({
            formId: Number(params.id),
            actionId:
              servedTasks.find(
                ({ taskFormId }) => String(taskFormId) === params.id,
              )?.id ?? serverAction.id,
            formSnapshotId: 3,
            answers,
            publicAnswers: {},
            currentPageIndex: heldDraft?.pageIndex ?? 0,
            updatedAt: "2026-10-25T00:00:00.000Z",
          }),
        }),
      "PUT /tasks/formDraft/:id": async ({ request }) => {
        savedDrafts.push(await request.json());
        return draftSaveStatus === 200
          ? Response.json({ updatedAt: "2026-10-26T00:00:00.000Z" })
          : Response.json({ message: "nope" }, { status: draftSaveStatus });
      },
      "POST /share-urls/get-share-link": async () => {
        await shareLinkHeld;
        return Response.json({ url: SHARE_LINK }, { status: 201 });
      },
      "POST /tasks/submitForm/:id": async ({ request }) => {
        submissions += 1;
        await submitHeld;
        return submitStatus === 201
          ? Response.json(await savedResponse(request), { status: 201 })
          : Response.json({ message: "nope" }, { status: submitStatus });
      },
      "POST /tasks/optout/:id": async ({ request }) => {
        const { held, status } = withdrawal;
        await held;
        if (status === 201) {
          const { actionId } = await request.json();
          const recorded = (task: ActionDto) =>
            task.id === actionId
              ? { ...task, viewer: makeViewer({ relation: "withdrawn" }) }
              : task;
          serverAction = recorded(serverAction);
          servedTasks = servedTasks.map(recorded);
        }
        return Response.json({}, { status });
      },
      "POST /tasks/submitPublicForm/:id": async ({ request }) => {
        submissions += 1;
        return Response.json(await savedResponse(request), { status: 201 });
      },
      "GET /tasks/myResponseHistory/:id": async () => {
        await historyHeld;
        return Response.json(
          historyStatus === 200
            ? { schema: { pages: [], outputViews: [] }, responses: [] }
            : { message: "nope" },
          { status: historyStatus },
        );
      },
      "GET /tasks/myResponse/:id": async () => {
        await historyHeld;
        return new Response(null, { status: 404 });
      },
      "POST /tasks/runValidator/:id": async () => {
        await validatorHeld;
        return Response.json({ isValid: false }, { status: 201 });
      },
      "GET /user/mylocation": async () => {
        await locationHeld;
        return Response.json({ city: null });
      },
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
    savedDrafts = [];
    shareLinkHeld = Promise.resolve();
    submitHeld = Promise.resolve();
    withdrawal = { held: Promise.resolve(), status: 500 };
    taskListHeld = Promise.resolve();
    heldForm = null;
    nextForm = null;
    refusedForm = null;
    formRefusals = 0;
    heldDetails = null;
    historyHeld = Promise.resolve();
    historyStatus = 200;
    validatorHeld = Promise.resolve();
    locationHeld = Promise.resolve();
    taskListStatus = 200;
    visibilityContextHeld = Promise.resolve();
    visibilityContextRequested = false;
    visibilityContextStatus = 200;
    heldDraft = null;
  });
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

/** Every draft body saved since the test began. */
export const draftSaves = () => savedDrafts;

/** Holds withdrawals until the returned release is called, then answers them with `status`. */
export const holdWithdrawal = (status: number) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  withdrawal = { held, status };
  return release;
};

/** Holds share links until the returned release is called. */
export const holdShareLink = () => {
  let release = () => {};
  shareLinkHeld = new Promise((resolve) => {
    release = resolve;
  });
  return release;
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

/** Holds the member's answers to other forms until the returned release is called. */
export const holdSourceAnswers = () => {
  let release = () => {};
  historyHeld = new Promise((resolve) => {
    release = resolve;
  });
  return release;
};

/** Sets the status of the member's answer histories until the next test. */
export const setHistoryStatus = (status: number) => {
  historyStatus = status;
};

/** Holds validator runs, which all fail the member, until the returned release is called. */
export const holdValidators = () => {
  let release = () => {};
  validatorHeld = new Promise((resolve) => {
    release = resolve;
  });
  return release;
};

/** Holds the member's city until the returned release is called. */
export const holdMyLocation = () => {
  let release = () => {};
  locationHeld = new Promise((resolve) => {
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
  /** The one form that has it; every form when left out. */
  formId?: number;
  answers: Record<string, unknown>;
  pageIndex?: number;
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

export const submissionCount = () => submissions;
