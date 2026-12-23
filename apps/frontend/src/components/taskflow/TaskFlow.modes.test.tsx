import {
  outputFieldPublicToggle,
  taskFlow,
  taskFlowFallbackTitle,
  withdrawFromAction,
} from "@alliance/shared/lib/copy";
import { makeFormResponse } from "@alliance/shared/lib/testFixtures";
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { testAuthUser } from "../../stories/testData";
import { authValue } from "../../testing/authValue";
import ActionTaskPanelForm from "../ActionTaskPanelForm";
import {
  action,
  DraftSource,
  draftWasRequested,
  holdDraft,
  holdVisibilityContext,
  outputTaskSchema,
  refuseVisibilityContext,
  serveTaskFlow,
  setServedSchema,
  submissionCount,
  taskSchema,
  visibilityContextWasRequested,
} from "./TaskFlow.server.testing";
import {
  CLOSE_TIMEOUT,
  openFirstQuestionScreen,
  renderFlow,
  storedDraftKeys,
  submitFlow,
} from "./TaskFlow.testing";

declare const happyDOM: { setURL: (url: string) => void };

serveTaskFlow();

const cityPageSchema = {
  ...taskSchema,
  pages: [
    ...taskSchema.pages,
    {
      id: "p4",
      visibleIfFormula: {
        conditions: { c1: { kind: "userHasCity", userHasCity: true } },
        formula: "c1",
      },
      fields: [
        {
          id: "h3",
          type: "display",
          kind: "header",
          text: "Tell us about your city",
        },
      ],
    },
  ],
};

