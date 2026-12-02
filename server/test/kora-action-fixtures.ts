import { ActionActivityType } from "@alliance/common/actionActivity";
import type { ActionTaskKind } from "@alliance/common/actionTask";
import { milliseconds } from "date-fns";
import { ActionActivity } from "src/actions/entities/action-activity.entity";
import {
  ActionEvent,
  ActionStatus,
} from "src/actions/entities/action-event.entity";
import { Action, VisibilityMode } from "src/actions/entities/action.entity";
import { KoraBatchService } from "src/kora/kora-batch.service";
import request from "supertest";
import type { TestContext } from "./e2e-test-utils";
import {
  koraConversation,
  koraConversationsFile,
  koraExport,
} from "./kora-conversations";
import { koraAdminActor, koraClosesAt, ORIGIN } from "./kora-fixtures";

/** Live Kora review actions, uploads and a member who rates conversations, for the test user of `context()`. */
export function koraActionFixtures(context: () => TestContext) {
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

  const upload = async (params: {
    prefix: string;
    count: number;
    seconds: number;
    /** KORA risk ids, by conversation; academic dishonesty for every one when left out. */
    riskIds?: string[];
  }) => {
    const uploaded = await context()
      .app.get(KoraBatchService)
      .upload({
        transcriptsText: koraConversationsFile(
          ...Array.from({ length: params.count }, (_, i) =>
            koraConversation(`${params.prefix}${i + 1}`, {
              estimated_completion_time: params.seconds,
              ...(params.riskIds && { risk_id: params.riskIds[i] }),
            }),
          ),
        ),
        reviewsPerTranscript: 1,
        closesAt: koraClosesAt(),
        actor: koraAdminActor(context()),
      });
    if (!uploaded.ok) throw new Error(JSON.stringify(uploaded.error));
    return uploaded.value.batch;
  };
  /** Two conversations of 7½ estimated minutes, which an action's 15 minutes holds exactly. */
  const uploadTwo = (prefix = "A") =>
    upload({ prefix, count: 2, seconds: 450 });
  const member = () =>
    request
      .agent(context().app.getHttpServer())
      .set("Authorization", `Bearer ${context().accessToken}`)
      .set("Origin", ORIGIN);
  /** Rates up to `count` conversations the assignment gives, asking for each next one as the tool does, so asking past the last finishes it. */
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

  return {
    liveAction,
    completed,
    upload,
    uploadTwo,
    member,
    rate,
    eventuallyCompleted,
  };
}
