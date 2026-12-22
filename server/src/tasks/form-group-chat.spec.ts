import type {
  FormSchema,
  TextareaField,
} from "@alliance/common/forms/form-schema";
import { describe, expect, it } from "bun:test";
import { groupChatPosts, unpostedGroupChatPosts } from "./form-group-chat";

const textarea = (id: string, postToGroupChat?: boolean): TextareaField => ({
  id,
  type: "input",
  kind: "textarea",
  label: id,
  postToGroupChat,
});

const schema: FormSchema = {
  pages: [
    { id: "p1", fields: [textarea("thanks", true), textarea("why")] },
    { id: "p2", fields: [textarea("shoutout", true)] },
  ],
  outputViews: [],
};

describe("groupChatPosts", () => {
  it("posts each marked question's trimmed answer, skipping blanks", () => {
    expect(
      groupChatPosts({
        schema,
        answers: {
          thanks: "  Thank you all!  ",
          why: "private",
          shoutout: " ",
        },
      }),
    ).toEqual([{ fieldId: "thanks", body: "Thank you all!" }]);
  });
});

describe("unpostedGroupChatPosts", () => {
  const posts = [
    { fieldId: "thanks", body: "Thanks again" },
    { fieldId: "shoutout", body: "Go team" },
  ];

  it("keeps only posts no earlier submission answered", () => {
    expect(
      unpostedGroupChatPosts({
        posts,
        earlierAnswers: [{ thanks: "Thanks" }, { shoutout: "  " }],
      }),
    ).toEqual([{ fieldId: "shoutout", body: "Go team" }]);
  });

  it("keeps every post on a first submission", () => {
    expect(unpostedGroupChatPosts({ posts, earlierAnswers: [] })).toEqual(
      posts,
    );
  });
});