it("shows a live task's begin button, in place of a spinner, only once its outline of distinct page headers is ready above it", async () => {
  setServedSchema(cityPageSchema);
  const release = holdVisibilityContext();
  renderFlow();
  await waitFor(() => expect(visibilityContextWasRequested()).toBe(true));
  expect(screen.queryByRole("button", { name: taskFlow.begin })).toBeNull();
  expect(screen.getByRole("status", { name: "Loading..." })).toBeTruthy();
  release();
  const begin = await screen.findByRole("button", { name: taskFlow.begin });
  expect(screen.queryByRole("status", { name: "Loading..." })).toBeNull();
  const outline = screen.getByRole("group", { name: taskFlow.outline });
  expect(
    outline.compareDocumentPosition(begin) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(
    within(outline)
      .getAllByRole("listitem")
      .map((item) => item.textContent),
  ).toEqual(["Rate the chatbot", "Tell us about your city"]);
});

it.each(Object.values(DraftSource))(
  "shows a live task's outline and begin button only once a draft from %s is restored",
  async (source) => {
    setServedSchema({
      ...taskSchema,
      pages: [
        ...taskSchema.pages,
        {
          id: "p4",
          visibleIfFormula: {
            conditions: { c1: { kind: "equals", when: "b", equals: "yes" } },
            formula: "c1",
          },
          fields: [
            { id: "h4", type: "display", kind: "header", text: "Follow-up" },
          ],
        },
      ],
    });
    const release = holdDraft({ source, answers: { a: "fine", b: "yes" } });
    renderFlow();
    await waitFor(() => expect(draftWasRequested()).toBe(true));
    // Lets every other request the card waits on land.
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(screen.queryByRole("button", { name: taskFlow.begin })).toBeNull();
    expect(screen.getByRole("status", { name: "Loading..." })).toBeTruthy();
    release();
    await screen.findByRole("button", { name: taskFlow.begin });
    expect(
      within(screen.getByRole("group", { name: taskFlow.outline }))
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Rate the chatbot", "Follow-up"]);
  },
);

it("loads a live task's other inputs alongside a guest draft rather than after it", async () => {
  setServedSchema(cityPageSchema);
  const release = holdDraft({ source: DraftSource.Guest, answers: {} });
  renderFlow();
  await waitFor(() => expect(visibilityContextWasRequested()).toBe(true));
  expect(draftWasRequested()).toBe(true);
  expect(screen.queryByRole("button", { name: taskFlow.begin })).toBeNull();
  release();
  await screen.findByRole("button", { name: taskFlow.begin });
});

it("shows a live task's begin button without an outline when its guest draft fails to load", async () => {
  holdDraft({ source: DraftSource.Guest, answers: {}, status: 503 })();
  renderFlow();
  await screen.findByRole("button", { name: taskFlow.begin });
  expect(screen.queryByRole("group", { name: taskFlow.outline })).toBeNull();
});

it("shows a live task's begin and withdraw controls without an outline when its visibility context fails", async () => {
  setServedSchema(cityPageSchema);
  refuseVisibilityContext();
  renderFlow({
    page: (
      <ActionTaskPanelForm
        taskFormId={9}
        onCompleteAction={() => {}}
        onAbandonAction={async () => true}
        onFormStarted={() => {}}
        onDeadlinePassed={() => {}}
        action={action}
      />
    ),
  });
  await screen.findByRole("button", { name: taskFlow.begin });
  expect(screen.getByRole("button", { name: withdrawFromAction })).toBeTruthy();
  expect(screen.queryByRole("group", { name: taskFlow.outline })).toBeNull();
});

it("runs a staff preview through to the completion card, with its answers, without submitting or storing a draft", async () => {
  setServedSchema(outputTaskSchema);
  renderFlow({
    page: (
      <ActionTaskPanelForm
        taskFormId={9}
        onCompleteAction={null}
        onFormStarted={() => {}}
        onDeadlinePassed={() => {}}
        preview
        action={action}
      />
    ),
  });
  await openFirstQuestionScreen();
  expect(screen.queryByText(taskFlow.progressSaved)).toBeNull();
  fireEvent.change(screen.getByRole("textbox", { name: /First impression/ }), {
    target: { value: "Helpful" },
  });
  fireEvent.click(screen.getByRole("button", { name: taskFlow.next }));
  fireEvent.click(await screen.findByRole("button", { name: taskFlow.submit }));

  expect(
    await screen.findByRole("heading", { name: taskFlow.complete }),
  ).toBeTruthy();
  expect(screen.getByText(testAuthUser.name)).toBeTruthy();
  expect(screen.getByDisplayValue("Helpful")).toBeTruthy();
  expect(submissionCount()).toBe(0);
  expect(storedDraftKeys()).toEqual([]);
});

it("walks a task the member can't submit read-only, closing from its last screen", async () => {
  renderFlow({
    page: (
      <ActionTaskPanelForm
        taskFormId={9}
        onCompleteAction={null}
        onAbandonAction={async () => true}
        onFormStarted={() => {}}
        onDeadlinePassed={() => {}}
        disabled
        action={action}
      />
    ),
  });
  const greyView = await screen.findByRole("button", { name: taskFlow.view });
  expect(greyView.className).toContain("bg-zinc-200");
  expect(screen.queryByRole("group", { name: taskFlow.outline })).toBeNull();
  fireEvent.click(greyView);
  await screen.findByRole("heading", { name: taskFlowFallbackTitle.reading });
  expect(screen.queryByRole("button", { name: withdrawFromAction })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: taskFlow.next }));
  await screen.findByRole("heading", { name: "Rate the chatbot" });
  fireEvent.click(screen.getByRole("button", { name: taskFlow.next }));
  fireEvent.click(await screen.findByRole("button", { name: taskFlow.done }));

  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), {
    timeout: CLOSE_TIMEOUT,
  });
  expect(submissionCount()).toBe(0);
});

