import { ActionActivityType } from "@alliance/common/actionActivity";
import { ActionTaskKind } from "@alliance/common/actionTask";
import { KoraProjectStatus, KoraReviewPhase } from "@alliance/common/kora";
import { milliseconds } from "date-fns";
import { ActionActivity } from "src/actions/entities/action-activity.entity";
import { Action, VisibilityMode } from "src/actions/entities/action.entity";
import { KoraAssignment } from "src/kora/entities/kora-assignment.entity";
import { KoraBatch } from "src/kora/entities/kora-batch.entity";
import { KoraReviewer } from "src/kora/entities/kora-reviewer.entity";
import { KoraBatchActionsService } from "src/kora/kora-batch-actions.service";
import { KoraBatchService } from "src/kora/kora-batch.service";
import { KoraModule } from "src/kora/kora.module";
import request from "supertest";
import {
  closeTestApp,
  createTestApp,
  type TestContext,
} from "./e2e-test-utils";
import { koraActionFixtures } from "./kora-action-fixtures";
import {
  koraConversation,
  koraConversationsFile,
  koraExport,
} from "./kora-conversations";
import {
  koraAdminActor,
  koraClosesAt,
  ORIGIN,
  setKoraProjectStatus,
} from "./kora-fixtures";

describe("Kora review actions (e2e)", () => {
  let ctx: TestContext;

  const {
    liveAction,
    completed,
    upload,
    uploadTwo,
    member,
    rate,
    eventuallyCompleted,
  } = koraActionFixtures(() => ctx);

  beforeAll(async () => {
    ctx = await createTestApp([KoraModule]);
  }, 50000);

  beforeEach(async () => {
    await ctx.dataSource.getRepository(KoraReviewer).deleteAll();
    await ctx.dataSource.getRepository(KoraBatch).deleteAll();
    await setKoraProjectStatus(ctx, KoraProjectStatus.Active);
  });

  afterAll(async () => {
    await closeTestApp(ctx.app);
  });

  const reviewPath = (actionId: number) => `/actions/${actionId}/kora-review`;
  const settle = () => new Promise((resolve) => setTimeout(resolve, 200));

  it("completes only the action whose assignment the member finished", async () => {
    await uploadTwo();
    const kora = await liveAction(
      "First Kora review",
      ActionTaskKind.KoraReview,
    );
    const later = await liveAction(
      "Second Kora review",
      ActionTaskKind.KoraReview,
    );
    await rate(member(), 3, reviewPath(kora.id));

    expect(await eventuallyCompleted(kora.id)).toBe(true);
    await settle();
    expect(await completed(later.id)).toBe(false);
  });

  it("refuses to start the review for an author who only previews the draft", async () => {
    await uploadTwo();
    const draft = await ctx.dataSource.getRepository(Action).save({
      name: "Draft Kora review",
      category: [],
      body: "Body",
      shortDescription: "Draft",
      visibilityMode: VisibilityMode.ParticipatingGroups,
      cohortExpression: { type: "Tag", tagId: ctx.defaultTag.id },
      taskKind: ActionTaskKind.KoraReview,
      authors: [{ id: ctx.testUserId }],
    });

    await member().get(`/actions/slug/${draft.id}`).expect(200);
    await member().get(reviewPath(draft.id)).expect(403);
    expect(
      await ctx.dataSource
        .getRepository(KoraAssignment)
        .countBy({ actionId: draft.id }),
    ).toBe(0);
  });

  it("tells a card whether the member's review has started, without starting it", async () => {
    await uploadTwo();
    const kora = await liveAction("Kora review", ActionTaskKind.KoraReview);
    const other = await liveAction("Another one", ActionTaskKind.KoraReview);
    const started = async (actionId: number) =>
      (
        await member()
          .get(`${reviewPath(actionId)}/progress`)
          .expect(200)
      ).body.started;

    expect(await started(kora.id)).toBe(false);
    expect(await started(kora.id)).toBe(false);
    await member().get(reviewPath(kora.id)).expect(200);
    expect(await started(kora.id)).toBe(true);
    expect(await started(other.id)).toBe(false);

    const assignments = ctx.dataSource.getRepository(KoraAssignment);
    const { id, closesAt } = await assignments.findOneByOrFail({
      actionId: kora.id,
    });
    await assignments.update({ id }, { closesAt: new Date(0) });
    expect(await started(kora.id)).toBe(false);
    await assignments.update({ id }, { closesAt });

    await rate(member(), 3, reviewPath(kora.id));
    expect(await started(kora.id)).toBe(false);
    await request(ctx.app.getHttpServer())
      .get(`${reviewPath(kora.id)}/progress`)
      .expect(401);
  });

  it("offers a member more once their action is done, while some is left, as an extra assignment that completes no action", async () => {
    await upload({ prefix: "A", count: 3, seconds: 360 });
    const kora = await liveAction("Kora review", ActionTaskKind.KoraReview);
    const later = await liveAction("Later review", ActionTaskKind.KoraReview);
    const agent = member();
    const moreAvailable = async () =>
      (await agent.get(`${reviewPath(kora.id)}/progress`).expect(200)).body
        .moreAvailable;
    const more = async () =>
      (await agent.post("/kora/review/more").expect(200)).body;

    expect(await moreAvailable()).toBe(false);
    expect((await more()).phase).toBe(KoraReviewPhase.NoneLeft);
    await rate(agent, 3, reviewPath(kora.id));
    expect(await eventuallyCompleted(kora.id)).toBe(true);
    expect(await moreAvailable()).toBe(true);
    expect((await agent.get("/kora/review").expect(200)).body.phase).toBe(
      KoraReviewPhase.NoneLeft,
    );

    const extra = await more();
    expect(extra.phase).toBe(KoraReviewPhase.Reviewing);
    expect(extra.assignment.extra).toBe(true);
    await rate(agent, 2, "/kora/review");
    const after = (await agent.get("/kora/review").expect(200)).body;
    expect(after.phase).toBe(KoraReviewPhase.NoneLeft);
    expect(after.extraReviews).toBe(1);
    expect(await moreAvailable()).toBe(false);
    await settle();
    expect(await completed(later.id)).toBe(false);
  });

  it("shows form content by whether the member finished reviewing any transcript, the task done or not", async () => {
    await uploadTwo();
    const kora = await liveAction("Kora review", ActionTaskKind.KoraReview);
    const agent = member();
    const reviewed = async () =>
      (await agent.get("/user/myvisibilitycontext").expect(200)).body
        .reviewedKoraTranscript;

    await agent.get(reviewPath(kora.id)).expect(200);
    expect(await reviewed()).toBe(false);
    await rate(agent, 1, reviewPath(kora.id));
    expect(await reviewed()).toBe(true);
    await settle();
    expect(await completed(kora.id)).toBe(false);

    const other = await request(ctx.app.getHttpServer())
      .get(`/user/${ctx.adminUserId}/visibilitycontext`)
      .set("Authorization", `Bearer ${ctx.adminAccessToken}`)
      .expect(200);
    expect(other.body.reviewedKoraTranscript).toBe(false);
    await ctx.dataSource
      .getRepository(KoraAssignment)
      .softDelete({ actionId: kora.id });
    expect(await reviewed()).toBe(false);
  });

  it("resumes the action's own assignment on a later visit", async () => {
    await uploadTwo();
    const kora = await liveAction(
      "Review chatbot transcripts",
      ActionTaskKind.KoraReview,
    );
    const first = (await member().get(reviewPath(kora.id)).expect(200)).body;
    const again = (await member().get(reviewPath(kora.id)).expect(200)).body;

    expect(first.assignment.extra).toBe(false);
    expect(again.assignment.id).toBe(first.assignment.id);
  });

  it("gives the action's assignment conversations until 12 estimated minutes are full", async () => {
    await upload({ prefix: "A", count: 3, seconds: 360 });
    const kora = await liveAction(
      "Review chatbot transcripts",
      ActionTaskKind.KoraReview,
    );
    const agent = member();
    const state = (await agent.get(reviewPath(kora.id)).expect(200)).body;
    expect(state.assignment.budgetSeconds).toBe(720);

    const id = await rate(agent, 3, reviewPath(kora.id));

    const held = await ctx.dataSource
      .getRepository(KoraAssignment)
      .findOneOrFail({ where: { id } });
    expect(held.completedAt).not.toBeNull();
    expect(await eventuallyCompleted(kora.id)).toBe(true);
    await agent.post(`/kora/review/assignments/${id}/stop`).expect(400);
  });

  it("skips a conversation too long for the time left for one that fits", async () => {
    await ctx.app.get(KoraBatchService).upload({
      transcriptsText: koraConversationsFile(
        koraConversation("FIRST", { estimated_completion_time: 480 }),
        koraConversation("LONG", { estimated_completion_time: 320 }),
        koraConversation("SHORT", { estimated_completion_time: 240 }),
      ),
      reviewsPerTranscript: 1,
      closesAt: koraClosesAt(),
      actor: koraAdminActor(ctx),
    });
    const kora = await liveAction("Kora review", ActionTaskKind.KoraReview);
    const id = await rate(member(), 3, reviewPath(kora.id));

    const given: string[] = (
      await ctx.dataSource.query(
        `SELECT "transcriptId" FROM "kora_assignment_transcript" WHERE "assignmentId" = $1`,
        [id],
      )
    ).map((r: { transcriptId: string }) => r.transcriptId);
    // Whichever comes first, a second fits and a third doesn't, and FIRST and LONG together exceed 720.
    expect(given).toHaveLength(2);
    expect(given).not.toEqual(expect.arrayContaining(["FIRST", "LONG"]));
    expect(await eventuallyCompleted(kora.id)).toBe(true);
  });

  it("takes a skipped conversation out of the budget and the reviewed counts", async () => {
    const fear = "fear_trauma_and_distress";
    await upload({ prefix: "F", count: 1, seconds: 480, riskIds: [fear] });
    const kora = await liveAction("Kora review", ActionTaskKind.KoraReview);
    const agent = member();
    const state = (await agent.get(reviewPath(kora.id)).expect(200)).body;
    await upload({ prefix: "S", count: 4, seconds: 240 });
    const id: string = state.assignment.id;
    const transcripts = [...state.assignment.transcripts];
    const skipped = transcripts[0].transcript.transcriptId;
    const send = () =>
      agent
        .put(`/kora/review/assignments/${id}/export`)
        .send({
          export: {
            ...koraExport({
              reviewerId: state.reviewerId,
              assignmentId: id,
              transcripts,
              done: transcripts.slice(1).map((t) => t.transcript.transcriptId),
              optedOut: [skipped],
            }),
            optOutCategories: [fear],
          },
        })
        .expect(200);
    await send();
    for (;;) {
      const { next } = (
        await agent.post(`/kora/review/assignments/${id}/next`).expect(200)
      ).body;
      if (!next) break;
      transcripts.push(next);
      await send();
    }

    expect(transcripts.map((t) => t.transcript.transcriptId)).toHaveLength(4);
    const home = (await agent.get("/kora/review/home").expect(200)).body;
    expect(home.totalRanked).toBe(3);
    expect(home.userBatches.at(-1).progress).toBe(3);
    expect(await eventuallyCompleted(kora.id)).toBe(true);
  });

  it("gives an action a first conversation longer than its 12 minutes, and no more", async () => {
    await upload({ prefix: "L", count: 2, seconds: 1200 });
    const kora = await liveAction("Kora review", ActionTaskKind.KoraReview);
    const id = await rate(member(), 2, reviewPath(kora.id));

    const count = await ctx.dataSource.query(
      `SELECT COUNT(*)::int AS n FROM "kora_assignment_transcript" WHERE "assignmentId" = $1`,
      [id],
    );
    expect(count[0].n).toBe(1);
    expect(await eventuallyCompleted(kora.id)).toBe(true);
  });

  it("caps reported active time by the time since the last report", async () => {
    await uploadTwo();
    const kora = await liveAction(
      "Review chatbot transcripts",
      ActionTaskKind.KoraReview,
    );
    const agent = member();
    const id: string = (await agent.get(reviewPath(kora.id)).expect(200)).body
      .assignment.id;
    const report = (seconds: number) =>
      agent
        .post(`/kora/review/assignments/${id}/active-time`)
        .send({ seconds });

    await report(30).expect(204);
    await report(30).expect(204);
    await report(61).expect(400);

    const stored = await ctx.dataSource
      .getRepository(KoraAssignment)
      .findOneByOrFail({ id });
    expect(stored.activeSeconds).toBeGreaterThanOrEqual(30);
    expect(stored.activeSeconds).toBeLessThan(40);
  });

  it("completes the action when there is nothing to review", async () => {
    const kora = await liveAction(
      "Review chatbot transcripts",
      ActionTaskKind.KoraReview,
    );
    const state = (await member().get(reviewPath(kora.id)).expect(200)).body;

    expect(state.phase).toBe(KoraReviewPhase.NoneLeft);
    expect(await completed(kora.id)).toBe(true);
    await member().get(reviewPath(kora.id)).expect(200);
  });

  it("tells the member's client the action is a Kora review", async () => {
    const kora = await liveAction(
      "Review chatbot transcripts",
      ActionTaskKind.KoraReview,
    );
    const { body } = await member().get(`/actions/slug/${kora.id}`).expect(200);
    expect(body.taskKind).toBe(ActionTaskKind.KoraReview);
  });

  it("refuses a form action", async () => {
    const form = await liveAction("Some form action", ActionTaskKind.Form);
    await member().get(reviewPath(form.id)).expect(404);
  });

  const withdrawn = (actionId: number) =>
    ctx.dataSource.getRepository(ActionActivity).existsBy({
      actionId,
      userId: ctx.testUserId,
      type: ActionActivityType.USER_WONT_COMPLETE,
    });
  const withdraw = (actionId: number, reason = "") =>
    member()
      .post(`${reviewPath(actionId)}/withdraw`)
      .send({ reason, outOfTime: reason === "", isMoral: false });

  it("withdraws a member who hasn't started, and won't open the review after", async () => {
    await uploadTwo();
    const kora = await liveAction("Kora review", ActionTaskKind.KoraReview);

    await withdraw(kora.id).expect(201);

    expect(await withdrawn(kora.id)).toBe(true);
    await member().get(reviewPath(kora.id)).expect(403);
    await withdraw(kora.id).expect(400);
  });

  it("keeps a withdrawn member's ratings without completing the action when a review left open finishes", async () => {
    await upload({ prefix: "A", count: 1, seconds: 720 });
    const kora = await liveAction("Kora review", ActionTaskKind.KoraReview);
    const agent = member();
    const state = (await agent.get(reviewPath(kora.id)).expect(200)).body;
    const id: string = state.assignment.id;
    await withdraw(kora.id).expect(201);

    await agent
      .put(`/kora/review/assignments/${id}/export`)
      .send({
        export: koraExport({
          reviewerId: state.reviewerId,
          assignmentId: id,
          transcripts: state.assignment.transcripts,
          done: [state.assignment.transcripts[0].transcript.transcriptId],
        }),
      })
      .expect(200);
    const { next } = (
      await agent.post(`/kora/review/assignments/${id}/next`).expect(200)
    ).body;

    expect(next).toBeNull();
    const finished = await ctx.dataSource
      .getRepository(KoraAssignment)
      .findOneOrFail({ where: { id } });
    expect(finished.completedAt).not.toBeNull();
    await settle();
    expect(await completed(kora.id)).toBe(false);
    expect(await withdrawn(kora.id)).toBe(true);
  });

  it("refuses a withdrawal from a completed action, one without a required reason, and one from a form action", async () => {
    await uploadTwo();
    const kora = await liveAction("Kora review", ActionTaskKind.KoraReview);
    await member()
      .post(`${reviewPath(kora.id)}/withdraw`)
      .send({ reason: " ", outOfTime: false, isMoral: true })
      .expect(400);
    await rate(member(), 3, reviewPath(kora.id));
    expect(await eventuallyCompleted(kora.id)).toBe(true);
    await withdraw(kora.id).expect(400);
    expect(await withdrawn(kora.id)).toBe(false);

    const form = await liveAction("Some form action", ActionTaskKind.Form);
    await withdraw(form.id).expect(404);
  });

  it("completes the action when, after a retire, nothing is left to give", async () => {
    const batch = await uploadTwo();
    const kora = await liveAction(
      "Review chatbot transcripts",
      ActionTaskKind.KoraReview,
    );
    const id = await rate(member(), 1, reviewPath(kora.id));
    expect(await completed(kora.id)).toBe(false);

    const retired = await ctx.app
      .get(KoraBatchActionsService)
      .retire({ batchId: batch.id, actor: koraAdminActor(ctx) });
    expect(retired.ok).toBe(true);
    await member().post(`/kora/review/assignments/${id}/next`).expect(200);

    expect(await eventuallyCompleted(kora.id)).toBe(true);
  });

  it("completes the action on the next visit when a retire empties an assignment never rated", async () => {
    const batch = await uploadTwo();
    const kora = await liveAction(
      "Review chatbot transcripts",
      ActionTaskKind.KoraReview,
    );
    const id: string = (await member().get(reviewPath(kora.id)).expect(200))
      .body.assignment.id;

    await ctx.app
      .get(KoraBatchActionsService)
      .retire({ batchId: batch.id, actor: koraAdminActor(ctx) });
    await member().post(`/kora/review/assignments/${id}/next`).expect(200);
    await settle();
    expect(await completed(kora.id)).toBe(false);

    const state = (await member().get(reviewPath(kora.id)).expect(200)).body;
    expect(state.phase).toBe(KoraReviewPhase.NoneLeft);
    expect(await completed(kora.id)).toBe(true);
  });

  it("starts a fresh assignment, keeping its active time, when the action's assignment closed and a newer batch is open", async () => {
    const closing = await uploadTwo();
    const kora = await liveAction(
      "Review chatbot transcripts",
      ActionTaskKind.KoraReview,
    );
    const first: string = (await member().get(reviewPath(kora.id)).expect(200))
      .body.assignment.id;
    const past = new Date(Date.now() - milliseconds({ seconds: 1 }));
    await ctx.dataSource
      .getRepository(KoraAssignment)
      .update({ id: first }, { closesAt: past, activeSeconds: 120 });
    await ctx.dataSource
      .getRepository(KoraBatch)
      .update({ id: closing.id }, { closesAt: past });
    await uploadTwo("B");

    const state = (await member().get(reviewPath(kora.id)).expect(200)).body;

    expect(state.phase).toBe(KoraReviewPhase.Reviewing);
    expect(state.assignment.id).not.toBe(first);
    const fresh = await ctx.dataSource
      .getRepository(KoraAssignment)
      .findOneByOrFail({ id: state.assignment.id });
    expect(fresh).toMatchObject({ actionId: kora.id, activeSeconds: 120 });
    await settle();
    expect(await completed(kora.id)).toBe(false);
  });

  it("completes the action on a later visit to a finished assignment whose completion was missed", async () => {
    await uploadTwo();
    const kora = await liveAction(
      "Review chatbot transcripts",
      ActionTaskKind.KoraReview,
    );
    await rate(member(), 3, reviewPath(kora.id));
    expect(await eventuallyCompleted(kora.id)).toBe(true);
    await ctx.dataSource
      .getRepository(ActionActivity)
      .delete({ actionId: kora.id, userId: ctx.testUserId });

    const state = (await member().get(reviewPath(kora.id)).expect(200)).body;

    expect(state.phase).toBe(KoraReviewPhase.Finished);
    expect(await completed(kora.id)).toBe(true);
  });

  it("tells a signed-out visitor the newest Kora review action they can open", async () => {
    const open = await liveAction("Open review", ActionTaskKind.KoraReview);
    const membersOnly = await liveAction(
      "Members' review",
      ActionTaskKind.KoraReview,
    );
    await ctx.dataSource
      .getRepository(Action)
      .update(membersOnly.id, { visibilityMode: VisibilityMode.AllMembers });
    await liveAction("Newer form task", ActionTaskKind.Form);

    const { body } = await request(ctx.app.getHttpServer())
      .get("/actions/kora-review/current")
      .set("Origin", ORIGIN)
      .expect(200);
    expect(body).toEqual({ actionId: open.id });
  });
});
