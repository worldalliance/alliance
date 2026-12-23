import type { CommunityDto } from "@alliance/shared/client";
import { inviteLinkCopy } from "@alliance/shared/lib/copy";
import { useCommunityInviteLink } from "@alliance/shared/lib/useInviteLink";
import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { View } from "react-native";
import InviteLinkCard from "../InviteLinkCard";
import Text from "../system/Text";

export default function GroupInviteLink({
  community,
}: {
  community: CommunityDto;
}) {
  const { link, closed, refetchOptions } = useCommunityInviteLink(community.id);
  useFocusEffect(
    useCallback(() => {
      void refetchOptions();
    }, [refetchOptions]),
  );

  if (closed) {
    return (
      <View className="px-4 py-8">
        <Text className="text-base text-zinc-600 text-center">
          {inviteLinkCopy.groupClosed}
        </Text>
      </View>
    );
  }
  return (
    <InviteLinkCard
      link={link}
      caption={inviteLinkCopy.groupCaption(community.name)}
    />
  );
}
