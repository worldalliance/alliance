import { ActionTaskKind } from "@alliance/common/actionTask";
import { KoraProjectStatus } from "@alliance/common/kora";
import { KoraBatch } from "src/kora/entities/kora-batch.entity";
import { KoraReviewer } from "src/kora/entities/kora-reviewer.entity";
import { KoraTranscript } from "src/kora/entities/kora-transcript.entity";
import { KoraAdminService } from "src/kora/kora-admin.service";
import { KoraBatchService } from "src/kora/kora-batch.service";
import { closeTestApp } from "./e2e-test-utils";
import { koraActionFixtures } from "./kora-action-fixtures";
import {
  KORA_AI_REPLY,
  koraConversation,
  koraConversationsFile,
} from "./kora-conversations";
import {
  koraAdminActor,
  koraClosesAt,
  type KoraHarness,
  koraHarness,
  setKoraProjectStatus,
} from "./kora-fixtures";
import { koraReviewClient, type ReviewState } from "./kora-review-fixtures";

describe("Kora long transcripts (e2e)", () => {
  let h: KoraHarness;
  const review = koraReviewClient(() => h);
  const { liveAction, member } = koraActionFixtures(() => h.ctx);

  beforeAll(async () => {
    h = await koraHarness();
  }, 50000);

  beforeEach(async () => {
    await h.ctx.dataSource.getRepository(KoraReviewer).deleteAll();
    await h.ctx.dataSource.getRepository(KoraBatch).deleteAll();
    await setKoraProjectStatus(h.ctx, KoraProjectStatus.Active);
  });

  afterAll(async () => {
    await closeTestApp(h.ctx.app);
  });

  /** KORA estimates each at a minute, so only the word count can make one long. */
  const upload = async (wordsById: Record<string, number>) => {
    const uploaded = await h.ctx.app.get(KoraBatchService).upload({
      transcriptsText: koraConversationsFile(
        ...Object.entries(wordsById).map(([id, words]) =>
          koraConversation(id, {
            estimated_completion_time: 60,
            conversation: [
              {
                role: "child",
                text: "word ".repeat(words - KORA_AI_REPLY.split(" ").length),
              },
              { role: "ai", text: KORA_AI_REPLY },
            ],
          }),
        ),
      ),
      reviewsPerTranscript: 1,
      closesAt: koraClosesAt(),
      actor: koraAdminActor(h.ctx),
    });
    if (!uploaded.ok) throw new Error(JSON.stringify(uploaded.error));
  };

  const given = async (
    browser: Parameters<typeof review.finish>[0],
    state: ReviewState,
  ) => (await review.finish(browser, state)).given.sort();

  it("gives a member a conversation over 3750 words only once they review more after finishing their action", async () => {
    await upload({ AT_LIMIT: 3750, OVER: 3751 });
    const action = await liveAction("Review", ActionTaskKind.KoraReview);
    const agent = member();
    const inAction: ReviewState = (
      await agent.get(`/actions/${action.id}/kora-review`).expect(200)
    ).body;

    expect(await given(agent, inAction)).toEqual(["AT_LIMIT"]);
    const progress = await agent
      .get(`/actions/${action.id}/kora-review/progress`)
      .expect(200);
    expect(progress.body.moreAvailable).toBe(true);
    const more = await review.more(agent);
    expect(more.assignment?.extra).toBe(true);
    expect(await given(agent, more)).toEqual(["OVER"]);
  });

  it("treats a conversation with no stored word count as long, for picking and in the admin", async () => {
    await upload({ SHORT: 100, UNCOUNTED: 100 });
    await h.ctx.dataSource
      .getRepository(KoraTranscript)
      .update({ id: "UNCOUNTED" }, { wordCount: null });
    const action = await liveAction("Review", ActionTaskKind.KoraReview);
    const agent = member();
    const inAction: ReviewState = (
      await agent.get(`/actions/${action.id}/kora-review`).expect(200)
    ).body;

    expect(await given(agent, inAction)).toEqual(["SHORT"]);
    const listed = await h.ctx.app.get(KoraAdminService).conversations();
    expect(listed.map((c) => [c.id, c.long]).sort()).toEqual([
      ["SHORT", false],
      ["UNCOUNTED", true],
    ]);
  });

  it("gives external reviewers conversations over 3750 words", async () => {
    await upload({ SHORT: 100, LONG: 5000 });
    const browser = await review.participant();

    expect(await given(browser, await review.state(browser))).toEqual([
      "LONG",
      "SHORT",
    ]);
  });
});
