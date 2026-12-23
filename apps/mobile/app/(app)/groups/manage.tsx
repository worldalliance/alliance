import {
  isMaxCapacityRequired,
  validateCommunitySettings,
} from "@alliance/common/community";
import type {
  CommunityDto,
  CommunityInviteDto,
  CreateCommunityDto,
} from "@alliance/shared/client/types.gen";
import {
  groupRemovalMessage,
  isLedBy,
} from "@alliance/shared/lib/communityUtils";
import { NEW_COMMUNITY_SETTINGS } from "@alliance/shared/lib/constants";
import { thrownRefusalMessage } from "@alliance/shared/lib/hey-api";
import { useIncomingCommunityInvites } from "@alliance/shared/lib/useIncomingCommunityInvites";
import {
  CREATE_GROUP_SESSION_EXPIRED,
  useMyCommunities,
} from "@alliance/shared/lib/useMyCommunities";
import { usePublicCommunities } from "@alliance/shared/lib/usePublicCommunities";
import { isEqual } from "es-toolkit";
import { router } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  TouchableOpacity,
  View,
} from "react-native";
import { CreateGroupForm } from "../../../components/groups/CreateGroupForm";
import { LedGroupsSection } from "../../../components/groups/LedGroupsSection";
import { MemberGroupsSection } from "../../../components/groups/MemberGroupsSection";
import { PublicGroupsSection } from "../../../components/groups/PublicGroupsSection";
import KeyboardAwareScrollView from "../../../components/KeyboardAwareScrollView";
import LoadFailed from "../../../components/LoadFailed";
import Button, {
  ButtonColor,
  ButtonSize,
} from "../../../components/system/Button";
import { SimplePageTitle } from "../../../components/system/SimplePageTitle";
import Text, { FontFamily, FontWeight } from "../../../components/system/Text";
import { useAuth } from "../../../lib/AuthContext";
import { useBlockResumeRestart } from "../../../lib/resumeRestarts";
import { colors } from "../../../lib/style/colors";
import { useTabBarScrollInsets } from "../../../lib/tabBarInset";

const sortByName = (a: CommunityDto, b: CommunityDto) =>
  a.name
    .trim()
    .localeCompare(b.name.trim(), undefined, { sensitivity: "base" });

const INITIAL_COMMUNITY: CreateCommunityDto = {
  name: "",
  description: "",
  ...NEW_COMMUNITY_SETTINGS,
};

