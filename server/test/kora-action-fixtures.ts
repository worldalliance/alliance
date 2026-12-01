import { ActionActivityType } from "@alliance/common/actionActivity";
import type { ActionTaskKind } from "@alliance/common/actionTask";
import { milliseconds } from "date-fns";
import { ActionActivity } from "src/actions/entities/action-activity.entity";
import {
  ActionEvent,
  ActionStatus,
} from "src/actions/entities/action-event.entity";
import { Action, VisibilityMode } from "src/actions/entities/action.entity";
import request from "supertest";
import type { TestContext } from "./e2e-test-utils";
import { koraExport } from "./kora-conversations";
import { ORIGIN } from "./kora-fixtures";

/** A live Kora review action and the test member's requests against it. */
export function koraActionClient(context: () => TestContext) {
  const liveAction = async (name: string, taskKind: ActionTaskKind) => {
    const action = await context()
      .dataSource.getRepository(Action)
      .save({
        name,
        category: [],
        body: "Body",
        shortDescription: name,
        visibilityMode: VisibilityMode.Public,
        cohortExpression: { type: "Tag", tagId: context().defaultTag.id },
        taskKind,
      });
    await context()
      .dataSource.getRepository(ActionEvent)
      .save({
        title: `${name} launch`,
        description: "Live",
        newStatus: ActionStatus.MemberAction,
        date: new Date(Date.now() - milliseconds({ seconds: 1 })),
        action,
      });
    return action;
  };

  const completed = (actionId: number) =>
    context().dataSource.getRepository(ActionActivity).existsBy({
      actionId,
      userId: context().testUserId,
      type: ActionActivityType.USER_COMPLETED,
    });

  const member = () =>
    request
      .agent(context().app.getHttpServer())
      .set("Authorization", `Bearer ${context().accessToken}`)
      .set("Origin", ORIGIN);

  /** Rates the first `count` conversations the assignment gives, asking for each next one as the tool does. */
  const rate = async (
    agent: ReturnType<typeof member>,
    count: number,
    statePath = "/kora/review",
  ) => {
    const state = (await agent.get(statePath).expect(200)).body;
    const id: string = state.assignment.id;
    const transcripts: {
      transcript: { transcriptId: string; category: string };
      contentHash: string;
    }[] = [...state.assignment.transcripts];
    const send = () =>
      agent
        .put(`/kora/review/assignments/${id}/export`)
        .send({
          export: koraExport({
            reviewerId: state.reviewerId,
            assignmentId: id,
            transcripts,
            done: transcripts.map((t) => t.transcript.transcriptId),
          }),
        })
        .expect(200);
    await send();
    while (transcripts.length < count) {
      const { next } = (
        await agent.post(`/kora/review/assignments/${id}/next`).expect(200)
      ).body;
      if (!next) return id;
      transcripts.push(next);
      await send();
    }
    return id;
  };

  const eventuallyCompleted = async (actionId: number) => {
    for (let i = 0; i < 50 && !(await completed(actionId)); i++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    return completed(actionId);
  };

  const reviewPath = (actionId: number) => `/actions/${actionId}/kora-review`;
  const settle = () => new Promise((resolve) => setTimeout(resolve, 200));

  return {
    liveAction,
    completed,
    member,
    rate,
    eventuallyCompleted,
    reviewPath,
    settle,
  };
}
