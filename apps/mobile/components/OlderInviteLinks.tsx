import type { CommunityDto, UserDto } from "@alliance/shared/client";
import {
  deleteInviteConfirmation,
  inviteBuckets,
  inviteLinkCopy,
} from "@alliance/shared/lib/copy";
import {
  onetimeInviteSettings,
  type InviteSettingsTarget,
} from "@alliance/shared/lib/inviteSettings";
import { bucketOnetimeInvitesByActionability } from "@alliance/shared/lib/inviteUtils";
import type { useOnetimeInvitesOverview } from "@alliance/shared/lib/useOnetimeInvitesOverview";
import type { useReusableInvites } from "@alliance/shared/lib/useReusableInvites";
import { getLeaderCommunityIds } from "@alliance/shared/lib/userUtils";
import { ChevronDown, ChevronUp } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Alert, TouchableOpacity, View } from "react-native";
import { getSiteUrl } from "../lib/config";
import { colors } from "../lib/style/colors";
import { useOnetimeInviteAlerts } from "../lib/useOnetimeInviteAlerts";
import { useSharedInviteFeedback } from "../lib/useSharedInviteFeedback";
import { InviteSection } from "./InviteSection";
import InviteSettingsModal from "./InviteSettingsModal";
import ReusableInviteLinks from "./ReusableInviteLinks";
import Text, { FontWeight } from "./system/Text";

export default function OlderInviteLinks({
  user,
  onetimeInvites,
  reusableInvites,
  leaderCommunities,
}: {
  user: UserDto;
  onetimeInvites: ReturnType<typeof useOnetimeInvitesOverview>;
  reusableInvites: ReturnType<typeof useReusableInvites>;
  leaderCommunities: CommunityDto[];
}) {
  const [expanded, setExpanded] = useState(false);
  const [settingsInviteId, setSettingsInviteId] = useState<number | null>(null);
  const { sharedInviteId, handleShared } = useSharedInviteFeedback();
  const {
    invites,
    isError,
    approveInvite,
    rejectInvite,
    updateInvite,
    deleteInvite,
  } = onetimeInvites;
  const { handleDelete } = useOnetimeInviteAlerts({
    approveInvite,
    rejectInvite,
    deleteInvite,
  });

  const { unverifiableActionable, waitingForResponse, settled } = useMemo(
    () =>
      bucketOnetimeInvitesByActionability({
        invites,
        leaderCommunityIds: getLeaderCommunityIds(user),
        userId: user.id,
      }),
    [invites, user],
  );

  const settingsInvite =
    invites.find((invite) => invite.id === settingsInviteId) ?? null;
  const settingsTarget: InviteSettingsTarget | null = settingsInvite && {
    ...onetimeInviteSettings({
      invite: settingsInvite,
      baseUrl: getSiteUrl(),
      updateInvite,
    }),
    onDelete: async () => {
      setSettingsInviteId(null);
      Alert.alert(deleteInviteConfirmation.message, undefined, [
        { text: deleteInviteConfirmation.cancelLabel, style: "cancel" },
        {
          text: deleteInviteConfirmation.confirmLabel,
          style: "destructive",
          onPress: () => handleDelete(settingsInvite.id),
        },
      ]);
    },
  };

  const hasOlderLinks =
    reusableInvites.links.length > 0 ||
    unverifiableActionable.length > 0 ||
    waitingForResponse.length > 0 ||
    settled.length > 0;
  if (!hasOlderLinks && !isError && !reusableInvites.isError) return null;

  return (
    <View className="gap-3">
      <TouchableOpacity
        onPress={() => setExpanded((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        activeOpacity={0.7}
        className="flex-row items-center justify-between py-2"
      >
        <Text className="text-base text-zinc-700" weight={FontWeight.Medium}>
          {inviteLinkCopy.olderLinks}
        </Text>
        {expanded ? (
          <ChevronUp size={20} color={colors.text.icon} />
        ) : (
          <ChevronDown size={20} color={colors.text.icon} />
        )}
      </TouchableOpacity>

      {expanded && (
        <View className="gap-4">
          <ReusableInviteLinks
            reusableInvites={reusableInvites}
            leaderCommunities={leaderCommunities}
          />
          {isError && (
            <Text className="text-sm text-red-500">Failed to load invites</Text>
          )}
          <InviteSection
            title={inviteBuckets.unverifiableActionable.title}
            description={inviteBuckets.unverifiableActionable.description}
            invites={unverifiableActionable}
            user={user}
            sharedInviteId={sharedInviteId}
            actions={{
              onDeleteWithConfirm: handleDelete,
              onOpenSettings: setSettingsInviteId,
              onShared: handleShared,
            }}
          />
          <InviteSection
            title={inviteBuckets.waitingForResponse.title}
            description={inviteBuckets.waitingForResponse.description}
            invites={waitingForResponse}
            user={user}
            sharedInviteId={sharedInviteId}
            actions={{ onDelete: handleDelete, onShared: handleShared }}
          />
          <InviteSection
            title={inviteBuckets.settled.title}
            description={inviteBuckets.settled.description}
            invites={settled}
            user={user}
            sharedInviteId={sharedInviteId}
            actions={{ onShared: handleShared }}
          />
        </View>
      )}

      <InviteSettingsModal
        target={settingsTarget}
        leaderCommunities={leaderCommunities}
        onClose={() => setSettingsInviteId(null)}
      />
    </View>
  );
}
