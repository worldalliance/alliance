import { chosenGroups } from "@alliance/common/community";
import type { FormSchema } from "@alliance/common/forms/form-schema";
import { isQuestionField } from "@alliance/common/forms/form-schema";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { z } from "zod";
import type { GroupChatDestinationDto } from "../client";
import { meQuery, useMe } from "../lib/useMe";
import { useMyCommunities } from "../lib/useMyCommunities";

/** Where a device keeps the member's choice, so a reload doesn't lose it: `localStorage`, or `AsyncStorage` in the app. */
export type PickStorage = {
  getItem: (key: string) => string | null | Promise<string | null>;
  setItem: (key: string, value: string) => void | Promise<void>;
};

const picksSchema = z.array(z.number().int());

/** One member's choice for one question, read from the device once. */
const picksQuery = (params: {
  userId: number;
  fieldId: string;
  storage: PickStorage;
}) => {
  const key = `group-chat-picks:${params.userId}:${params.fieldId}`;
  return {
    key,
    ...queryOptions({
      queryKey: ["groupChatPicks", params.userId, params.fieldId],
      queryFn: async (): Promise<number[] | null> => {
        try {
          const raw = await params.storage.getItem(key);
          return raw === null ? null : picksSchema.parse(JSON.parse(raw));
        } catch (error) {
          // A device that blocks storage must not block the submission.
          console.error("Failed to read the chosen groups", error);
          return null;
        }
      },
      networkMode: "always",
      staleTime: Infinity,
      gcTime: Infinity,
    }),
  };
};

const groupChatFieldIds = (schema: FormSchema) =>
  schema.pages.flatMap((page) =>
    page.fields.flatMap((element) =>
      isQuestionField(element) &&
      element.kind === "textarea" &&
      element.postToGroupChat
        ? [element.id]
        : [],
    ),
  );

/** Reads the groups the member picked for the form's group-chat questions, for its submission. */
export function useGroupChatDestinations(
  schema: FormSchema,
  storage: PickStorage,
): () => Promise<GroupChatDestinationDto[] | undefined> {
  const queryClient = useQueryClient();
  return useCallback(async () => {
    const userId = queryClient.getQueryData(meQuery.queryKey)?.user.id;
    const fieldIds = groupChatFieldIds(schema);
    if (userId === undefined || fieldIds.length === 0) return undefined;
    const picks = await Promise.all(
      fieldIds.map(async (fieldId) => ({
        fieldId,
        communityIds: await queryClient.fetchQuery(
          picksQuery({ userId, fieldId, storage }),
        ),
      })),
    );
    return picks.flatMap(({ fieldId, communityIds }) =>
      communityIds ? [{ fieldId, communityIds }] : [],
    );
  }, [queryClient, schema, storage]);
}

export type GroupChatPicker = {
  groups: { id: number; name: string; picked: boolean }[];
  toggle: (groupId: number) => void;
};

/**
 * The member's groups, and which of them a question's answer goes to. Null
 * while they load, when they fail to, and for a guest.
 */
export function useGroupChatPicker(
  fieldId: string,
  storage: PickStorage,
): GroupChatPicker | null {
  const queryClient = useQueryClient();
  const { me } = useMe();
  const { communities, isLoading, isError } = useMyCommunities();
  const userId = me?.user.id;
  const query = picksQuery({ userId: userId ?? 0, fieldId, storage });
  const { data: stored } = useQuery({
    ...query,
    enabled: userId !== undefined,
  });
  if (isLoading || isError || stored === undefined) return null;
  const picked = new Set(chosenGroups(communities, stored).map(({ id }) => id));
  return {
    groups: communities.map(({ id, name }) => ({
      id,
      name,
      picked: picked.has(id),
    })),
    toggle: (groupId) => {
      const next = communities
        .map(({ id }) => id)
        .filter((id) => picked.has(id) !== (id === groupId));
      queryClient.setQueryData(query.queryKey, next);
      void savePicks({ storage, key: query.key, picks: next });
    },
  };
}

async function savePicks(params: {
  storage: PickStorage;
  key: string;
  picks: number[];
}): Promise<void> {
  try {
    await params.storage.setItem(params.key, JSON.stringify(params.picks));
  } catch (error) {
    console.error("Failed to store the chosen groups", error);
  }
}
