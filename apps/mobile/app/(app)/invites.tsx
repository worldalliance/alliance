import type { CommunityDto } from "@alliance/shared/client";
import { isLedBy } from "@alliance/shared/lib/communityUtils";
import { inviteLinkCopy } from "@alliance/shared/lib/copy";
import { acceptedInviteCountLabel } from "@alliance/shared/lib/inviteUtils";
import { useAmbassadorInviteDashboard } from "@alliance/shared/lib/useAmbassadorInviteDashboard";
import { useInviteLink } from "@alliance/shared/lib/useInviteLink";
import { useMyCommunities } from "@alliance/shared/lib/useMyCommunities";
import { useOnetimeInvitesOverview } from "@alliance/shared/lib/useOnetimeInvitesOverview";
import { useReusableInvites } from "@alliance/shared/lib/useReusableInvites";
import { useFocusEffect } from "expo-router";
import { Plus, UserCheck } from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import { Alert, RefreshControl, View } from "react-native";
import AmbassadorInviteGoalCard from "../../components/AmbassadorInviteGoalCard";
import CreateGroupModal from "../../components/groups/CreateGroupModal";
import InviteLinkCard from "../../components/InviteLinkCard";
import KeyboardAwareScrollView from "../../components/KeyboardAwareScrollView";
import OlderInviteLinks from "../../components/OlderInviteLinks";
import Button, {
  ButtonColor,
  ButtonSize,
} from "../../components/system/Button";
import Card from "../../components/system/Card";
import { ScreenWithLoading } from "../../components/system/ScreenWithLoading";
import { SimplePageTitle } from "../../components/system/SimplePageTitle";
import Text, { FontWeight } from "../../components/system/Text";
import { useAuth } from "../../lib/AuthContext";
import { colors } from "../../lib/style/colors";
import { useTabBarScrollInsets } from "../../lib/tabBarInset";
import { useReferralLink } from "../../lib/useReferralLink";

export default function InvitesScreen() {
  const tabBarScrollInsets = useTabBarScrollInsets();
  const { user } = useAuth();
  const referralLink = useReferralLink(user);
  const inviteLink = useInviteLink();
  const onetimeInvites = useOnetimeInvitesOverview({ enabled: Boolean(user) });
  const reusableInvites = useReusableInvites();
  const { communities } = useMyCommunities({});
  const { refetch: refetchAmbassadorDashboard } = useAmbassadorInviteDashboard({
    enabled: Boolean(user?.ambassador),
  });
  const [refreshing, setRefreshing] = useState(false);
  const [creatingGroup, setCreatingGroup] = useState(false);

  const {
    refetch: refetchInviteLink,
    pickCommunity,
    fillNewGroup,
  } = inviteLink;
  const { refetch: refetchOnetimeInvites } = onetimeInvites;
  useFocusEffect(
    useCallback(() => {
      void refetchInviteLink();
    }, [refetchInviteLink]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void Promise.all([
      refetchInviteLink(),
      refetchOnetimeInvites(),
      user?.ambassador ? refetchAmbassadorDashboard() : Promise.resolve(),
    ]).finally(() => setRefreshing(false));
  }, [
    refetchInviteLink,
    refetchOnetimeInvites,
    refetchAmbassadorDashboard,
    user?.ambassador,
  ]);

  const leaderCommunities = useMemo(
    () =>
      user
        ? communities.filter((community) => isLedBy(community, user.id))
        : [],
    [communities, user],
  );

  const acceptedCount = acceptedInviteCountLabel({
    onetimeInvites: onetimeInvites.invites,
    onetimeInvitesError: onetimeInvites.isError,
    reusableLinks: reusableInvites.links,
    reusableLinksPending: reusableInvites.isPending,
    reusableLinksError: reusableInvites.isError,
  });

  const handleGroupCreated = useCallback(
    (community: CommunityDto) => {
      setCreatingGroup(false);
      fillNewGroup(community.id).catch(() =>
        Alert.alert("Error", inviteLinkCopy.pickFailed),
      );
    },
    [fillNewGroup],
  );

  if (!user || onetimeInvites.isLoading) {
    return <ScreenWithLoading title="Invites" loading />;
  }

  return (
    <View className="flex-1" style={{ backgroundColor: colors.grey[0] }}>
      <SimplePageTitle title="Invites">
        <Button
          onPress={() => setCreatingGroup(true)}
          color={ButtonColor.Grey}
          size={ButtonSize.Small}
          hitSlop={{ top: 6, bottom: 6 }}
          className="gap-1"
        >
          <Plus size={16} color={colors.text.primary} />
          <Text className="text-sm text-black" weight={FontWeight.Medium}>
            Create group
          </Text>
        </Button>
      </SimplePageTitle>
      <KeyboardAwareScrollView
        {...tabBarScrollInsets}
        contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View className="px-4 gap-4">
          <Card className="flex-row items-center gap-3 px-4 py-3">
            <View className="h-10 w-10 items-center justify-center rounded bg-green/10">
              <UserCheck size={24} color={colors.green} />
            </View>
            <View>
              <Text className="text-lg text-black" weight={FontWeight.Semibold}>
                {acceptedCount}
              </Text>
              <Text className="text-sm text-zinc-500">
                {user.ambassador ? "Your accepted invites" : "Accepted invites"}
              </Text>
            </View>
          </Card>
          {user.ambassador && <AmbassadorInviteGoalCard />}
          <InviteLinkCard
            link={referralLink}
            inviteLink={inviteLink.inviteLink}
            loadFailed={inviteLink.isError}
            onRetry={() => void refetchInviteLink()}
            onPick={pickCommunity}
            picking={inviteLink.isPicking}
          />
          <OlderInviteLinks
            user={user}
            onetimeInvites={onetimeInvites}
            reusableInvites={reusableInvites}
            leaderCommunities={leaderCommunities}
          />
        </View>
      </KeyboardAwareScrollView>

      <CreateGroupModal
        visible={creatingGroup}
        onClose={() => setCreatingGroup(false)}
        onCreated={handleGroupCreated}
      />
    </View>
  );
}