it("shows a guest the completion card before completing a public task and redirecting, with no one to invite", async () => {
  const startHref = window.location.href;
  happyDOM.setURL("http://localhost/actions/1");
  const onCompleteAction = jest.fn();
  renderFlow({
    auth: authValue(),
    page: (
      <ActionTaskPanelForm
        taskFormId={9}
        onCompleteAction={onCompleteAction}
        onFormStarted={() => {}}
        onDeadlinePassed={() => {}}
        publicAction
        action={action}
      />
    ),
  });
  try {
    await submitFlow();

    expect(submissionCount()).toBe(1);
    expect(onCompleteAction).not.toHaveBeenCalled();
    expect(window.location.pathname).toBe("/actions/1");
    expect(
      screen.queryByRole("link", { name: taskFlow.inviteFriend }),
    ).toBeNull();
    expect(
      screen.getByText(taskFlow.completeUpdate).nextElementSibling,
    ).toBeNull();

    const closes = screen.getAllByRole("button", { name: taskFlow.closeTask });
    expect(closes).toHaveLength(2);
    const [headerClose] = closes;
    fireEvent.click(headerClose);
    await waitFor(() => expect(onCompleteAction).toHaveBeenCalledTimes(1), {
      timeout: CLOSE_TIMEOUT,
    });
    // The guest's hard redirect, not a client-side navigation it could race.
    expect(screen.getByText("at /actions/1 default")).toBeTruthy();
    expect(window.location.pathname).toBe("/actions/completed");
  } finally {
    happyDOM.setURL(startHref);
  }
});

it("shows a guest the random pick they saw while answering on the answers card", async () => {
  const options = Array.from({ length: 50 }, (_, i) => `Pick ${i}`);
  const pickText = (id: string) => ({
    id,
    type: "display",
    kind: "text",
    text: "Your #{pick}",
  });
  const [intro, questions, last] = outputTaskSchema.pages;
  setServedSchema({
    ...outputTaskSchema,
    pages: [
      intro,
      { ...questions, fields: [...questions.fields, pickText("seen")] },
      last,
    ],
    variables: [
      {
        name: "pick",
        inputs: { input1: { kind: "random" } },
        formula: `${JSON.stringify(options)}[input1 % ${options.length}]`,
      },
    ],
    outputViews: [
      {
        type: "default",
        id: "v1",
        blocks: [
          pickText("posted"),
          { id: "b1", fieldId: "a", showLabel: true },
        ],
      },
    ],
  });
  renderFlow({
    auth: authValue(),
    page: (
      <ActionTaskPanelForm
        taskFormId={9}
        onCompleteAction={() => {}}
        onFormStarted={() => {}}
        onDeadlinePassed={() => {}}
        publicAction
        action={action}
      />
    ),
  });
  await openFirstQuestionScreen();
  const seen = screen.getByText(/^Your Pick/).textContent;
  fireEvent.change(screen.getByRole("textbox", { name: /First impression/ }), {
    target: { value: "Helpful" },
  });
  fireEvent.click(
    screen.getByRole("checkbox", {
      name: outputFieldPublicToggle.hidePublicly,
      checked: true,
    }),
  );
  fireEvent.click(screen.getByRole("button", { name: taskFlow.next }));
  fireEvent.click(await screen.findByRole("button", { name: taskFlow.submit }));
  await screen.findByRole("heading", { name: taskFlow.complete });

  expect(screen.getByText(/^Your Pick/).textContent).toBe(seen);
});

it("offers a referred guest signup in place of an invite, completing the task on the way", async () => {
  const onSubmitted = jest.fn();
  renderFlow({
    auth: authValue(),
    page: (
      <ActionTaskPanelForm
        taskFormId={9}
        onCompleteAction={() => {}}
        onFormStarted={() => {}}
        onDeadlinePassed={() => {}}
        publicAction
        redirectOnComplete={false}
        onSubmitted={onSubmitted}
        signupHref="/signup?ref=abc"
        action={action}
      />
    ),
  });
  await submitFlow();
  expect(
    screen.queryByRole("link", { name: taskFlow.inviteFriend }),
  ).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: taskFlow.joinAlliance }));

  expect(await screen.findByText("Signup")).toBeTruthy();
  expect(onSubmitted).toHaveBeenCalledTimes(1);
});

