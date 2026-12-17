import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import {
  type InviteLinkDto,
  userInviteLinkGetInviteLink,
  userInviteLinkUpdateInviteLink,
} from "../client";
import { queryKeys } from "./queryKeys";

const QUERY_KEY = queryKeys.myInviteLink();

/** Which group the current user's own invite link fills, and which it could. */
export function useInviteLink() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const res = await userInviteLinkGetInviteLink();
      if (res.error || !res.data) {
        throw res.error ?? new Error("Failed to load your invite link");
      }
      return res.data;
    },
  });

  const pickMutation = useMutation({
    mutationFn: async (communityId: number | null) => {
      const res = await userInviteLinkUpdateInviteLink({
        body: { communityId },
      });
      if (res.error || !res.data) {
        throw res.error ?? new Error("Failed to change your invite group");
      }
      return res.data;
    },
    onSuccess: (inviteLink) => {
      queryClient.setQueryData<InviteLinkDto>(QUERY_KEY, inviteLink);
    },
  });

  const { refetch } = query;
  const { mutateAsync: pickCommunity } = pickMutation;
  /** A group created from the Invites page becomes the one the link fills. */
  const fillNewGroup = useCallback(
    (communityId: number) =>
      pickCommunity(communityId).catch((error: unknown) => {
        void refetch();
        throw error;
      }),
    [pickCommunity, refetch],
  );

  return {
    inviteLink: query.data,
    isPending: query.isPending,
    isError: query.isError,
    isFetching: query.isFetching,
    refetch: query.refetch,
    pickCommunity,
    fillNewGroup,
    isPicking: pickMutation.isPending,
  };
}
