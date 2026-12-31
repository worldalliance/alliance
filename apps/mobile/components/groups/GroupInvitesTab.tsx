import type { CommunityDto } from "@alliance/shared/client";
import type { OnetimeInviteActions } from "@alliance/shared/lib/inviteUtils";
import { useCommunityInvites } from "@alliance/shared/lib/useCommunityInvites";
import { useCommunityOnetimeInvites } from "@alliance/shared/lib/useCommunityOnetimeInvites";
import { communityInviteStatusDisplay } from "@alliance/shared/styles/inviteStatus";
import { cn } from "@alliance/shared/styles/util";
import { LegendList } from "@legendapp/list";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo } from "react";
import {
  ActivityIndicator,
  AppState,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";
import { useAuth } from "../../lib/AuthContext";
import { onAppActive } from "../../lib/onAppActive";
import { colors } from "../../lib/style/colors";
import { useTabBarInset } from "../../lib/tabBarInset";
import { useOnetimeInviteAlerts } from "../../lib/useOnetimeInviteAlerts";
import { useSharedInviteFeedback } from "../../lib/useSharedInviteFeedback";
import LoadFailed from "../LoadFailed";
import OnetimeInviteListItem from "../OnetimeInviteListItem";
import { SectionHeader } from "../system/SectionHeader";
import Text, { FontWeight } from "../system/Text";
import GroupInviteLink from "./GroupInviteLink";
import {
  groupInvitesListItems,
  type OnetimeInviteBucket,
} from "./groupInvitesListItems";

type GroupInvitesTabProps = {
  community: CommunityDto;
  onRefresh: () => void;
  refreshing: boolean;
};

export function GroupInvitesTab({
  amLeader,
  ...props
}: GroupInvitesTabProps & { amLeader: boolean }) {
  const { community, onRefresh, refreshing } = props;
  const tabBarInset = useTabBarInset();
  if (amLeader) return <LeaderInvites {...props} />;
  return (
    <ScrollView
      contentContainerStyle={{ paddingBottom: 40 + tabBarInset }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <GroupInviteLink community={community} />
    </ScrollView>
  );
}

/** The leader's own link, above the invites waiting on them or on others. */
function LeaderInvites({
  community,
  onRefresh,
  refreshing,
}: GroupInvitesTabProps) {
  const communityId = community.id;
  const tabBarInset = useTabBarInset();
  const {
    invites: communityInvites,
    isLoading: communityInvitesLoading,
    isFetching: communityInvitesFetching,
    didFail: communityInvitesDidFail,
    refetch: refetchCommunityInvites,
  } = useCommunityInvites(communityId);
  const {
    invites: onetimeInvites,
    isLoading: onetimeInvitesLoading,
    isFetching: onetimeInvitesFetching,
    didFail: onetimeInvitesDidFail,
    refetch: refetchOnetimeInvites,
    approveInvite,
    rejectInvite,
    deleteInvite,
  } = useCommunityOnetimeInvites(communityId);

  const refetchInvites = useCallback(() => {
    void refetchOnetimeInvites({ cancelRefetch: false });
    void refetchCommunityInvites({ cancelRefetch: false });
  }, [refetchOnetimeInvites, refetchCommunityInvites]);

  // Mobile's query client neither refetches on focus nor treats a list under
  // five minutes old as stale, so opening the tab or returning to the app asks
  // for current invites.
  useFocusEffect(refetchInvites);
  useEffect(() => onAppActive(AppState, refetchInvites), [refetchInvites]);

  const handleRefresh = useCallback(() => {
    onRefresh();
    refetchInvites();
  }, [onRefresh, refetchInvites]);

  const { handleApprove, handleReject, handleDelete } = useOnetimeInviteAlerts({
    approveInvite,
    rejectInvite,
    deleteInvite,
  });

  const { sharedInviteId, handleShared } = useSharedInviteFeedback();

  const onetimeActions: Record<OnetimeInviteBucket, OnetimeInviteActions> = {
    actionable: { onApprove: handleApprove, onReject: handleReject },
    unverifiableActionable: {
      onDeleteWithConfirm: handleDelete,
      onShared: handleShared,
    },
    waitingForResponse: { onDeleteWithConfirm: handleDelete },
  };

  const { user } = useAuth();
  const invitesData = useMemo(
    () =>
      groupInvitesListItems({
        onetimeInvites,
        communityInvites,
        communityId,
        userId: user?.id,
      }),
    [onetimeInvites, communityInvites, communityId, user?.id],
  );

  const failed = communityInvitesDidFail || onetimeInvitesDidFail;

  return (
    <LegendList
      data={failed ? [] : invitesData}
      extraData={sharedInviteId}
      keyExtractor={(item) =>
        item.type === "section" ? item.id : `${item.type}-${item.invite.id}`
      }
      renderItem={({ item }) =>
        item.type === "section" ? (
          <SectionHeader label={item.label} />
        ) : item.type === "communityInvite" ? (
          <View className="px-4 py-3 border-b border-zinc-100 flex-row items-center justify-between bg-white">
            <Text
              className="text-zinc-900"
              weight={FontWeight.Medium}
              numberOfLines={1}
            >
              {item.invite.invitedUser?.displayName ?? "Unknown"}
            </Text>
            <Text
              className={cn(
                "text-xs",
                communityInviteStatusDisplay[item.invite.status].textClass,
              )}
              weight={FontWeight.Semibold}
            >
              {communityInviteStatusDisplay[item.invite.status].label}
            </Text>
          </View>
        ) : (
          <OnetimeInviteListItem
            invite={item.invite}
            selfInvited={!!user && user.id === item.invite.invitingUser?.id}
            shared={sharedInviteId === item.invite.id}
            actions={onetimeActions[item.bucket]}
          />
        )
      }
      ListHeaderComponent={<GroupInviteLink community={community} />}
      ListEmptyComponent={
        failed ? (
          <LoadFailed
            message="Couldn't load this group's invites."
            onRetry={() => {
              if (communityInvitesDidFail) void refetchCommunityInvites();
              if (onetimeInvitesDidFail) void refetchOnetimeInvites();
            }}
            retrying={communityInvitesFetching || onetimeInvitesFetching}
          />
        ) : onetimeInvitesLoading || communityInvitesLoading ? (
          <ActivityIndicator color={colors.green} />
        ) : null
      }
      recycleItems
      contentContainerStyle={{
        paddingBottom: 40 + tabBarInset,
        backgroundColor: "white",
      }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    />
  );
}
