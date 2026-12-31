import { skipToken, useQuery } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import {
  type InviteLinkDto,
  userInviteLinkGetGroupInviteLink,
  userInviteLinkGetInviteLink,
} from "../client";
import { inviteLinkCopy } from "./copy";
import { queryKeys } from "./queryKeys";

type InviteGroup = InviteLinkDto["options"][number];

export enum InviteChoiceKind {
  Group = "group",
  /** The member can fill no group, so their personal link leaves it to staff. */
  Staff = "staff",
}

export type InviteChoice =
  | { kind: InviteChoiceKind.Group; group: InviteGroup }
  | { kind: InviteChoiceKind.Staff };

/** What the link on show does: the pick while it still stands, else the start. */
export function inviteChoice(params: {
  inviteLink: InviteLinkDto;
  picked: number | undefined;
}): InviteChoice {
  const { inviteLink, picked } = params;
  const { destination, options } = inviteLink;
  if (options.length === 0) return { kind: InviteChoiceKind.Staff };
  return {
    kind: InviteChoiceKind.Group,
    group: options.find(({ id }) => id === picked) ?? destination ?? options[0],
  };
}

/** The code of a link to show, with what a card needs to load or retry it. */
export type InviteCode = {
  code: string | null;
  isError: boolean;
  isFetching: boolean;
  refetch: () => unknown;
};

function useInviteLinkQuery() {
  return useQuery({
    queryKey: queryKeys.myInviteLink(),
    queryFn: () =>
      userInviteLinkGetInviteLink({ throwOnError: true }).then((r) => r.data),
  });
}

function useGroupInviteCode(communityId: number | undefined): InviteCode {
  const query = useQuery({
    queryKey: queryKeys.myGroupInviteLink(communityId),
    queryFn:
      communityId === undefined
        ? skipToken
        : () =>
            userInviteLinkGetGroupInviteLink({
              body: { communityId },
              throwOnError: true,
            }).then((r) => r.data),
    // A group's link never changes.
    staleTime: Infinity,
  });
  return {
    code: query.data?.code ?? null,
    isError: query.isError,
    isFetching: query.isFetching,
    refetch: query.refetch,
  };
}

/** The Invites page: where a new member goes, and the link that sends them. */
export function useInviteLink(personalCode: string | null) {
  const { data, isError, isFetching, refetch } = useInviteLinkQuery();
  const [picked, setPicked] = useState<number>();
  const choice = data ? inviteChoice({ inviteLink: data, picked }) : undefined;
  const forStaff = choice?.kind === InviteChoiceKind.Staff;
  const groupCode = useGroupInviteCode(
    choice?.kind === InviteChoiceKind.Group ? choice.group.id : undefined,
  );

  const pickNewGroup = useCallback(
    (communityId: number) => {
      setPicked(communityId);
      void refetch();
    },
    [refetch],
  );

  return {
    inviteLink: data,
    isError,
    isFetching,
    refetch,
    choice,
    pick: setPicked,
    pickNewGroup,
    caption:
      choice?.kind === InviteChoiceKind.Group
        ? inviteLinkCopy.groupCaption(choice.group.name)
        : inviteLinkCopy.noGroupCaption,
    link: forStaff ? { ...groupCode, code: personalCode } : groupCode,
  };
}

/** A group page's invite link: the viewer's own link into that group. */
export function useCommunityInviteLink(communityId: number) {
  const options = useInviteLinkQuery();
  const canFill = options.data?.options.some(({ id }) => id === communityId);
  const link = useGroupInviteCode(canFill ? communityId : undefined);
  return {
    /** The group is full or closed to member invites, so no link can fill it. */
    closed: canFill === false,
    link: options.isError
      ? {
          code: null,
          isError: true,
          isFetching: options.isFetching,
          refetch: options.refetch,
        }
      : link,
    refetchOptions: options.refetch,
  };
}