export default function GroupManageScreen() {
  const tabBarScrollInsets = useTabBarScrollInsets();
  const { user, refreshUser } = useAuth();
  const {
    communities,
    isLoading: myCommunitiesLoading,
    didFail: didGroupsFail,
    isFetching: myCommunitiesFetching,
    refreshCommunities,
    createCommunity,
  } = useMyCommunities({});
  const {
    publicCommunities,
    isLoading: publicLoading,
    isError: publicCommunitiesError,
    refetch: refetchPublicCommunities,
  } = usePublicCommunities();
  const {
    pendingCommunityInvites: pendingInvites,
    didFail: didInvitesFail,
    isFetching: invitesFetching,
    refetch: refetchInvites,
    acceptCommunityInvite,
    declineCommunityInvite,
  } = useIncomingCommunityInvites();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newCommunity, setNewCommunity] =
    useState<CreateCommunityDto>(INITIAL_COMMUNITY);
  useBlockResumeRestart(!isEqual(newCommunity, INITIAL_COMMUNITY));
  const [creating, setCreating] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [acceptingInviteId, setAcceptingInviteId] = useState<number | null>(
    null,
  );
  const [decliningInviteId, setDecliningInviteId] = useState<number | null>(
    null,
  );

  const requiresMaxCapacity = isMaxCapacityRequired(newCommunity);

  const { leaderCommunities, memberCommunities } = useMemo(() => {
    const leader = (communities ?? []).filter((c) => isLedBy(c, user?.id));
    const member = (communities ?? []).filter((c) => !isLedBy(c, user?.id));
    return {
      leaderCommunities: [...leader].sort(sortByName),
      memberCommunities: [...member].sort(sortByName),
    };
  }, [communities, user?.id]);

  const memberCommunityIds = useMemo(
    () => new Set((communities ?? []).map((c) => c.id)),
    [communities],
  );

  const sortedPublicCommunities = useMemo(
    () => [...publicCommunities].sort(sortByName),
    [publicCommunities],
  );

  // Refresh everything the screen shows after a membership change.
  const refreshAll = useCallback(async () => {
    await Promise.all([
      refreshCommunities(),
      refetchPublicCommunities(),
      refetchInvites(),
    ]);
  }, [refreshCommunities, refetchPublicCommunities, refetchInvites]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void refreshAll().finally(() => setRefreshing(false));
  }, [refreshAll]);

  const loading = (myCommunitiesLoading && !didGroupsFail) || publicLoading;

  const handleCreateCommunity = useCallback(async () => {
    const validated = validateCommunitySettings({
      settings: newCommunity,
      memberCount: 0,
    });
    if (!validated.ok) {
      setError(validated.error);
      return;
    }
    const { name, maxCapacity } = validated.value;

    setCreating(true);
    setError(null);
    try {
      await createCommunity({
        name,
        description: newCommunity.description.trim(),
        public: newCommunity.public,
        allowMemberInvites: newCommunity.allowMemberInvites,
        allowStaffAssignments: newCommunity.allowStaffAssignments,
        maxCapacity,
      });
      setNewCommunity(INITIAL_COMMUNITY);
      setShowCreateForm(false);
      await refreshUser();
    } catch (err) {
      console.error("Failed to create community", err);
      setError(
        thrownRefusalMessage({
          error: err,
          fallback: "Unable to create community. Please try again.",
          sessionExpired: CREATE_GROUP_SESSION_EXPIRED,
        }),
      );
    } finally {
      setCreating(false);
    }
  }, [createCommunity, newCommunity, refreshUser]);

  const handleAcceptInvite = useCallback(
    (invite: CommunityInviteDto) => {
      const message = groupRemovalMessage(
        memberCommunities,
        invite.community.name,
      );
      const run = async () => {
        setAcceptingInviteId(invite.id);
        try {
          await acceptCommunityInvite(invite.id);
          await refreshUser();
        } catch (e) {
          console.error("Failed to accept invite", e);
          Alert.alert("Error", "Unable to accept this invite.");
        } finally {
          setAcceptingInviteId(null);
        }
      };
      if (message) {
        Alert.alert("Accept invite?", message, [
          { text: "Cancel", style: "cancel" },
          { text: "Accept", onPress: () => void run() },
        ]);
      } else {
        void run();
      }
    },
    [memberCommunities, acceptCommunityInvite, refreshUser],
  );

  const handleDeclineInvite = useCallback(
    async (inviteId: number) => {
      setDecliningInviteId(inviteId);
      try {
        await declineCommunityInvite(inviteId);
      } catch (e) {
        console.error("Failed to decline invite", e);
        Alert.alert("Error", "Unable to decline this invite.");
      } finally {
        setDecliningInviteId(null);
      }
    },
    [declineCommunityInvite],
  );

  const inviteRowBusy =
    acceptingInviteId !== null || decliningInviteId !== null;

  return (
    <View className="flex-1">
      {loading ? (
        <View className="flex-1">
          <View className="flex-row items-center gap-2 p-4">
            <TouchableOpacity onPress={() => router.back()} className="p-1">
              <ArrowLeft size={24} color="#71717a" strokeWidth={2.5} />
            </TouchableOpacity>
            <Text
              className="text-xl text-zinc-900"
              family={FontFamily.Serif}
              weight={FontWeight.Semibold}
            >
              Manage groups
            </Text>
          </View>
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={colors.green} />
          </View>
        </View>
      ) : (
        <>
          <SimplePageTitle title="Manage groups" backButton={true}>
            <TouchableOpacity
              onPress={() => {
                setShowCreateForm((v) => !v);
                setError(null);
              }}
              className="px-3 py-1.5 bg-zinc-900 rounded-lg"
            >
              <Text className="text-sm text-white" weight={FontWeight.Medium}>
                {showCreateForm ? "Cancel" : "+ New group"}
              </Text>
            </TouchableOpacity>
          </SimplePageTitle>
          <KeyboardAwareScrollView
            {...tabBarScrollInsets}
            className="flex-1"
            contentContainerStyle={{ paddingBottom: 40 }}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
          >
            {error ? (
              <View className="mx-4 mb-3 p-3 bg-red-50 rounded-lg">
                <Text className="text-sm text-red-500">{error}</Text>
              </View>
            ) : null}

            {showCreateForm && (
              <View className="px-4 pb-4">
                <CreateGroupForm
                  newCommunity={newCommunity}
                  setNewCommunity={setNewCommunity}
                  requiresMaxCapacity={requiresMaxCapacity}
                  onCreate={handleCreateCommunity}
                  creating={creating}
                  error={error}
                  setError={setError}
                />
              </View>
            )}

            <View className="flex flex-col gap-y-4">
              {didGroupsFail && (
                <View className="bg-white">
                  <LoadFailed
                    message="Couldn't load your groups."
                    onRetry={() => void refreshCommunities()}
                    retrying={myCommunitiesFetching}
                  />
                </View>
              )}
              <LedGroupsSection
                communities={leaderCommunities}
                didGroupsFail={didGroupsFail}
              />

              <MemberGroupsSection
                communities={memberCommunities}
                didGroupsFail={didGroupsFail}
                refreshAll={refreshAll}
              />

              {didInvitesFail && (
                <View className="bg-white">
                  <LoadFailed
                    message="Couldn't load your group invites."
                    onRetry={() => void refetchInvites()}
                    retrying={invitesFetching}
                  />
                </View>
              )}

              {pendingInvites.length > 0 ? (
                <View className="p-4 bg-white">
                  <Text
                    className="text-xl text-zinc-900"
                    weight={FontWeight.Semibold}
                  >
                    Pending group invites
                  </Text>
                  <Text className="text-base text-zinc-500 mt-0.5">
                    Accept or decline invitations to join a group.
                  </Text>
                  <View className="gap-y-2 mt-4">
                    {pendingInvites.map((invite) => (
                      <View
                        key={invite.id}
                        className="rounded-lg p-3 gap-y-3"
                        style={{ backgroundColor: colors.grey[0] }}
                      >
                        <Text className="font-semibold text-zinc-900">
                          {invite.community.name}
                        </Text>
                        <View className="flex-row flex-wrap gap-2">
                          <Button
                            title="Accept"
                            onPress={() => handleAcceptInvite(invite)}
                            color={ButtonColor.Green}
                            size={ButtonSize.Small}
                            disabled={inviteRowBusy || didGroupsFail}
                            loading={acceptingInviteId === invite.id}
                          />
                          <Button
                            title="Decline"
                            onPress={() => void handleDeclineInvite(invite.id)}
                            color={ButtonColor.Light}
                            size={ButtonSize.Small}
                            disabled={inviteRowBusy}
                            loading={decliningInviteId === invite.id}
                          />
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              <PublicGroupsSection
                communities={sortedPublicCommunities}
                isError={publicCommunitiesError}
                memberCommunities={memberCommunities}
                memberCommunityIds={memberCommunityIds}
                didGroupsFail={didGroupsFail}
              />
            </View>
          </KeyboardAwareScrollView>
        </>
      )}
    </View>
  );
}
