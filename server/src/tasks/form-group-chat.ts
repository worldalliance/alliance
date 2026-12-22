import {
  isQuestionField,
  type FormSchema,
} from "@alliance/common/forms/form-schema";

export type GroupChatPost = { fieldId: string; body: string };

/** Each top-level question set to post to the group chat, with its non-blank answer. */
export function groupChatPosts(params: {
  schema: FormSchema;
  answers: Readonly<Record<string, unknown>>;
}): GroupChatPost[] {
  return params.schema.pages.flatMap((page) =>
    page.fields.flatMap((element) => {
      if (
        !isQuestionField(element) ||
        element.kind !== "textarea" ||
        !element.postToGroupChat
      ) {
        return [];
      }
      const answer = params.answers[element.id];
      const body = typeof answer === "string" ? answer.trim() : "";
      return body ? [{ fieldId: element.id, body }] : [];
    }),
  );
}

/** Posts whose question the member left blank in every earlier submission, so a resubmission posts nothing twice. */
export function unpostedGroupChatPosts(params: {
  posts: readonly GroupChatPost[];
  earlierAnswers: readonly Readonly<Record<string, unknown>>[];
}): GroupChatPost[] {
  return params.posts.filter(
    ({ fieldId }) =>
      !params.earlierAnswers.some((answers) => {
        const earlier = answers[fieldId];
        return typeof earlier === "string" && earlier.trim() !== "";
      }),
  );
}