it("offers a guest on a public task no withdraw", async () => {
  renderFlow({
    auth: authValue(),
    page: (
      <ActionTaskPanelForm
        taskFormId={9}
        onCompleteAction={() => {}}
        onAbandonAction={async () => true}
        onFormStarted={() => {}}
        onDeadlinePassed={() => {}}
        publicAction
        action={action}
      />
    ),
  });
  fireEvent.click(await screen.findByRole("button", { name: taskFlow.begin }));
  await screen.findByRole("heading", { name: taskFlowFallbackTitle.reading });
  expect(screen.queryByRole("button", { name: withdrawFromAction })).toBeNull();
});

it("opens a submitted response read-only, with the member's answers, ending on the settled completion screen", async () => {
  renderFlow({
    page: (
      <ActionTaskPanelForm
        taskFormId={9}
        onCompleteAction={() => {}}
        onFormStarted={() => {}}
        onDeadlinePassed={() => {}}
        formResponse={makeFormResponse({
          formId: 9,
          formSnapshotId: 3,
          schemaSnapshot: taskSchema,
          answers: { a: "Helpful" },
          publicAnswers: { a: true },
        })}
        action={action}
      />
    ),
  });
  fireEvent.click(await screen.findByRole("button", { name: taskFlow.view }));
  await screen.findByRole("heading", { name: taskFlowFallbackTitle.reading });
  fireEvent.click(screen.getByRole("button", { name: taskFlow.next }));
  await screen.findByRole("heading", { name: "Rate the chatbot" });

  expect(screen.getByDisplayValue("Helpful")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: taskFlow.next }));
  fireEvent.click(await screen.findByRole("button", { name: taskFlow.done }));
  const title = await screen.findByRole("heading", { name: taskFlow.complete });
  expect(title.className).toContain("text-green");
  expect(submissionCount()).toBe(0);
});

it("shows a submitted task's answers card under its View task button", async () => {
  const completedAt = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  renderFlow({
    auth: authValue({
      user: { ...testAuthUser, customCityString: "Near the bay" },
    }),
    page: (
      <ActionTaskPanelForm
        taskFormId={9}
        onCompleteAction={() => {}}
        onFormStarted={() => {}}
        onDeadlinePassed={() => {}}
        formResponse={makeFormResponse({
          formId: 9,
          formSnapshotId: 3,
          createdAt: completedAt,
          schemaSnapshot: outputTaskSchema,
          answers: { a: "Helpful" },
          publicAnswers: { a: true },
        })}
        action={action}
      />
    ),
  });

  const view = await screen.findByRole("button", { name: taskFlow.view });
  const name = await screen.findByText(testAuthUser.name);
  const finished = screen.getByText("2 hours ago");
  expect(
    view.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(finished.className).toContain("text-[11pt]");
  expect(finished.className).toContain("text-zinc-500");
  expect(screen.queryByText("Near the bay")).toBeNull();
});

it("resolves a random-backed variable in the answers card it shows", async () => {
  renderFlow({
    page: (
      <ActionTaskPanelForm
        taskFormId={9}
        onCompleteAction={() => {}}
        onFormStarted={() => {}}
        onDeadlinePassed={() => {}}
        formResponse={makeFormResponse({
          formId: 9,
          formSnapshotId: 3,
          schemaSnapshot: {
            ...outputTaskSchema,
            variables: [
              {
                name: "pick",
                inputs: { input1: { kind: "random" } },
                formula: '["Red"][input1 % 1]',
              },
            ],
            outputViews: [
              {
                type: "default",
                id: "v1",
                blocks: [
                  {
                    id: "b1",
                    type: "display",
                    kind: "text",
                    text: "Your pick: #{pick}",
                  },
                ],
              },
            ],
          },
          answers: { a: "Helpful" },
          publicAnswers: { a: true },
        })}
        action={action}
      />
    ),
  });

  expect(await screen.findByText("Your pick: Red")).toBeTruthy();
});
